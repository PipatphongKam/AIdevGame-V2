# AIdevGame V2 สำหรับ Antigravity

เปิดโฟลเดอร์ `AIdevGame-V2` ใน Antigravity แล้วอ่าน `AGENTS.md`, `PROJECT_SPEC.md`, `DESIGN_SPEC.md` และ `ROADMAP.md` ก่อนแก้ไข

## เปิดเว็บในเครื่อง

หน้าเริ่มต้นคือ `index.html` เปิดผ่าน Local Preview แบบ HTTP เพราะเว็บโหลด JavaScript แบบ ES Modules หรือถ้ามี Python ให้รันคำสั่งนี้ในโฟลเดอร์โปรเจกต์

```sh
python -m http.server 5173 --bind 127.0.0.1
```

จากนั้นเปิด `http://127.0.0.1:5173/` เว็บใช้ Supabase เดิมผ่านคีย์สำหรับเบราว์เซอร์ใน `js/public-config.js` หน้าสมาชิกต้องลงชื่อเข้าใช้ด้วยบัญชี Closed Beta ที่ได้รับอนุมัติ

## รันชุดทดสอบ

ใช้ Node.js 22 ขึ้นไป

```sh
npm ci
npm test
```

ชุดทดสอบใช้ฐานข้อมูลแยกในเครื่องและ SQL พื้นฐานที่แนบใน `tests/fixtures/legacy/` รันได้จาก ZIP โดยไม่ต้องใช้โปรเจกต์รุ่นก่อนหรือข้อมูลรับรองของ Supabase

ดูประวัติ SQL ที่ใช้กับ Supabase เดิมใน `ROADMAP.md` ก่อนใช้ migration ใดซ้ำ การเปลี่ยนฐานข้อมูลหรือเผยแพร่เว็บจริงต้องได้รับอนุมัติตาม `AGENTS.md`
