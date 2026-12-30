# Master Plan — Web Chat Real-Time (Next.js + Custom Server + Socket.IO)

## 1. Tujuan Proyek

Membangun aplikasi web chat real-time yang sederhana, ringan, aman, dan responsif di `D:\LATIHAN\vibe_coding` menggunakan **Next.js (App Router) + TypeScript + Tailwind CSS + Socket.IO** dengan **Custom Server (`server.mjs`)**.

Seluruh aplikasi berjalan sebagai **1 project, 1 proses, dan 1 port (`3000`)** — tidak perlu menjalankan dua terminal terpisah maupun konfigurasi CORS. Pengguna cukup memasukkan nama tampilan untuk langsung bergabung ke **1 room publik** dan bertukar pesan secara instan tanpa login maupun database.

### Ruang Lingkup Fitur (MVP)
- **1 Room Publik** dengan input nama tampilan (tanpa login/password).
- **Nama terakhir diingat** di `localStorage` sebagai nilai awal input (tetap menampilkan modal gabung saat halaman pertama dibuka agar user bisa mengganti nama).
- **Pesan real-time** dua arah melalui Socket.IO lengkap dengan nama pengirim, warna identitas, avatar inisial, dan timestamp lokal (`HH:mm`).
- **Riwayat pesan sementara (in-memory)** maksimal **100 pesan terakhir** yang dikirim ke pengguna baru saat bergabung selama server menyala.
- **Notifikasi sistem** saat pengguna bergabung atau keluar.
- **Daftar pengguna online** real-time di sidebar (desktop) dan drawer geser (mobile `<= 768px`).
- **Indikator mengetik** (*"Budi sedang mengetik..."*) dengan debounce `1.500 ms`.
- **Status koneksi** (`Terhubung`, `Menghubungkan ulang...`, `Terputus`) serta *auto-rejoin* saat reconnect.
- **Ganti nama / Keluar** tanpa memutus koneksi WebSocket.
- **UI responsif & aman** dari XSS (rendering teks JSX murni, tanpa `dangerouslySetInnerHTML`) serta bebas *hydration mismatch* SSR.

### Di Luar Ruang Lingkup (Non-Goals)
- Tidak ada login, register, password, atau autentikasi database.
- Tidak ada multi-room atau private message.
- Tidak ada penyimpanan permanen (SQLite, PostgreSQL, MongoDB, atau file JSON) — riwayat otomatis kosong saat server restart.
- Tidak ada upload file/gambar.

---

## 2. Environment & Stack Teknologi

- **Runtime**: Node.js (`v24.22.3` terpasang) & npm (`11.19.1`).
- **Framework UI**: Next.js (App Router), React, TypeScript.
- **Styling**: Tailwind CSS (`@tailwindcss/postcss` / v4 atau konfigurasi resmi yang terpasang saat `npm install`).
- **Real-Time**: `socket.io` (server) & `socket.io-client` (browser + automated test).
- **Custom Server**: Node.js `node:http` + `next()` + `socket.io` dalam format ES Module (`.mjs`) agar berjalan native di Node.js v24 tanpa transpiler runtime tambahan.
- **Testing**: `node:test` + `node:assert/strict` (bawaan Node.js v24) + `socket.io-client`.
- **Port Default**: `3000` (dapat diubah via environment variable `PORT`).
- **Host Default**: `0.0.0.0` (agar bisa diakses dari `http://localhost:3000` maupun perangkat lain di Wi-Fi/LAN lokal).

> [!IMPORTANT]
> **Catatan Deployment**: Arsitektur Custom Server (`server.mjs`) ideal untuk localhost, Docker, VPS, Railway, Render, dan Fly.io. Arsitektur ini **tidak** ditujukan untuk Vercel serverless biasa karena Vercel tidak menjalankan proses WebSocket persisten.

---

## 3. Struktur Direktori Target

