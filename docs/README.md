# Dokumentasi Proyek — Web Chat Real-Time (Next.js + Socket.IO)

Folder `docs/` ini berisi rencana teknis lengkap beserta pecahan 5 task berbasis **Next.js (App Router) + TypeScript + Tailwind CSS + Custom Server (`server.mjs`) + Socket.IO**. Semua berjalan dalam **1 project, 1 proses, dan 1 port (`3000`)**.

## Struktur Dokumentasi

- [PLAN.md](./PLAN.md) — Arsitektur menyeluruh, alasan desain Custom Server, diagram alur Mermaid, kontrak event Socket.IO, tipe data TypeScript, aturan validasi & keamanan (XSS, SSR hydration, React Strict Mode).
- [tasks/task-01-setup-nextjs.md](./tasks/task-01-setup-nextjs.md) — Setup proyek Next.js + TypeScript + Tailwind CSS + Socket.IO + konfigurasi dasar App Router.
- [tasks/task-02-shared-and-server.md](./tasks/task-02-shared-and-server.md) — Tipe TypeScript bersama (`src/types/chat.ts`), modul Socket.IO (`server/socket.mjs`), dan entry point Custom Server (`server.mjs` + `GET /api/health`).
- [tasks/task-03-socket-hook-and-ui.md](./tasks/task-03-socket-hook-and-ui.md) — Socket client helper, custom hook `useChatSocket`, dan 6 komponen UI Tailwind responsif.
- [tasks/task-04-chat-integration.md](./tasks/task-04-chat-integration.md) — Client wrapper `ChatApp.tsx`, integrasi penuh di `src/app/page.tsx`, drawer mobile, dan pengecekan `next build`.
- [tasks/task-05-tests-build-and-docs.md](./tasks/task-05-tests-build-and-docs.md) — Automated test backend (`test/socket-server.test.mjs`), `README.md` root, dan verifikasi akhir (`npm test` + `npm run build`).
- [tasks/task-06-vercel-pusher-deploy.md](./tasks/task-06-vercel-pusher-deploy.md) — Migrasi layer real-time ke **Pusher Channels** + Next.js API Routes (`/api/pusher/auth`, `/api/chat`, `/api/health`) agar siap deploy 100% di **Vercel**.

## Tracker Progres

| No | Task | File Utama | Status |
|---|---|---|---|
| 1 | [Setup Next.js & Dependensi](./tasks/task-01-setup-nextjs.md) | `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `.gitignore` | `[x]` Selesai |
| 2 | [Tipe Bersama & Custom Server Socket.IO](./tasks/task-02-shared-and-server.md) | `src/types/chat.ts`, `server/socket.mjs`, `server.mjs` | `[x]` Selesai |
| 3 | [Socket Hook & Komponen UI](./tasks/task-03-socket-hook-and-ui.md) | `src/lib/socket.ts`, `src/hooks/useChatSocket.ts`, `src/components/*.tsx` | `[x]` Selesai |
| 4 | [Integrasi Chat & Verifikasi Build](./tasks/task-04-chat-integration.md) | `src/components/ChatApp.tsx`, `src/app/page.tsx` | `[x]` Selesai |
| 5 | [Automated Test, Build & README](./tasks/task-05-tests-build-and-docs.md) | `test/socket-server.test.mjs`, `README.md` | `[x]` Selesai |
| 6 | [Migrasi Pusher untuk Deploy Vercel](./tasks/task-06-vercel-pusher-deploy.md) | `src/lib/pusher-server.ts`, `src/app/api/*`, `src/lib/socket.ts`, `src/hooks/useChatSocket.ts`, `.env.example` | `[x]` Selesai |

## Cara Menjalankan Workflow Per-Task

1. Buka file task yang ingin dijalankan (mulai dari [Task 01](./tasks/task-01-setup-nextjs.md)).
2. Salin isi bagian **Prompt Siap Pakai** di file tersebut lalu kirimkan ke asisten/agen.
3. Setelah task selesai, agen akan:
   - Memverifikasi hasil perubahan pada cakupan task tersebut.
   - Memperbarui status di tabel **Tracker Progres** pada file ini (`[ ]` menjadi `[x]`).
   - Memberikan **ringkasan hasil** (file dibuat/diubah, keputusan teknis, hasil verifikasi).
   - Memberikan **prompt siap pakai untuk task berikutnya**.
4. Tinjau ringkasan tersebut, lalu lanjutkan dengan mengirim prompt untuk task berikutnya hingga Task 05 selesai.

## Konvensi Wajib untuk Agen

- Selalu baca [PLAN.md](./PLAN.md) sebelum mengerjakan task agar kontrak event, tipe data, dan struktur folder tetap konsisten.
- Jangan mengerjakan cakupan task berikutnya di luar task yang sedang diminta.
- Setiap kali menyelesaikan satu task, **wajib** memberikan:
  1. **Ringkasan pekerjaan** (apa yang dibuat/diubah, cara uji, hasil uji).
  2. **Status terbaru** (tandai task selesai di `docs/README.md`).
  3. **Prompt untuk task berikutnya** (atau ringkasan akhir lengkap setelah Task 05).
