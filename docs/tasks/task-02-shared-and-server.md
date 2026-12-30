# Task 02 — Tipe Bersama & Custom Server Socket.IO

## Informasi Task
- **Urutan**: 2 dari 5
- **Prasyarat**: Task 01 selesai (`next`, `socket.io`, `typescript` sudah terpasang).
- **File yang dibuat**:
  - `src/types/chat.ts`
  - `server/socket.mjs`
  - `server.mjs`
- **Acuan**: [PLAN.md](../PLAN.md) bagian 3, 4, 5, 6, dan 7.

## Tujuan
Menetapkan kontrak tipe TypeScript bersama untuk frontend, membangun modul server Socket.IO real-time yang modular dan mudah diuji (`server/socket.mjs`), serta membuat entry point tunggal `server.mjs` yang menggabungkan Next.js, endpoint `GET /api/health`, dan Socket.IO dalam **1 proses dan 1 port**.

## Detail Pekerjaan

### 1. `src/types/chat.ts`
Definisikan dan ekspor seluruh tipe sesuai [PLAN.md](../PLAN.md) bagian 5A:
- `ChatUser`, `ChatMessage`, `SystemMessage`, `ChatFeedItem`, `TypingUser`
- `ConnectionStatus` (`'connected' | 'reconnecting' | 'disconnected'`)
- `JoinAckResponse`, `MessageAckResponse`
- Konstanta bersama: `MIN_USERNAME_LEN = 2`, `MAX_USERNAME_LEN = 24`, `MAX_MESSAGE_LEN = 1000`.

### 2. `server/socket.mjs` (ES Module)
Ekspor konstanta dan helper:
- `MAX_HISTORY = 100`
- `MIN_USERNAME_LEN = 2`, `MAX_USERNAME_LEN = 24`
- `MAX_MESSAGE_LEN = 1000`
- `USER_COLORS` (8 warna sesuai [PLAN.md](../PLAN.md) bagian 7)
- `sanitizeUsername(raw)`:
  - Pastikan `typeof raw === 'string'`.
  - Hapus karakter kontrol `[\u0000-\u001F\u007F]`.
  - Rapikan spasi ganda (`/\s+/g` -> `' '`) lalu `trim()`.
  - Kembalikan `{ ok: true, value }` jika panjang `2..24`, selain itu `{ ok: false, error: '...' }` (pesan Bahasa Indonesia yang jelas).
- `sanitizeMessageText(raw)`:
  - Pastikan `typeof raw === 'string'`.
  - Normalisasi `\r\n` dan `\r` menjadi `\n`.
  - Hapus karakter kontrol selain `\n` (`[\u0000-\u0009\u000B-\u001F\u007F]`).
  - `trim()`.
  - Kembalikan `{ ok: true, value }` jika panjang `1..1000`, selain itu `{ ok: false, error: '...' }`.
- `attachSocketServer(httpServer)`:
  - Membuat `new Server(httpServer, { path: '/socket.io' })`.
  - State lokal per instance: `users = new Map()`, `typingUsers = new Set()`, `messages = []`, `colorCursor = 0`.
  - Helper internal:
    - `createSystemMessage(text)` dengan `crypto.randomUUID()` dan `new Date().toISOString()`.
    - `emitUsersUpdate()` -> `io.emit('users:update', Array.from(users.values()))`.
    - `emitTypingUpdate()` -> `io.emit('typing:update', list)` berisi `{ id, username }` yang masih ada di `users`.
    - `removeUser(socketId)` -> hapus dari `users` & `typingUsers`; jika sebelumnya terdaftar, broadcast `users:update`, `typing:update`, dan `chat:system` (`"<username> keluar dari chat"`).
  - Event Socket.IO (100% sesuai [PLAN.md](../PLAN.md) bagian 5):
    - `user:join` — validasi `payload?.username`; jika gagal, panggil `ack({ ok: false, error })` atau emit `chat:error` bila tanpa `ack`. Jika socket sudah join sebelumnya dengan nama baru, perbarui dengan bersih tanpa duplikasi. Kirim `user:joined`, `chat:history`, lalu broadcast `users:update` & `chat:system` (`"<username> bergabung ke chat"`), serta `ack({ ok: true, user })`.
    - `chat:message` — tolak jika belum join atau teks tidak valid. Gunakan `crypto.randomUUID()`, `username` & `color` dari `users.get(socket.id)`, dan `timestamp` dari server. Simpan ke `messages` (jika `length > MAX_HISTORY`, `shift()`). Hapus dari `typingUsers` lalu `emitTypingUpdate()`. Broadcast `chat:message`, serta `ack({ ok: true, message })`.
    - `typing:start` / `typing:stop` — hanya bekerja jika socket sudah join.
    - `user:leave` — panggil `removeUser(socket.id)` tanpa memutus koneksi socket.
    - `disconnect` — panggil `removeUser(socket.id)`.
  - Kembalikan `{ io, getState: () => ({ users, messages, typingUsers }), getOnlineCount: () => users.size }`.
