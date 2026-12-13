# Phase 2 · ตรวจ Supabase จริง

## 1. ตรวจแบบอ่านอย่างเดียวใน Dashboard

1. เปิดโปรเจกต์ Supabase เดิม แล้วรัน [check-identity.sql](check-identity.sql) ทั้งไฟล์ใน **SQL Editor** ผลอยู่ใน JSON หนึ่งแถวชื่อ `identity_check` เก็บเฉพาะจำนวนและผลตรวจไว้เป็นหลักฐาน
2. เทียบกับไฟล์เดิม `../tests/fixtures/legacy/supabase/migrations/202611270001_identity.sql` บันทึกเดิมระบุว่า operator ใช้ไฟล์นี้บนระบบจริง และ API ยังรู้จัก `profiles` กับ `current_account_role()` รายการ migration history และรายละเอียด policy จริงยังต้องยืนยันใน Dashboard

| จุดตรวจ | ผลที่ต้องได้ก่อนเปลี่ยน |
| --- | --- |
| RLS และข้อมูลเดิม | `public.profiles`, `private.account_access`, `storage.objects` เปิด RLS จำนวน `auth_accounts`, `profiles` และ `identity_access_rows` ตรงกัน และ trigger `on_auth_user_created` เปิดอยู่ |
| Policy และ grants | Profile มี `read_own_profile` และ `edit_own_profile` สำหรับ `authenticated` ใช้เงื่อนไขเจ้าของและ `current_account_role()` ผู้ใช้ทั่วไปแก้ได้เฉพาะ `avatar_url, bio, display_name, github_url, username, website_url` บัญชี `anon` อ่านไม่ได้ และทั้งสอง role เข้าถึง schema `private` ไม่ได้ |
| Storage | `profile-images` เป็น private, 2 MiB, JPEG/PNG/WebP มี policy `owner_read_profile_images`, `owner_insert_profile_images`, `owner_remove_profile_images` ที่ตรวจ bucket, โฟลเดอร์ UUID เจ้าของ และบทบาท หยุดหากมี policy อื่นที่ทำให้เข้าถึงรูปใน bucket นี้ได้กว้างกว่าเดิม |
| บทบาทและ migration | `current_account_role()` ต้องตรงกับ baseline และเรียกได้เฉพาะจาก role ที่มีสิทธิ์ `beta_approved_at` กับ `current_beta_status()` ต้องยังไม่มี ถ้าพบอย่างใดอย่างหนึ่งหรือผลไม่ตรง baseline ให้หยุดและเทียบ schema ก่อนรัน |
| แอดมิน | `eligible_legacy_admins` ต้องมากกว่า 0 ให้เจ้าของตรวจว่าแอดมินที่ยังใช้งานจริงมี role `admin`, status `active` และยืนยันอีเมลแล้ว พร้อมทดสอบล็อกอินเดิมอย่างน้อยหนึ่งบัญชี ถ้าจำนวนเป็น 0 ให้หยุดและขออนุมัติระบุแอดมินคนแรกแยกต่างหาก |

