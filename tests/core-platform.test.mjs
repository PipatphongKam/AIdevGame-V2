import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const legacy = process.env.AIDEVGAME_LEGACY_PATH ?? fileURLToPath(new URL("./fixtures/legacy/", import.meta.url));
const modulePath = process.env.PGLITE_MODULE;
const { PGlite } = await import(modulePath ? pathToFileURL(resolve(modulePath)).href : "@electric-sql/pglite");
const migration = new URL("../supabase/migrations/202612070001_core_platform.sql", import.meta.url);
const admin = "00000000-0000-4000-8000-000000000001";
const creator = "00000000-0000-4000-8000-000000000002";
const member = "00000000-0000-4000-8000-000000000003";
const pending = "00000000-0000-4000-8000-000000000004";
const game = "00000000-0000-4000-8000-000000000011";

test("core platform protects listings and records real activity", async () => {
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
      grant usage on schema storage to anon, authenticated;
      grant select, insert, delete on storage.objects to anon, authenticated;
    `);
    await db.exec(await readFile(resolve(legacy, "supabase/migrations/202611270001_identity.sql"), "utf8"));
    await db.query("insert into auth.users values ($1, now(), null)", [admin]);
    await db.query("update private.account_access set role='admin' where user_id=$1", [admin]);
    await db.exec(await readFile(new URL("../supabase/migrations/202611280001_closed_beta.sql", import.meta.url), "utf8"));
    await db.query("insert into auth.users select unnest($1::uuid[]), now(), null", [[creator, member, pending]]);
    await db.query("update private.account_access set beta_approved_at=now() where user_id=any($1::uuid[])", [[creator, member]]);

    const query = (sql, values = []) => db.query(sql, values).then(({ rows }) => rows);
    async function become(id) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id ?? ""]);
      await db.exec(id ? "set role authenticated" : "set role anon");
    }

    await db.exec(await readFile(migration, "utf8"));
    await become(pending);
    await assert.rejects(query("insert into public.game_listings (title) values ('Blocked')"), { code: "42501" });
    await assert.rejects(query("select public.submit_beta_feedback('test')"), { code: "42501" });

    await become(creator);
    await query("insert into public.game_listings (id,title) values ($1,'Arcade test')", [game]);
    await assert.rejects(query("update public.game_listings set status='published' where id=$1", [game]), { code: "23514" });
    await assert.rejects(query("update public.game_listings set game_url='https://example.org@elsewhere.test' where id=$1", [game]), { code: "23514" });
    const cover = creator + "/" + game + "/cover.webp";
    await query("insert into storage.objects values ('game-covers',$1)", [cover]);
    await become(null);
    assert.deepEqual(await query("select id from public.game_listings"), []);
    assert.deepEqual(await query("select name from storage.objects"), []);
    await assert.rejects(query("select public.record_game_event($1,'view')", [game]), { code: "22023" });

    await become(creator);
    await query(`update public.game_listings set summary='Short', description='Long', category='Arcade',
      game_url='https://example.org/play', inspiration='An idea', development='Built it', instructions='Use arrows',
      ai_tools=array['Tool'], cover_path=$2, status='published' where id=$1`, [game, cover]);
    await become(null);
    assert.deepEqual(await query("select id from public.game_listings"), [{ id: game }]);
    assert.deepEqual(await query("select name from storage.objects"), [{ name: cover }]);
    await query("select public.record_game_event($1,'view'), public.record_game_event($1,'play')", [game]);
    await assert.rejects(query("select * from private.game_activity"), { code: "42501" });

    await become(member);
    assert.deepEqual(await query("update public.game_listings set title='Forbidden' where id=$1 returning id", [game]), []);
    await assert.rejects(query("insert into storage.objects values ('game-covers',$1)", [creator + "/" + game + "/other.webp"]), { code: "42501" });
    await assert.rejects(query("select public.moderate_game($1,true)", [game]), { code: "42501" });
    await query("select public.report_game($1,'Broken link')", [game]);
    await query("select public.submit_beta_feedback('Useful test')");

    await become(creator);
    assert.deepEqual(await query("select views,plays from public.my_game_statistics() where game_id=$1", [game]), [{ views: 1, plays: 1 }]);
    await become(admin);
    assert.equal((await query("select * from public.admin_platform_statistics()"))[0].published_game_count, 1);
    const inbox = await query("select * from public.admin_beta_inbox()");
    assert.equal(inbox.length, 2);
    const report = inbox.find(row => row.kind === "report");
    await query("select public.resolve_beta_item($1,$2)", [report.kind, report.id]);
    assert.equal((await query("select * from public.admin_beta_inbox()")).length, 1);
    await query("select public.moderate_game($1,true)", [game]);
    await become(null);
    assert.deepEqual(await query("select id from public.game_listings"), []);
    assert.deepEqual(await query("select name from storage.objects"), []);
    await become(creator);
    await assert.rejects(query("update public.game_listings set status='published' where id=$1", [game]), { code: "42501" });
    await become(admin);
    await query("select public.moderate_game($1,false)", [game]);
    await query("select public.set_member_beta_access($1,true)", [pending]);
    await become(pending);
    assert.deepEqual(await query("select public.current_beta_status() as status"), [{ status: "approved" }]);
    await become(creator);
    await query("update public.game_listings set status='archived' where id=$1", [game]);
    await become(null);
    assert.deepEqual(await query("select id from public.game_listings"), []);
  } finally {
    await db.close();
  }
});