- `createStandaloneChatServer()`:
  - Membuat `http.createServer` sederhana dengan handler `GET /api/health` -> JSON `{ status: 'ok', online: chat.getOnlineCount() }` dan memasang `attachSocketServer(httpServer)`.
  - Berguna khusus untuk automated test (`test/socket-server.test.mjs`) agar cepat dan tidak perlu menyalakan compiler Next.js!

### 3. `server.mjs` (ES Module Entry Point)
- Deteksi mode produksi:
  ```js
  const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
  const dev = !isProd;
  ```
- Ambil konfigurasi:
  - `const port = Number(process.env.PORT) || 3000;`
  - `const listenHost = process.env.HOST || '0.0.0.0';`
  - `const nextHostname = listenHost === '0.0.0.0' ? 'localhost' : listenHost;`
- Inisialisasi Next.js:
  ```js
  const app = next({ dev, hostname: nextHostname, port });
  const handle = app.getRequestHandler();
  ```
- Setelah `await app.prepare()`:
  - Buat `httpServer = createServer(async (req, res) => { ... })`.
  - Parse URL menggunakan `new URL(req.url || '/', 'http://localhost')` (bukan `url.parse` yang deprecated).
  - Jika `req.method === 'GET' && url.pathname === '/api/health'`, balas `200 OK` JSON `{ status: 'ok', online: chat.getOnlineCount() }` (`Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`).
  - Selain itu teruskan ke `await handle(req, res)`.
  - Pasang `const chat = attachSocketServer(httpServer)` (Socket.IO hanya menangani path `/socket.io` sehingga WS HMR Next.js tetap aman).
  - `httpServer.listen(port, listenHost, () => console.log(...))` menampilkan URL lokal `http://localhost:${port}`.
  - Tangani error `try/catch` pada request handler (balas `500` bila terjadi error tak terduga) dan graceful shutdown sederhana untuk `SIGINT`/`SIGTERM`.

## Kriteria Selesai (Definition of Done)
- [ ] `src/types/chat.ts` ter-typecheck tanpa error.
- [ ] `server/socket.mjs` memenuhi seluruh kontrak event, sanitasi, batas `MAX_HISTORY = 100`, dan mengekspor `attachSocketServer` + `createStandaloneChatServer`.
- [ ] `server.mjs` menyatukan Next.js + `GET /api/health` + Socket.IO dalam 1 port tanpa mengganggu HMR.
- [ ] `node --check server.mjs`, `node --check server/socket.mjs`, dan `npm run typecheck` lulus.
- [ ] Smoke check `createStandaloneChatServer()` pada port acak (`0`) dan hit `/api/health` mengembalikan `200 { status: 'ok', online: 0 }`.
- [ ] Status Task 02 di `docs/README.md` diperbarui menjadi `[x] Selesai`.

## Cara Verifikasi
```powershell
node --check server.mjs; node --check server/socket.mjs; npm run typecheck; node --input-type=module -e "import { createStandaloneChatServer } from './server/socket.mjs'; const { httpServer, io } = createStandaloneChatServer(); httpServer.listen(0, '127.0.0.1', async () => { const { port } = httpServer.address(); const res = await fetch('http://127.0.0.1:' + port + '/api/health'); console.log(res.status, await res.json()); io.close(); httpServer.close(); });"
```

---

## Prompt Siap Pakai (Task 02)

Salin dan kirim prompt di bawah ini untuk menjalankan Task 02:

```text
Kerjakan Task 02 dari proyek Web Chat Real-Time (Next.js + Custom Server + Socket.IO) di D:\LATIHAN\vibe_coding.

Instruksi:
1. Baca terlebih dahulu docs/PLAN.md dan docs/tasks/task-02-shared-and-server.md.
2. Kerjakan HANYA cakupan Task 02:
   - Buat src/types/chat.ts berisi seluruh tipe TypeScript bersama & konstanta panjang input.
   - Buat server/socket.mjs (ESM) berisi helper sanitasi, attachSocketServer(httpServer), createStandaloneChatServer(), dan seluruh event Socket.IO sesuai kontrak PLAN.md.
   - Buat server.mjs (ESM) yang menggabungkan Next.js, endpoint GET /api/health (membaca online count langsung dari chat state), dan Socket.IO di 1 port (default 3000, dukung flag --prod).
3. Jalankan perintah verifikasi syntax check, typecheck, dan smoke check /api/health yang tertulis di task-02-shared-and-server.md.
4. Perbarui status Task 02 di docs/README.md menjadi [x] Selesai.
5. Jangan membuat komponen UI, hook, atau test/socket-server.test.mjs dulu.
6. Setelah selesai, berikan kepada saya:
   - Ringkasan jelas pekerjaan yang dilakukan (file dibuat, event & validasi server, hasil verifikasi).
   - Prompt siap pakai untuk menjalankan Task 03 berdasarkan docs/tasks/task-03-socket-hook-and-ui.md.
```