```text
D:\LATIHAN\vibe_coding\
├── docs\
│   ├── README.md
│   ├── PLAN.md
│   └── tasks\
│       ├── task-01-setup-nextjs.md
│       ├── task-02-shared-and-server.md
│       ├── task-03-socket-hook-and-ui.md
│       ├── task-04-chat-integration.md
│       └── task-05-tests-build-and-docs.md
├── server\
│   └── socket.mjs                  # Logika Socket.IO, validasi, sanitasi, buffer in-memory
├── src\
│   ├── app\
│   │   ├── layout.tsx              # Root layout (lang="id", font, metadata)
│   │   ├── globals.css             # Import Tailwind CSS & styling global minimal
│   │   └── page.tsx                # Server Component tipis yang me-render <ChatApp />
│   ├── components\
│   │   ├── ChatApp.tsx             # Client wrapper utama (menggabungkan hook & semua komponen)
│   │   ├── JoinModal.tsx           # Overlay/form input nama tampilan
│   │   ├── ChatHeader.tsx          # Header room, jumlah online, status koneksi, tombol keluar
│   │   ├── OnlineSidebar.tsx       # Daftar pengguna online (desktop sidebar + mobile drawer)
│   │   ├── MessageList.tsx         # Daftar gelembung pesan, pesan sistem, empty state, auto-scroll
│   │   ├── TypingIndicator.tsx     # Indikator "X sedang mengetik..."
│   │   └── MessageComposer.tsx     # Textarea kirim pesan, auto-resize, penghitung karakter
│   ├── hooks\
│   │   └── useChatSocket.ts        # Custom hook: koneksi, state, listener, actions, reconnect
│   ├── lib\
│   │   └── socket.ts               # Singleton socket.io-client (autoConnect: false)
│   └── types\
│       └── chat.ts                 # Kontrak tipe TypeScript bersama
├── test\
│   └── socket-server.test.mjs      # 11 skenario uji otomatis backend Socket.IO & /api/health
├── .gitignore
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── package.json
├── server.mjs                      # Entry point tunggal: Next.js + HTTP + Socket.IO + /api/health
└── README.md                       # Dokumentasi cara pakai di root proyek
```

> [!NOTE]
> **Mengapa `GET /api/health` di-handle langsung di `server.mjs` (bukan `src/app/api/health/route.ts`)?**
> Karena pada Custom Server, instance `users` Map hidup di memori `server.mjs` / `server/socket.mjs`. Menangani `GET /api/health` langsung di `server.mjs` sebelum meneruskan request ke Next.js handler menjamin endpoint selalu mengembalikan jumlah `online` yang 100% akurat baik di mode `dev`, `production`, maupun automated test — tanpa perlu *global singleton hack*.

---

## 4. Arsitektur & Diagram Alur

```mermaid
flowchart LR
    Browser["Browser (React Client)"]
    HTTP["Node http.Server (:3000)"]
    Health["GET /api/health"]
    Next["Next.js App Router (UI/SSR)"]
    SIO["Socket.IO Server (/socket.io)"]
    Mem["In-Memory State (users, messages[100], typingUsers)"]

    Browser -->|"HTTP GET / , /_next/*"| HTTP
    Browser -->|"HTTP GET /api/health"| HTTP
    Browser <-->|"WebSocket /socket.io"| HTTP

    HTTP -->|"pathname === /api/health"| Health
    HTTP -->|"other routes"| Next
    HTTP -->|"path: /socket.io"| SIO

    Health --> Mem
    SIO <--> Mem
```

```mermaid
sequenceDiagram
    participant C1 as Client A (Browser)
    participant S as server.mjs + socket.mjs
    participant C2 as Client B (Browser)

    C1->>S: HTTP GET /
    S-->>C1: HTML + JS Bundle (Next.js)
    C1->>S: WebSocket connect (/socket.io)
    C1->>S: emit("user:join", { username }, ack)
    S-->>C1: ack({ ok: true, user }) + emit("user:joined", user)
    S-->>C1: emit("chat:history", messages[])
    S-->>C1: emit("users:update", onlineUsers[])
    S-->>C2: emit("users:update", onlineUsers[])
    S-->>C1: emit("chat:system", systemMsg)
    S-->>C2: emit("chat:system", systemMsg)

    C1->>S: emit("typing:start")
    S-->>C2: emit("typing:update", typingUsers[])
    C1->>S: emit("chat:message", { text }, ack)
    S-->>C1: ack({ ok: true, message }) + emit("chat:message", message)
    S-->>C2: emit("chat:message", message)

    C1--xS: disconnect
    S-->>C2: emit("users:update", onlineUsers[])
    S-->>C2: emit("typing:update", typingUsers[])
    S-->>C2: emit("chat:system", systemMsg)
```

