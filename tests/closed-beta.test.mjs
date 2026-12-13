import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const previous = process.env.AIDEVGAME_LEGACY_PATH ?? fileURLToPath(new URL("./fixtures/legacy/", import.meta.url));
const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(resolve(modulePath)).href : "@electric-sql/pglite");
const baseline = resolve(previous, "supabase/migrations/202611270001_identity.sql");
const delta = new URL("../supabase/migrations/202611280001_closed_beta.sql", import.meta.url);
const preflight = new URL("../supabase/check-identity.sql", import.meta.url);
const owner = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const pending = "00000000-0000-4000-8000-000000000003";
const admin = "00000000-0000-4000-8000-000000000004";
const unverified = "00000000-0000-4000-8000-000000000005";
const suspendedAdmin = "00000000-0000-4000-8000-000000000006";
const unverifiedAdmin = "00000000-0000-4000-8000-000000000007";

test("closed beta over the legacy identity migration", async (t) => {
  const db = await PGlite.create();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to anon, authenticated;

      create schema storage;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects (bucket_id text, name text);
      create function storage.foldername(text) returns text[] language sql immutable as
        $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
      alter table storage.objects enable row level security;
      grant usage on schema storage to authenticated;
      grant select, insert, delete on storage.objects to authenticated;
    `);
    await db.query("insert into auth.users values ($1,now(),null)", [owner]);
    await db.exec(await readFile(baseline, "utf8"));
    const preflightSql = await readFile(preflight, "utf8");
    async function checkIdentity() {
      await db.exec("begin read only");
      try {
        const results = await db.exec(preflightSql);
        assert.equal(results.length, 1);
        assert.equal(results[0].rows.length, 1);
        return results[0].rows[0].identity_check;
      } finally {
        await db.exec("rollback");
      }
    }
    const catalog = await checkIdentity();
    assert(catalog.rls.relations.length === 3 && catalog.rls.relations.every((row) => row.rls_enabled));
    assert.equal(catalog.rls.policies.length, 5);
    assert.equal(catalog.schema_compatibility.profile_image_bucket.public, false);
    assert.equal(catalog.schema_compatibility.privileges.anon_can_use_private, false);
    assert.equal(catalog.schema_compatibility.privileges.authenticated_can_use_private, false);
    assert.deepEqual(catalog.migration_prerequisites, {
      legacy_role_exists: true, beta_status_exists: false, beta_approved_at_exists: false,
      has_cli_migration_history: false, provisioning_trigger_active: true,
    });
    assert.equal(catalog.account_counts.eligible_legacy_admins, 0);
    assert.equal(catalog.account_counts.eligible_admins_without_approval, null);
    assert.match(catalog.function_definitions.current_account_role, /CREATE OR REPLACE FUNCTION/);
    assert.equal(catalog.function_definitions.current_beta_status, null);
    await db.query("update public.profiles set display_name='Existing data' where id=$1", [owner]);
    const migration = await readFile(delta, "utf8");
    await t.test("absence of an eligible administrator rolls back the migration", async () => {
      await assert.rejects(db.exec(migration), /requires a verified active legacy admin/);
      await db.exec("rollback");
      const { rows } = await db.query("select to_regprocedure('public.current_beta_status()') is null as unchanged");
      assert.deepEqual(rows, [{ unchanged: true }]);
      assert.equal((await db.query("select 1 from information_schema.columns where table_schema='private' and column_name='beta_approved_at'")).rows.length, 0);
    });
    await db.query("insert into auth.users values ($1,now(),null), ($2,now(),null), ($3,null,null)",
      [admin, suspendedAdmin, unverifiedAdmin]);
    await db.query("update private.account_access set role='admin' where user_id = any($1::uuid[])",
      [[admin, suspendedAdmin, unverifiedAdmin]]);
    await db.query("update private.account_access set status='suspended' where user_id=$1", [suspendedAdmin]);
    await db.exec(migration);
    const migrated = await checkIdentity();
    assert.equal(migrated.migration_prerequisites.beta_approved_at_exists, true);
    assert.equal(migrated.migration_prerequisites.beta_status_exists, true);
    assert.equal(migrated.account_counts.eligible_legacy_admins, 1);
    assert.equal(migrated.account_counts.eligible_admins_without_approval, 0);
    assert.match(migrated.function_definitions.current_beta_status, /CREATE OR REPLACE FUNCTION/);
    await db.query(`insert into auth.users values ($1,now(),null), ($2,now(),'{"role":"admin","beta_approved_at":"now"}'),
      ($3,null,null)`, [other, pending, unverified]);

    async function become(id, role = "authenticated") {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
      await db.exec(role === "anon" ? "set role anon" : "set role authenticated");
    }

    async function access() {
      const { rows } = await db.query("select public.current_beta_status() as status, public.current_account_role() as role");
      return rows[0];
    }

    await t.test("existing active verified admins keep access without upgrading other admins", async () => {
      assert.deepEqual((await db.query("select user_id from private.account_access where beta_approved_at is not null")).rows,
        [{ user_id: admin }]);
      await become(admin);
      assert.deepEqual(await access(), { status: "approved", role: "admin" });
      assert.deepEqual((await db.query("select id from public.profiles")).rows, [{ id: admin }]);
      await become(suspendedAdmin);
      assert.deepEqual(await access(), { status: "suspended", role: null });
      await become(unverifiedAdmin);
      assert.deepEqual(await access(), { status: "unverified", role: null });
    });

    await t.test("anonymous access and self-approval are denied", async () => {
      await become("", "anon");
      for (const query of ["select public.current_beta_status()", "select public.current_account_role()",
        "select * from public.profiles", "select * from storage.objects"]) {
        await assert.rejects(db.query(query), { code: "42501" });
      }
      await become(pending);
      assert.deepEqual(await access(), { status: "pending", role: null });
      assert.deepEqual((await db.query("select * from public.profiles")).rows, []);
      await assert.rejects(db.query("update private.account_access set beta_approved_at=now(), role='admin'"), { code: "42501" });
      await assert.rejects(db.query("insert into storage.objects values ('profile-images',$1)", [pending + "/cover.webp"]), { code: "42501" });
      await become(unverified);
      assert.deepEqual(await access(), { status: "unverified", role: null });
    });

    await t.test("approval is explicit for existing users and verification is still required", async () => {
      await become(owner);
      assert.deepEqual(await access(), { status: "pending", role: null });
      await db.exec("reset role");
      await db.query("update private.account_access set beta_approved_at=now() where user_id = any($1::uuid[])",
        [[owner, other, unverified]]);
      await become(unverified);
      assert.deepEqual(await access(), { status: "unverified", role: null });
      await become(owner);
      assert.deepEqual(await access(), { status: "approved", role: "member" });
      assert.deepEqual((await db.query("select id,display_name from public.profiles")).rows,
        [{ id: owner, display_name: "Existing data" }]);
    });

    await t.test("profile updates and private files stay with their approved owner", async () => {
      await become(owner);
      assert.equal((await db.query("update public.profiles set bio='New bio' where id=$1 returning id", [owner])).rows.length, 1);
      assert.equal((await db.query("update public.profiles set bio='Other bio' where id=$1 returning id", [other])).rows.length, 0);
      await assert.rejects(db.query("update public.profiles set created_at=now()"), { code: "42501" });
      await assert.rejects(db.query("update public.profiles set bio=repeat('x',501)"), { code: "23514" });
      await db.query("insert into storage.objects values ('profile-images',$1)", [owner + "/avatar.webp"]);
      await assert.rejects(db.query("insert into storage.objects values ('profile-images',$1)", [other + "/avatar.webp"]), { code: "42501" });
      await become(other);
      assert.deepEqual((await db.query("select * from storage.objects")).rows, []);
      assert.equal((await db.query("delete from storage.objects returning name")).rows.length, 0);
      assert.deepEqual((await db.query("select id from public.profiles")).rows, [{ id: other }]);
      await become(admin);
      assert.deepEqual(await access(), { status: "approved", role: "admin" });
      assert.deepEqual((await db.query("select id from public.profiles")).rows, [{ id: admin }]);
    });

    await t.test("suspension and revocation take effect under the same JWT identity", async () => {
      await db.exec("reset role");
      await db.query("update private.account_access set status='suspended' where user_id=$1", [owner]);
      await become(owner);
      assert.deepEqual(await access(), { status: "suspended", role: null });
      assert.deepEqual((await db.query("select * from storage.objects")).rows, []);
      assert.deepEqual((await db.query("select id from public.profiles")).rows, []);
      await db.exec("reset role");
      await db.query("update private.account_access set status='active', beta_approved_at=null where user_id=$1", [owner]);
      await db.exec("set role authenticated");
      assert.deepEqual(await access(), { status: "pending", role: null });
    });
  } finally {
    await db.close();
  }
});
