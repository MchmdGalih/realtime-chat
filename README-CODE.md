# README-CODE — Panduan Teknis & Bedah Kode

Dokumentasi ini ditujukan untuk developer yang ingin memahami cara kerja internal, alur data, kontrak event, serta cara memodifikasi kode proyek **WebChat Publik (Next.js + Custom Server + Socket.IO)**.

Untuk panduan instalasi dan penggunaan sehari-hari, lihat [README.md](./README.md).

---

## Daftar Isi

1. [Gambaran Arsitektur & Alur Sistem](#1-gambaran-arsitektur--alur-sistem)
2. [Peta File & Tanggung Jawab](#2-peta-file--tanggung-jawab)
3. [Bedah Backend (`server.mjs` & `server/socket.mjs`)](#3-bedah-backend-servermjs--serversocketmjs)
4. [Kontrak Tipe & Event Socket.IO](#4-kontrak-tipe--event-socketio)
5. [Bedah Frontend (App Router, Socket Client, Hook & UI)](#5-bedah-frontend-app-router-socket-client-hook--ui)
6. [Bedah Pengujian Otomatis (`test/socket-server.test.mjs`)](#6-bedah-pengujian-otomatis-testsocket-servertestmjs)
7. [Keamanan & Invarian Kode](#7-keamanan--invarian-kode)
8. [Resep Modifikasi & Pengembangan Lanjutan](#8-resep-modifikasi--pengembangan-lanjutan)

---

## 1. Gambaran Arsitektur & Alur Sistem

Seluruh aplikasi berjalan dalam **satu proses Node.js** (`server.mjs`) dan **satu port (`3000`)**. Satu instance `http.Server` melayani:
1. `GET /api/health` (ditangani langsung di `server.mjs` sebelum Next.js agar selalu membaca `users.size` terbaru dari memori).
2. `/socket.io/*` (ditangani oleh Socket.IO server).
3. Semua route lainnya termasuk halaman `/` dan aset `/_next/*` (diteruskan ke Next.js request handler).

```mermaid
flowchart LR
    Browser["Browser (React Client)"]
    HTTP["Node http.Server (:3000)"]
    Health["GET /api/health"]
    Next["Next.js App Router (UI/SSR)"]
    SIO["Socket.IO Server (/socket.io)"]
    Mem["In-Memory State\n(users, messages[100], typingUsers)"]

    Browser -->|"HTTP GET / , /_next/*"| HTTP
    Browser -->|"HTTP GET /api/health"| HTTP
    Browser <-->|"WebSocket /socket.io"| HTTP

    HTTP -->|"pathname === /api/health"| Health
    HTTP -->|"other routes"| Next
    HTTP -->|"path: /socket.io"| SIO

    Health --> Mem
    SIO <--> Mem
```

### Siklus Hidup Koneksi & Pesan

```mermaid
sequenceDiagram
    participant C1 as Client A
    participant S as server.mjs + socket.mjs
    participant C2 as Client B

    C1->>S: HTTP GET /
    S-->>C1: HTML + JS Bundle (Next.js)
    C1->>S: connect (/socket.io)
    C1->>S: emit("user:join", { username }, ack)
    S-->>C1: emit("user:joined", user)
    S-->>C1: emit("chat:history", messages[])
    S-->>C1: emit("users:update", onlineUsers[])
    S-->>C2: emit("users:update", onlineUsers[])
    S-->>C1: emit("chat:system", systemMsg)
    S-->>C2: emit("chat:system", systemMsg)
    S-->>C1: ack({ ok: true, user })

    C1->>S: emit("typing:start")
    S-->>C2: emit("typing:update", typingUsers[])
    C1->>S: emit("chat:message", { text }, ack)
    S-->>C2: emit("typing:update", [])
    S-->>C1: emit("chat:message", message)
    S-->>C2: emit("chat:message", message)
    S-->>C1: ack({ ok: true, message })

    C1->>S: emit("user:leave") / disconnect
    S-->>C2: emit("users:update", onlineUsers[])
    S-->>C2: emit("typing:update", typingUsers[])
    S-->>C2: emit("chat:system", systemMsg)
```

---

## 2. Peta File & Tanggung Jawab

| File | Lapisan | Tanggung Jawab Utama |
|---|---|---|
| [server.mjs](./server.mjs) | Backend Entry | Mempersiapkan Next.js, membuat `http.Server`, melayani `GET /api/health`, memasang Socket.IO, dan menangani graceful shutdown. |
| [server/socket.mjs](./server/socket.mjs) | Backend Logic | Konstanta batas, sanitasi/validasi input, state in-memory, semua listener event Socket.IO, serta factory `createStandaloneChatServer()` untuk test. |
| [src/types/chat.ts](./src/types/chat.ts) | Kontrak Tipe | Konstanta batas sisi frontend (`MIN_USERNAME_LEN`, `MAX_USERNAME_LEN`, `MAX_MESSAGE_LEN`) dan interface/union TypeScript bersama. |
| [src/lib/socket.ts](./src/lib/socket.ts) | Client Transport | Singleton `socket.io-client` khusus browser dengan `path: '/socket.io'` dan `autoConnect: false`. |
| [src/hooks/useChatSocket.ts](./src/hooks/useChatSocket.ts) | Client State | Mengelola siklus koneksi, listener event, `localStorage`, typing debounce, ack timeout, deduplikasi pesan, dan auto-rejoin. |
| [src/app/layout.tsx](./src/app/layout.tsx) | App Router | Root layout (`lang="id"`), metadata halaman, import `globals.css`. |
| [src/app/globals.css](./src/app/globals.css) | Styling | `@import "tailwindcss"`, tinggi `100%`, `overscroll-behavior-y: none`, dan scrollbar tipis kustom. |
| [src/app/page.tsx](./src/app/page.tsx) | App Router | Server Component tipis yang hanya me-render `<ChatApp />`. |
| [src/components/ChatApp.tsx](./src/components/ChatApp.tsx) | UI Orchestrator | Menghubungkan `useChatSocket()` ke seluruh komponen UI dan mengatur state drawer mobile (`isSidebarOpen`). |
| [src/components/JoinModal.tsx](./src/components/JoinModal.tsx) | UI | Form masuk room, sinkronisasi `defaultUsername` dari `localStorage`, status koneksi, dan pesan error. |
| [src/components/ChatHeader.tsx](./src/components/ChatHeader.tsx) | UI | Judul room, jumlah online, nama aktif, badge status koneksi, tombol drawer mobile, dan tombol keluar/ganti nama. |
| [src/components/OnlineSidebar.tsx](./src/components/OnlineSidebar.tsx) | UI | Daftar pengguna online dengan avatar inisial & warna; sidebar statis (`md:block`) dan drawer geser (`md:hidden`). |
| [src/components/MessageList.tsx](./src/components/MessageList.tsx) | UI | Empty state, notifikasi sistem, gelembung pesan kanan/kiri, format jam lokal (`HH:mm`), dan smart auto-scroll. |
| [src/components/TypingIndicator.tsx](./src/components/TypingIndicator.tsx) | UI | Indikator animasi titik & format teks `"A sedang mengetik..."` / `"A dan B..."` / `"A, B, dan N lainnya..."`. |
| [src/components/MessageComposer.tsx](./src/components/MessageComposer.tsx) | UI | Textarea auto-resize, `Enter`/`Shift+Enter` (aman untuk IME), penghitung karakter, tombol kirim, dan banner error. |
| [test/socket-server.test.mjs](./test/socket-server.test.mjs) | Automated Test | 11 skenario uji otomatis backend memakai `node:test`, `node:assert/strict`, dan `socket.io-client`. |

---

## 3. Bedah Backend (`server.mjs` & `server/socket.mjs`)

### A. `server.mjs` (Entry Point Tunggal)

- **Deteksi mode tanpa `cross-env`**:
  ```js
  const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
  const dev = !isProd;
  ```
  Karena itu `package.json` cukup memakai `"start": "node server.mjs --prod"` agar kompatibel di Windows PowerShell, CMD, macOS, maupun Linux.
- **Host & Port**:
  - `PORT`: default `3000`.
  - `HOST`: default `'0.0.0.0'` agar bisa diakses via LAN. Untuk instance `next({ hostname })`, `'0.0.0.0'` dipetakan ke `'localhost'`.
- **Urutan routing HTTP**:
  - `GET /api/health` dicek lebih dulu -> langsung membalas JSON `{ status: 'ok', online: chat.getOnlineCount() }` dengan `Cache-Control: no-store`.
  - Request lain diteruskan ke `handle(req, res)` milik Next.js.
- **Kompatibilitas Next.js HMR**:
  - Socket.IO hanya dipasang dengan `{ path: '/socket.io' }` dan kode tidak mencegat event HTTP `upgrade` lainnya, sehingga HMR Next.js (`/_next/*`) tetap bekerja normal di mode dev.
- **Graceful shutdown**:
  - Menangani `SIGINT` dan `SIGTERM` dengan flag `isShuttingDown` agar tidak dobel, menutup `chat.io.close()` dan `httpServer.close()`, serta memasang pengaman `setTimeout(..., 5000).unref()`.

### B. `server/socket.mjs` (Logika Chat & State In-Memory)

**Konstanta yang diekspor:**
- `MAX_HISTORY = 100` — Batas maksimum pesan yang disimpan di memori.
- `MIN_USERNAME_LEN = 2`, `MAX_USERNAME_LEN = 24`.
- `MAX_MESSAGE_LEN = 1000`.
- `USER_COLORS` — 8 warna hex yang dibagikan bergiliran (*round-robin*) memakai `colorCursor`.

**Sanitasi & validasi:**
- `sanitizeUsername(raw)`:
  - Menolak nilai non-string.
  - Menghapus karakter kontrol `[\u0000-\u001F\u007F]`, merapikan spasi beruntun (`/\s+/g` → `' '`), lalu `.trim()`.
  - Memvalidasi panjang `2–24` karakter.
- `sanitizeMessageText(raw)`:
  - Menolak nilai non-string.
  - Menormalisasi `\r\n` dan `\r` menjadi `\n`.
  - Menghapus `[\u0000-\u0009\u000B-\u001F\u007F]` (perhatikan `\n` / `\u000A` **dipertahankan**, sedangkan `\t` / `\u0009` ikut dibuang).
  - Memvalidasi panjang `1–1000` karakter setelah `.trim()`.
- `respondError(socket, ack, error)`:
  - Jika pengirim menyertakan fungsi callback `ack`, error dikirim via `ack({ ok: false, error })`.
  - Jika tanpa callback `ack`, error dikirim via event `socket.emit('chat:error', { message: error })`.

**State in-memory per instance `attachSocketServer(httpServer)`:**
- `users`: `Map<socketId, ChatUser>` — Sumber kebenaran identitas user online (urut waktu join).
- `typingUsers`: `Set<socketId>` — Daftar socket yang sedang mengetik.
- `messages`: `ChatMessage[]` — Buffer FIFO; saat panjang `> MAX_HISTORY`, elemen tertua dibuang dengan `messages.shift()`.
- `colorCursor`: `number` — Penunjuk warna berikutnya di `USER_COLORS`.

**Alur fungsi internal penting:**
- `removeUser(socketId)` dipanggil oleh `user:leave` maupun `disconnect`:
  - Selalu menghapus `socketId` dari `typingUsers`.
  - Jika user memang terdaftar di `users`, menghapus dari `users` lalu menyiarkan `users:update`, `typing:update`, dan `chat:system` (`"<nama> keluar dari chat"`).
  - Pada `user:leave`, **koneksi socket tidak diputus**, sehingga client bisa langsung `user:join` ulang dengan nama baru.
- `user:join` ketika socket sudah terdaftar (`existingUser`): mempertahankan warna lamanya (`existingUser?.color ?? nextColor()`), memperbarui username & `joinedAt`, dan jika sebelumnya sedang mengetik akan menghapus status mengetik lalu broadcast `typing:update`.
- `createStandaloneChatServer()`: membungkus `http.createServer` ringan (hanya `/api/health` + fallback `404 JSON`) dan `attachSocketServer(httpServer)`. Dipakai oleh automated test agar tidak perlu menyalakan Next.js.

---

## 4. Kontrak Tipe & Event Socket.IO

### A. Tipe di `src/types/chat.ts`

```ts
export const MIN_USERNAME_LEN = 2;
export const MAX_USERNAME_LEN = 24;
export const MAX_MESSAGE_LEN = 1000;
```

> Konstanta batas ini ditulis ulang di `src/types/chat.ts` agar kode frontend TypeScript tetap bersih dan terisolasi dari modul backend `.mjs`. Jika Anda mengubah salah satu nilai ini, ubah di **kedua file** (`server/socket.mjs` dan `src/types/chat.ts`).

| Tipe | Struktur |
|---|---|
| `ChatUser` | `{ id: string; username: string; color: string; joinedAt: string }` |
| `ChatMessage` | `{ id: string; socketId: string; username: string; color: string; text: string; timestamp: string }` |
| `SystemMessage` | `{ id: string; text: string; timestamp: string }` |
| `ChatFeedItem` | `{ kind: 'message'; data: ChatMessage } \| { kind: 'system'; data: SystemMessage }` |
| `TypingUser` | `{ id: string; username: string }` |
| `ConnectionStatus` | `'connected' \| 'reconnecting' \| 'disconnected'` |
| `JoinAckResponse` | `{ ok: true; user: ChatUser } \| { ok: false; error: string }` |
| `MessageAckResponse` | `{ ok: true; message: ChatMessage } \| { ok: false; error: string }` |

### B. Event Client → Server

| Event | Payload | Validasi & Efek Server |
|---|---|---|
| `user:join` | `{ username: string }` + opsional `ack` | Sanitasi username `2–24` karakter. Gagal → `respondError`. Sukses → simpan ke `users`, emit `user:joined` & `chat:history` ke socket tersebut, broadcast `users:update` & `chat:system`, lalu `ack({ ok: true, user })`. |
| `chat:message` | `{ text: string }` + opsional `ack` | Wajib sudah ada di `users`. Sanitasi teks `1–1000` karakter. Sukses → buat `ChatMessage` dengan UUID & metadata server, simpan (maks. 100), hapus pengirim dari `typingUsers` (broadcast `typing:update` bila berubah), broadcast `chat:message`, lalu `ack({ ok: true, message })`. |
| `typing:start` | *(tanpa payload)* | Hanya diterima jika sudah join. Menambah `socket.id` ke `typingUsers` dan broadcast `typing:update` bila belum ada. |
| `typing:stop` | *(tanpa payload)* | Menghapus `socket.id` dari `typingUsers` dan broadcast `typing:update` bila ada. |
| `user:leave` | *(tanpa payload)* | Memanggil `removeUser(socket.id)` tanpa memutus koneksi WebSocket. |

### C. Event Server → Client

| Event | Target | Payload |
|---|---|---|
| `user:joined` | Socket pengirim | `ChatUser` |
| `chat:history` | Socket pengirim | `ChatMessage[]` (maks. 100 pesan terakhir) |
| `chat:message` | Semua client | `ChatMessage` |
| `chat:system` | Semua client | `SystemMessage` |
| `users:update` | Semua client | `ChatUser[]` |
| `typing:update` | Semua client | `TypingUser[]` (client memfilter diri sendiri) |
| `chat:error` | Socket pengirim (bila tanpa `ack`) | `{ message: string }` |

---

## 5. Bedah Frontend (App Router, Socket Client, Hook & UI)

### A. App Router (`src/app/*`)
- `layout.tsx`: mengatur `<html lang="id">`, metadata halaman, dan memuat `globals.css`.
- `globals.css`: menggunakan Tailwind v4 (`@import "tailwindcss"`), mengunci `overflow-x: hidden` dan `overscroll-behavior-y: none`, serta gaya scrollbar tipis.
- `page.tsx`: Server Component ringan yang hanya me-render `<ChatApp />`.

### B. `src/lib/socket.ts`
Menyediakan singleton `getSocket()` khusus browser (`typeof window === 'undefined'` melempar error) dengan:
```ts
socketInstance = io({
  path: '/socket.io',
  autoConnect: false,
});
```
`autoConnect: false` memastikan koneksi baru dibuka di dalam `useEffect` milik `useChatSocket`, bukan saat modul di-import.

### C. `src/hooks/useChatSocket.ts`
Hook pusat yang menyatukan seluruh logika real-time dan state chat:

- **Konstanta lokal**:
  - `STORAGE_KEY = 'webchat:username'`
  - `TYPING_DEBOUNCE_MS = 1500`
  - `ACK_TIMEOUT_MS = 5000`
- **Pencegahan SSR Hydration Mismatch**:
  - `savedUsername` mulai dari `''`, lalu diisi dari `localStorage` hanya di dalam `useEffect` pertama (dengan `try/catch` agar aman saat private browsing/kuota penuh).
- **Refs penting (menghindari stale closure)**:
  - `socketRef`: menyimpan instance singleton socket.
  - `activeUsernameRef`: nama yang sedang aktif dipakai untuk memicu *auto-rejoin* otomatis saat event `connect` terjadi lagi setelah putus.
  - `currentUserIdRef`: cek cepat apakah user sedang berada di dalam room sebelum mengirim `typing:start`, `chat:message`, atau memilih target error (`composerError` vs `joinError`).
  - `isTypingRef` & `typingTimerRef`: mencegah emit `typing:start` berulang dan menjamin timer debounce `1.500 ms` selalu dibersihkan saat berhenti mengetik, kirim pesan, putus koneksi, atau unmount.
  - `isMountedRef`: mencegah `setState` setelah unmount.
- **Perlindungan React Strict Mode (dev)**:
  - Pada cleanup `useEffect`, semua listener di-`off(...)` rapi, namun `socket.disconnect()` hanya dipanggil jika `socket.connected` sudah `true` — sehingga handshake awal yang masih berjalan saat siklus mount/unmount ganda Strict Mode tidak terputus prematur.
- **Deduplikasi Feed**:
  - Handler `chat:message` dan `chat:system` mengecek keberadaan `id` sebelum menambahkan ke array `feed` (menghindari pesan ganda saat re-subscribe/reconnect).
- **Aksi `sendMessage` & `joinRoom`**:
  - Melakukan validasi lokal terlebih dahulu (server tetap memvalidasi ulang).
  - Memakai `socket.timeout(ACK_TIMEOUT_MS).emit(...)` agar UI tidak terjebak di state loading (`isJoining` / `isSending`).
- **Filter indikator mengetik**:
  - `typingUsers` dihitung dengan `useMemo` yang menyaring `user.id !== currentUser?.id`.

### D. Komponen UI (`src/components/*`)

| Komponen | Props Utama | Perilaku Penting |
|---|---|---|
| `ChatApp.tsx` | *(tanpa props)* | Jika `currentUser === null`, me-render `<JoinModal />`; jika sudah masuk, me-render layout `h-dvh flex-col` berisi header, sidebar/drawer, list pesan, indikator mengetik, dan composer. Juga mendengarkan `Escape` saat drawer terbuka. |
| `JoinModal.tsx` | `defaultUsername`, `error`, `isJoining`, `connectionStatus`, `onJoin` | Memakai `hasEditedRef` agar nilai awal dari `localStorage` tidak menimpa ketikan user. Menampilkan badge status koneksi dan `role="alert"` untuk error. |
| `ChatHeader.tsx` | `onlineCount`, `connectionStatus`, `currentUsername`, `onToggleUsers`, `onLeave` | Tombol hamburger hanya tampil di mobile (`md:hidden`). Label status koneksi disembunyikan secara visual di layar sempit tapi tetap terbaca screen reader (`sr-only`). |
| `OnlineSidebar.tsx` | `users`, `currentUserId`, `isOpen`, `onClose` | Helper `getInitials(username)` (1–2 huruf kapital). Merender konten `userList` yang sama untuk `<aside>` desktop (`hidden md:block`) dan modal drawer mobile (`fixed inset-0 z-40 md:hidden`), lengkap dengan penutup via backdrop dan tombol `Escape`. |
| `MessageList.tsx` | `feed`, `currentUserId` | Format jam lokal 24-jam via `Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })`. Smart auto-scroll menggunakan `NEAR_BOTTOM_THRESHOLD_PX = 120`: scroll otomatis saat load awal (`auto`), pesan milik sendiri (`smooth`), atau posisi user masih dekat bawah. |
| `TypingIndicator.tsx` | `typingUsers` | Tinggi tetap (`h-6`) agar layout pesan tidak melompat saat indikator muncul/hilang. Menggunakan `aria-live="polite"`. |
| `MessageComposer.tsx` | `disabled`, `isSending`, `error`, `onSend`, `onTyping`, `onStopTyping` | Auto-resize textarea dibatasi `MAX_TEXTAREA_HEIGHT_PX = 140`. Penghitung karakter muncul mulai `COUNTER_THRESHOLD = 800` (amber di `>= 950`, merah di `>= 1000`). Menangani `Enter` kirim vs `Shift+Enter` baris baru, serta mengabaikan `Enter` selama komposisi IME (`!event.nativeEvent.isComposing`). |

---

## 6. Bedah Pengujian Otomatis (`test/socket-server.test.mjs`)

Suite test berjalan native di Node.js (`npm test` → `node --test`) tanpa framework eksternal (Jest/Vitest).

- **Isolasi per test (`beforeEach`)**: memanggil `createStandaloneChatServer()` pada `httpServer.listen(0, '127.0.0.1')` sehingga setiap test memakai port acak dan state memori bersih.
- **Helper**:
  - `connectClient()`: membuka `socket.io-client` dengan `transports: ['websocket']`, `forceNew: true`, `reconnection: false`, dan mencatatnya ke array `clients`.
  - `waitForEvent(socket, event, predicate, timeoutMs)`: menunggu event yang memenuhi `predicate` dengan timeout `3.000 ms` agar tahan *race condition* dan tidak pernah hang.
  - `emitWithAck(socket, event, payload, timeoutMs)`: membungkus callback ack Socket.IO menjadi Promise.
- **Cleanup (`afterEach`)**: melepas semua listener & memutus setiap client, menutup `server.io.close()`, dan menutup `server.httpServer` bila masih `listening`.

**11 skenario uji yang dicakup:**
1. `GET /api/health` → `200` JSON `{ status: 'ok', online: 0 }`.
2. Sanitasi `sanitizeUsername` & `sanitizeMessageText` (karakter kontrol, spasi ganda, `\r\n`/`\r` → `\n`, `\t` dibuang, input non-string ditolak).
3. Validasi `user:join` via ack (kosong, spasi, `'a'`, `> 24` karakter).
4. Validasi `user:join` tanpa callback ack tetap mengirim event `chat:error`.
5. Dua client join, `users:update` & `/api/health` akurat (`online: 2`), pesan diterima real-time oleh pengirim & penerima dengan metadata server (`id`, `socketId`, `username`, `color`, `timestamp`).
6. Client C yang bergabung belakangan menerima riwayat pesan via `chat:history`.
7. Indikator mengetik (`typing:start` → `typing:update` berisi user → `typing:stop` → `[]`).
8. Mengirim `chat:message` otomatis menghapus pengirim dari `typingUsers`.
9. Validasi `chat:message` (belum join, kosong/whitespace, `> 1000` karakter).
10. `disconnect` menyiarkan `users:update` & `chat:system`; `user:leave` menurunkan online ke `0` dan koneksi yang sama dapat join ulang dengan nama baru.
11. Batas riwayat `MAX_HISTORY = 100`: mengirim 105 pesan menyisakan tepat pesan `#6` s.d. `#105`.

---

## 7. Keamanan & Invarian Kode

1. **Anti-XSS**: Seluruh teks (`msg.text`, `user.username`, `item.data.text`) dirender sebagai ekspresi JSX biasa oleh React — tidak ada `dangerouslySetInnerHTML`.
2. **Server sebagai Source of Truth**: `id` (`crypto.randomUUID()`), `socketId`, `username`, `color`, dan `timestamp` pesan selalu ditentukan server dari `users` Map, bukan dipercaya dari payload client.
3. **Identitas Unik per Socket**: Key Map menggunakan `socket.id`, sehingga dua pengguna boleh memakai nama tampilan yang sama tanpa saling menimpa.
4. **Batas Memori**: Array `messages` selalu dipangkas di `MAX_HISTORY = 100` agar penggunaan RAM stabil.
5. **Tidak Perlu CORS Terpisah**: Frontend dan Socket.IO berada pada origin dan port yang sama.

---

## 8. Resep Modifikasi & Pengembangan Lanjutan

### A. Mengubah Batas Panjang Nama, Panjang Pesan, atau Jumlah Riwayat
- **Panjang nama / pesan**: ubah di **kedua** tempat berikut agar validasi client & server tetap sinkron:
  1. [server/socket.mjs](./server/socket.mjs) (`MIN_USERNAME_LEN`, `MAX_USERNAME_LEN`, `MAX_MESSAGE_LEN`).
  2. [src/types/chat.ts](./src/types/chat.ts) (`MIN_USERNAME_LEN`, `MAX_USERNAME_LEN`, `MAX_MESSAGE_LEN`).
  3. Sesuaikan juga skenario test di [test/socket-server.test.mjs](./test/socket-server.test.mjs) (mis. panjang uji batas atas).
- **Batas riwayat (`MAX_HISTORY`)**: cukup ubah di [server/socket.mjs](./server/socket.mjs) (test ke-11 sudah mengimpor konstanta `MAX_HISTORY`, namun pesan uji `105` & `'Pesan #6'` perlu disesuaikan jika angkanya melebihi 105 atau berubah).

### B. Menambah Event Socket.IO Baru (mis. Reaksi Emoji)
1. **Tipe**: tambahkan tipe payload/event di [src/types/chat.ts](./src/types/chat.ts).
2. **Backend**: tambahkan listener `socket.on('message:react', ...)` di `attachSocketServer` pada [server/socket.mjs](./server/socket.mjs) lengkap dengan validasi `users.has(socket.id)` dan `respondError`.
3. **Frontend Hook**: daftarkan listener server di `useEffect` (dan `socket.off` di cleanup!) serta ekspor aksi baru dari [src/hooks/useChatSocket.ts](./src/hooks/useChatSocket.ts).
4. **UI**: teruskan callback & state dari [src/components/ChatApp.tsx](./src/components/ChatApp.tsx) ke komponen terkait (mis. `MessageList.tsx`).
5. **Test**: tambahkan skenario uji di [test/socket-server.test.mjs](./test/socket-server.test.mjs), lalu jalankan `npm run typecheck; npm test; npm run build`.

### C. Arah Upgrade Besar
- **Multi-Room**: ganti struktur state tunggal (`messages`, `users`, `typingUsers`) di `server/socket.mjs` menjadi `Map<roomId, RoomState>` dan manfaatkan `socket.join(roomId)` / `io.to(roomId).emit(...)`.
- **Database Permanen (SQLite / PostgreSQL)**: ganti operasi `messages.push(...)` dan pembacaan `messages.slice()` dengan query repository async (mis. `better-sqlite3` atau `pg`) agar riwayat tidak hilang saat restart.
- **Rate Limiting**: tambahkan timestamp pesan terakhir per `socket.id` di `server/socket.mjs` untuk membatasi pengiriman terlalu cepat (anti-spam).