---

## 5. Kontrak Event Socket.IO & Tipe Data (Wajib Konsisten)

### A. Tipe Data Bersama (`src/types/chat.ts`)

```ts
export interface ChatUser {
  id: string;
  username: string;
  color: string;
  joinedAt: string; // ISO string
}

export interface ChatMessage {
  id: string;
  socketId: string;
  username: string;
  color: string;
  text: string;
  timestamp: string; // ISO string dari server
}

export interface SystemMessage {
  id: string;
  text: string;
  timestamp: string;
}

export type ChatFeedItem =
  | { kind: 'message'; data: ChatMessage }
  | { kind: 'system'; data: SystemMessage };

export interface TypingUser {
  id: string;
  username: string;
}

export type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

export type JoinAckResponse =
  | { ok: true; user: ChatUser }
  | { ok: false; error: string };

export type MessageAckResponse =
  | { ok: true; message: ChatMessage }
  | { ok: false; error: string };
```

### B. Event Client -> Server

| Event | Payload | Keterangan & Validasi |
|---|---|---|
| `user:join` | `{ username: string }` + optional `ack(res)` | Wajib trim & hapus karakter kontrol. Panjang 2–24 karakter. Jika tidak valid, kirim `chat:error` (jika tanpa ack) & `ack({ ok: false, error })`. Jika valid, simpan ke `users` Map, kirim `user:joined`, `chat:history`, broadcast `users:update` & `chat:system`, serta `ack({ ok: true, user })`. |
| `chat:message` | `{ text: string }` + optional `ack(res)` | Hanya diterima jika socket sudah join. Normalisasi `\r\n`/`\r` -> `\n`, hapus karakter kontrol selain `\n`, trim. Panjang 1–1.000 karakter. Jika tidak valid, kirim `ack({ ok: false, error })`. |
| `typing:start` | *(tanpa payload)* | Hanya diterima jika socket sudah join. Tambahkan `socket.id` ke `typingUsers` lalu broadcast `typing:update`. |
| `typing:stop` | *(tanpa payload)* | Hapus `socket.id` dari `typingUsers` lalu broadcast `typing:update`. |
| `user:leave` | *(tanpa payload)* | Hapus user dari `users` & `typingUsers` **tanpa memutus koneksi WebSocket**, lalu broadcast `users:update`, `typing:update`, dan `chat:system`. |

### C. Event Server -> Client

| Event | Payload | Keterangan |
|---|---|---|
| `user:joined` | `ChatUser` | Dikirim hanya ke socket yang baru bergabung sebagai konfirmasi identitas. |
| `chat:history` | `ChatMessage[]` | Dikirim hanya ke socket yang baru bergabung (maks. 100 pesan terakhir). |
| `chat:message` | `ChatMessage` | Broadcast ke semua client yang terhubung saat pesan baru masuk. |
| `chat:system` | `SystemMessage` | Broadcast notifikasi bergabung/keluar. |
| `users:update` | `ChatUser[]` | Broadcast daftar seluruh user yang sedang online (urut waktu join). |
| `typing:update` | `TypingUser[]` | Broadcast daftar user yang sedang mengetik (client memfilter `id !== currentUser?.id`). |
| `chat:error` | `{ message: string }` | Dikirim hanya ke socket terkait jika terjadi kesalahan validasi tanpa callback ack. |

### D. HTTP Endpoints

| Method | Path | Handler | Response |
|---|---|---|---|
| `GET` | `/api/health` | `server.mjs` (sebelum Next.js handler) | `200 OK` JSON `{ "status": "ok", "online": <number> }` |
| `GET` | `/socket.io/*` | Socket.IO Server | Handshake & transport WebSocket/polling |
| `*` | `/*` | Next.js Request Handler | Halaman React & aset `/_next/*` |