ถ้า `has_cli_migration_history = true` ให้รัน `select version from supabase_migrations.schema_migrations order by version;` และเก็บรายการไว้เทียบ ถ้าไม่มี `202611270001` แต่ catalog ตรงกับ baseline อาจเคยใช้ SQL Editor ซึ่งไม่บันทึก CLI history หากพบ `202611280001` ให้ตรวจสิ่งที่ถูกใช้จริงก่อนดำเนินการ รอบนี้ใช้ไฟล์ V2 เพียงครั้งเดียวหลังอนุมัติ โดยคงประวัติเดิมและบันทึกวันที่กับชื่อไฟล์ที่รันในบันทึกการเปลี่ยนแปลง [Supabase migration history](https://supabase.com/docs/guides/deployment/database-migrations)

### แต่งตั้งแอดมินคนแรก

ผลตรวจล่าสุดมีหนึ่งบัญชีและไม่มีแอดมิน โครงสร้างเดิมกำหนดให้บัญชีเริ่มด้วยบทบาท `member` และแยกสถานะ `active` / `suspended` ออกจากบทบาท

1. เข้าสู่ระบบแอปเดิมด้วยบัญชีของคุณ แล้วเปิด **Authentication → Users** ใน Supabase Dashboard ของโปรเจกต์เดิม เทียบอีเมลของบัญชีที่ใช้เข้าสู่ระบบกับรายการใน Dashboard และคัดลอก User UID ไว้ใช้ใน SQL Editor
2. ใน **SQL Editor → New query** แทน UUID ตัวอย่างด้วย User UID ที่ตรวจแล้ว และรันคำสั่งอ่านอย่างเดียวนี้ คาดว่าผลจะมีหนึ่งแถวที่เป็น `member`, `active` และ `email_confirmed = true` ใช้ผลสามค่านี้เพื่อขออนุมัติ โดยเก็บ UID ไว้ใน Dashboard

   ```sql
   select a.role, a.status, u.email_confirmed_at is not null as email_confirmed
   from private.account_access a
   join auth.users u on u.id = a.user_id
   where u.id = '00000000-0000-4000-8000-000000000000'::uuid;
   ```

3. หลังยืนยันความเป็นเจ้าของและได้รับอนุมัติชัดเจน ให้รัน SQL ด้านล่างด้วย UID เดียวกัน คำสั่งเปลี่ยนเฉพาะบทบาทของบัญชีเป้าหมายที่ยังเป็นสมาชิก มีสถานะ active และยืนยันอีเมลแล้ว โดยต้องยังไม่มีแอดมินในตาราง คาดว่าจะได้หนึ่งแถวเป็น `admin` ถ้าได้ศูนย์แถวให้หยุดและตรวจเงื่อนไข

   ```sql
   update private.account_access a
   set role = 'admin'
   from auth.users u
   where a.user_id = u.id
     and u.id = '00000000-0000-4000-8000-000000000000'::uuid
     and a.role = 'member'
     and a.status = 'active'
     and u.email_confirmed_at is not null
     and not exists (select 1 from private.account_access where role = 'admin')
   returning a.role;
   ```

4. รันคำสั่งอ่านอย่างเดียวในข้อ 2 ซ้ำ คาดว่าได้ `admin`, `active` และ `email_confirmed = true` จากนั้นตรวจ `account_counts.eligible_legacy_admins = 1` ใน [check-identity.sql](check-identity.sql)

## 2. จัดบัญชีทดสอบหลังอนุมัติ

1. ใช้ผู้ทดสอบที่สมัครใจสองคนสำหรับตรวจสิทธิ์รอบแรก ยืนยันว่าควบคุมกล่องอีเมลของตนจริง เช่น ให้ตอบรหัสใช้ครั้งเดียวจากกล่องนั้นโดยตรง เก็บเพียงผลการยืนยัน
2. ใน **Authentication → Users → Add user → Create new user** ใช้อีเมลที่ตรวจแล้ว ตั้งรหัสสุ่มแยกกัน และใช้ **Auto Confirm User** เฉพาะบัญชีที่ยืนยันเจ้าของแล้ว ส่งรหัสผ่านเป็นการส่วนตัวและเก็บอีเมลกับรหัสผ่านไว้นอก repo และแชต คง Confirm Email, Site URL, callback, เทมเพลต และค่า SMTP เดิมไว้ [Supabase Auth Admin](https://supabase.com/docs/reference/javascript/auth-admin-createuser)

## 3. หลังอนุมัติ migration และการตั้งค่า

1. ใช้เฉพาะ [202611280001_closed_beta.sql](migrations/202611280001_closed_beta.sql) ครั้งเดียวผ่าน MCP ที่ให้สิทธิ์เขียนชั่วคราวเฉพาะ AIdevGame แล้วคืน read-only ไฟล์เพิ่ม `beta_approved_at` และคงสิทธิ์แอดมินเดิมที่ active และยืนยันแล้ว ข้อมูลและ role เดิมยังอยู่ สมาชิกต้องได้รับอนุมัติ Beta เพื่อใช้โปรไฟล์และ Storage หาก transaction ล้มเหลวให้ตรวจ catalog ก่อนลองใหม่
2. รัน [check-identity.sql](check-identity.sql) หลังใช้ migration คาดว่า `migration_prerequisites.beta_status_exists` และ `migration_prerequisites.beta_approved_at_exists` เป็น `true` และ `account_counts.eligible_admins_without_approval` เป็น 0 ตรวจ RLS และ policy เทียบผลเดิม

3. เปิดการทดสอบ V2 ในเครื่องหลัง migration โดยตั้ง `enabled: true` และคง `selfServiceEnabled: false` ใน `js/public-config.js`
4. เมื่อต้องอนุมัติบัญชีทดสอบ ให้ตรวจ UUID ใน **Authentication → Users** แล้วใช้คำสั่งที่ได้รับอนุมัติกับ UUID ของบัญชีทดสอบที่ระบุ คาดว่าจะอัปเดตหนึ่งแถวเมื่อบัญชียืนยันอีเมลแล้วและยัง pending

   ```sql
   update private.account_access a
   set beta_approved_at = now()
   from auth.users u
   where a.user_id = u.id
     and u.id = '00000000-0000-4000-8000-000000000000'::uuid
     and u.email_confirmed_at is not null
     and a.status = 'active' and a.beta_approved_at is null;
   ```

## 4. เกณฑ์ผ่านบนระบบจริง

| การทดสอบ | ผลที่ต้องได้ |
| --- | --- |
| Session | บัญชีรายบุคคลที่แอดมินจัดให้ลงชื่อเข้าได้ รีโหลดแล้วยังมี session และหลังออกจากระบบเข้าถึงโปรไฟล์ไม่ได้ |
| Visitor, pending และ approved | Visitor เรียก RPC/อ่านโปรไฟล์ไม่ได้ บัญชี pending ได้สถานะของตัวเองและอ่านหรือเขียนโปรไฟล์/Storage ไม่ได้ เมื่ออนุมัติแล้วแก้ได้เฉพาะโปรไฟล์ตัวเองและเข้าถึงไฟล์ในโฟลเดอร์ UUID ของตน ทดสอบผ่าน API ด้วย session ของบัญชีทดสอบแยกกัน รวมถึงความพยายามอ่าน แก้ และเข้าถึงไฟล์ของอีกบัญชี |
| Admin และการเพิกถอน | แอดมินเดิมได้ `current_account_role() = admin` และเข้าถึงโปรไฟล์ตัวเองได้ บัญชีสมาชิกยกระดับสิทธิ์เองไม่ได้ เมื่อระงับหรือถอนอนุมัติบัญชีทดสอบ session เดิมต้องใช้เข้าถึงโปรไฟล์หรือ Storage ไม่ได้ |

บันทึกเฉพาะผลผ่าน/ไม่ผ่านและประเภทบัญชีไว้ใน ROADMAP เริ่ม Phase 3 หลังทดสอบ session และการแยกสิทธิ์บนระบบจริงผ่านครบ

ชุดทดสอบ local ใช้ npm ci แล้วรัน npm test จาก root โดยใช้ PostgreSQL แยกผ่าน PGlite และ baseline ที่แนบใน tests/fixtures/legacy/
