# Task 05 — Automated Test, Dokumentasi Root & Verifikasi Akhir

## Informasi Task
- **Urutan**: 5 dari 5
- **Prasyarat**: Task 01 sampai Task 04 selesai.
- **File yang dibuat**:
  - `test/socket-server.test.mjs`
  - `README.md` (di root proyek)
- **Acuan**: [PLAN.md](../PLAN.md) bagian 5, 6, dan 8.

## Tujuan
Menulis suite pengujian otomatis untuk memverifikasi seluruh kontrak backend real-time Socket.IO & `/api/health`, menyusun dokumentasi penggunaan yang jelas di root proyek, serta melakukan verifikasi akhir seluruh proyek.

## Detail Pekerjaan

### 1. `test/socket-server.test.mjs` (ES Module)
Gunakan `node:test`, `node:assert/strict`, `socket.io-client`, dan `createStandaloneChatServer` dari `../server/socket.mjs`.
Buat helper untuk:
- Start server pada port acak (`httpServer.listen(0, '127.0.0.1')`)
- Membuka koneksi client (`transports: ['websocket']`, `path: '/socket.io'`)
- Menutup semua client + `io.close()` + `httpServer.close()` di `afterEach` agar proses test selalu selesai bersih tanpa hang.

Daftar **11 skenario uji wajib**:
1. `GET /api/health` mengembalikan `200` JSON `{ status: 'ok', online: 0 }`.
2. Helper sanitasi membersihkan karakter kontrol, merapikan spasi nama, dan mempertahankan `\n` pada pesan.
3. Validasi `user:join` menolak username kosong, terlalu pendek (`"a"`), dan terlalu panjang (`> 24` karakter) via ack `{ ok: false }`.
4. Validasi `user:join` tanpa callback ack tetap mengirim event `chat:error`.
5. Dua client bergabung, `users:update` berisi 2 user akurat, `GET /api/health` melaporkan `online: 2`, dan pesan dari Client A diterima real-time oleh Client A & Client B dengan `id`, `socketId`, `username`, `color`, dan `timestamp` dari server.
6. Client C yang baru bergabung menerima riwayat pesan sebelumnya via `chat:history`.
7. Indikator mengetik: Client A emit `typing:start` -> Client B menerima `typing:update` berisi Client A -> Client A emit `typing:stop` -> `typing:update` kosong kembali.
8. Mengirim `chat:message` otomatis menghapus pengirim dari `typingUsers`.
9. Validasi `chat:message` menolak pesan dari socket yang belum join, pesan kosong/whitespace, dan pesan `> 1000` karakter.
10. Saat Client A `disconnect`, Client B menerima `users:update` (tinggal 1 user) dan notifikasi `chat:system`. Saat Client B `user:leave`, online menjadi `0` dan koneksi yang sama tetap bisa join ulang dengan nama baru.
11. Batas riwayat `MAX_HISTORY = 100`: mengirim 105 pesan menghasilkan tepat `100` pesan terakhir di `chat:history` (pesan ke-1 s.d. ke-5 terhapus).

### 2. `README.md` (Root Proyek — Bahasa Indonesia)
Sertakan informasi berikut dengan ringkas dan rapi:
- Deskripsi proyek & daftar fitur utama.
- Stack teknologi (**Next.js App Router + TypeScript + Tailwind CSS + Socket.IO + Custom Server `server.mjs`** — 1 project, 1 port `3000`).
- Prasyarat (Node.js >= 20).
- Cara instalasi (`npm install`), mode development (`npm run dev`), dan mode produksi (`npm run build` lalu `npm start`).
- Cara mengganti port di PowerShell (`$env:PORT=4000; npm run dev`).
- Cara mengakses dari perangkat lain di Wi-Fi/LAN lokal.
- Cara menjalankan `npm test` dan `npm run typecheck`.
- Catatan penting:
  - Riwayat chat disimpan **in-memory** (hilang saat server restart).
  - Arsitektur Custom Server cocok untuk localhost/VPS/Docker/Railway/Render/Fly.io (bukan Vercel serverless biasa).
- Tautan ke dokumentasi perencanaan di `docs/README.md` dan `docs/PLAN.md`.

### 3. Verifikasi Akhir
- Jalankan `npm run typecheck`, `npm test`, dan `npm run build` (jika ada perbaikan bug pada kode selama pengujian, wajib jalankan ulang ketiganya).

## Kriteria Selesai (Definition of Done)
- [ ] `test/socket-server.test.mjs` mencakup seluruh 11 skenario uji.
- [ ] `npm test` lulus 100% tanpa error atau proses hang.
- [ ] `npm run typecheck` dan `npm run build` lulus 0 error.
- [ ] `README.md` root lengkap dan mudah diikuti.
- [ ] Status Task 05 di `docs/README.md` diperbarui menjadi `[x] Selesai`.

## Cara Verifikasi
```powershell
npm run typecheck; npm test; npm run build
```

---

## Prompt Siap Pakai (Task 05)

Salin dan kirim prompt di bawah ini untuk menjalankan Task 05:

```text
Kerjakan Task 05 (task terakhir) dari proyek Web Chat Real-Time (Next.js + Custom Server + Socket.IO) di D:\LATIHAN\vibe_coding.

Instruksi:
1. Baca terlebih dahulu docs/PLAN.md dan docs/tasks/task-05-tests-build-and-docs.md.
2. Buat test/socket-server.test.mjs menggunakan node:test, node:assert/strict, dan socket.io-client yang mencakup seluruh 11 skenario uji wajib.
3. Buat README.md di root proyek (Bahasa Indonesia) sesuai instruksi.
4. Jalankan `npm run typecheck`, `npm test`, dan `npm run build`. Jika test menemukan bug di server/socket.mjs, server.mjs, atau kode frontend, perbaiki seperlunya lalu jalankan ulang semua pemeriksaan.
5. Perbarui status Task 05 di docs/README.md menjadi [x] Selesai.
6. Setelah selesai, berikan kepada saya:
   - Ringkasan akhir seluruh proyek (semua file utama, hasil typecheck/test/build, serta panduan singkat menguji manual di browser).
   - Saran pengembangan lanjutan opsional (mis. dark mode, multi-room, database SQLite/PostgreSQL).
```