---

## 6. Aturan Keamanan, Kompatibilitas Next.js & Kualitas Kode

1. **Anti-XSS**: React sudah otomatis meng-escape output JSX (`{msg.text}`, `{user.username}`). Dilarang keras memakai `dangerouslySetInnerHTML`.
2. **Server sebagai Source of Truth**: `id` (`crypto.randomUUID()`), `socketId`, `username`, `color`, dan `timestamp` pesan selalu ditetapkan oleh server dari `users` Map.
3. **Sanitasi Input**:
   - `username`: hapus `[\u0000-\u001F\u007F]`, rapikan spasi ganda -> 1 spasi, `trim()`, batas 2–24 karakter.
   - `text`: normalisasi `\r\n` dan `\r` -> `\n`, hapus `[\u0000-\u0009\u000B-\u001F\u007F]`, `trim()`, batas 1–1.000 karakter.
4. **Batas Memori**: Array `messages` dibatasi `MAX_HISTORY = 100` (jika melebihi, buang elemen terlama via `shift()`).
5. **Kompatibilitas Next.js HMR**:
   - Di `server.mjs`, inisialisasi Socket.IO dengan `{ path: '/socket.io' }` dan **jangan** memblokir event `upgrade` lain agar HMR Next.js (`/_next/webpack-hmr` atau Turbopack WS) tetap berjalan normal.
6. **React Strict Mode & SSR Hydration**:
   - `src/lib/socket.ts` wajib menggunakan `autoConnect: false` dan singleton di browser (`typeof window !== 'undefined'`).
   - `useChatSocket.ts` mengelola `socket.connect()`, pendaftaran listener, dan cleanup `socket.off(...)` di dalam `useEffect` (dan `socket.disconnect()` hanya saat benar-benar unmount / jangan sampai memicu error di dev).
   - Jangan pernah membaca `localStorage` saat render awal — selalu baca di dalam `useEffect` agar tidak terjadi *hydration mismatch*.
7. **Nama Duplikat Diizinkan**: Identitas internal dibedakan oleh `socket.id`, jadi dua pengguna boleh memakai nama tampilan yang sama tanpa saling menimpa.
8. **Skrip `package.json`**:
   - `"dev": "node server.mjs"` (menjalankan mode `dev = true` ketika `NODE_ENV !== 'production'`).
   - `"build": "next build"`
   - `"start": "cross-env"` tidak perlu — di `server.mjs` cukup dukung `NODE_ENV=production` atau flag CLI `--prod` (`"start": "node server.mjs --prod"`) agar berjalan mulus di **Windows PowerShell**, CMD, macOS, maupun Linux!
   - `"test": "node --test"`
   - `"typecheck": "tsc --noEmit"`

---

## 7. Palet Warna Identitas User

```js
export const USER_COLORS = [
  '#2563eb', // biru
  '#059669', // hijau emerald
  '#d97706', // amber
  '#dc2626', // merah
  '#7c3aed', // ungu
  '#0891b2', // cyan
  '#db2777', // pink
  '#4f46e5', // indigo
];
```

---

## 8. Strategi Verifikasi Akhir

1. **Typecheck**: `npm run typecheck` (`tsc --noEmit`) — harus nol error.
2. **Automated Test**: `npm test` (`node --test` menjalankan `test/socket-server.test.mjs`) — 11 skenario lulus dan keluar bersih tanpa hang.
3. **Production Build**: `npm run build` — kompilasi Next.js App Router sukses tanpa error.
4. **Manual Verification**:
   - Jalankan `npm run dev`, buka `http://localhost:3000` di minimal 2 tab browser (normal + incognito).
   - Uji join, kirim pesan real-time, `Enter` kirim & `Shift+Enter` baris baru, teks HTML (`<b>halo</b>` tampil sebagai teks biasa), indikator mengetik, daftar online real-time, riwayat di tab ke-3, ganti nama/keluar, disconnect, refresh (nama terisi otomatis dari `localStorage`), dan tampilan mobile (`<= 768px`).
   - Cek `http://localhost:3000/api/health` mengembalikan jumlah online yang sesuai.
