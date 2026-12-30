# Task 06 — Migrasi Real-Time ke Pusher Channels untuk Deploy Vercel

## Tujuan

Menyesuaikan layer komunikasi real-time agar aplikasi dapat di-deploy **100% di Vercel** (tanpa custom server `server.mjs` dan tanpa kartu kredit) menggunakan **Pusher Channels** (*presence channel* + Next.js App Router API Routes), tanpa mengubah komponen UI yang sudah ada.

---

## Ringkasan Perubahan

1. **Dependensi (`package.json`)**
   - Menambahkan `pusher` (server) dan `pusher-js` (client).
2. **Backend API Routes (Vercel Serverless)**
   - `src/lib/pusher-server.ts` — Singleton Pusher server, konstanta `CHANNEL_NAME = 'presence-webchat'`, validasi/sanitasi `sanitizeUsername` & `sanitizeMessageText`, serta `pickColorForUser`.
   - `src/app/api/pusher/auth/route.ts` — `POST /api/pusher/auth` untuk autentikasi *presence channel* Pusher.
   - `src/app/api/chat/route.ts` — `POST /api/chat` untuk menerima pesan (`chat:message`) dan indikator mengetik (`typing:start`, `typing:stop`) lalu mem-broadcast via Pusher.
   - `src/app/api/health/route.ts` — `GET /api/health` mengembalikan `{ status: 'ok', mode: 'vercel-pusher' }`.
3. **Client Real-Time**
   - `src/lib/socket.ts` — Mengganti singleton `socket.io-client` menjadi `createPusherClient({ username, userId })` dengan `channelAuthorization.endpoint = '/api/pusher/auth'`.
   - `src/hooks/useChatSocket.ts` — Menggunakan `pusher-js` (`presence-webchat`) dan `fetch('/api/chat')` dengan kontrak `UseChatSocketReturn` yang sama persis.
4. **Environment Variables (`.env.example`)**
   - `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`
   - `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER`

---

## Verifikasi

- `npm run typecheck` — lolos tanpa error.
- `npm test` — 11/11 unit & integration test backend Socket.IO tetap lolos.
- `npm run build` — `next build` sukses membangun `/`, `/api/chat`, `/api/health`, dan `/api/pusher/auth`.
