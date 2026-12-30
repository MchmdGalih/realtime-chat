# Task 04 — Integrasi Chat & Verifikasi Build

## Informasi Task
- **Urutan**: 4 dari 5
- **Prasyarat**: Task 01, Task 02, dan Task 03 selesai.
- **File yang dibuat / diubah**:
  - `src/components/ChatApp.tsx` *(baru)*
  - `src/app/page.tsx` *(diubah dari placeholder menjadi render `<ChatApp />`)*
  - `src/app/globals.css` *(penyesuaian kecil jika perlu, mis. tinggi `100dvh` & scrollbar halus)*
- **Acuan**: [PLAN.md](../PLAN.md) bagian 1, 3, 6, dan 8.

## Tujuan
Menyatukan `useChatSocket` dan 6 komponen UI menjadi aplikasi chat penuh di dalam client wrapper `ChatApp.tsx`, menjaga `src/app/page.tsx` tetap sebagai Server Component yang bersih, serta memastikan kompilasi produksi Next.js dan server lokal berjalan mulus bersama.

## Detail Pekerjaan

### 1. `src/components/ChatApp.tsx` (`'use client'`)
- Panggil `useChatSocket()` untuk mendapatkan state & actions.
- Kelola state UI lokal `isSidebarOpen` (default `false`) untuk drawer pengguna online di layar mobile.
- Tambahkan listener `keydown` (`Escape`) untuk menutup drawer mobile saat terbuka.
- **Conditional rendering yang bersih**:
  - Saat `currentUser === null`: tampilkan `<JoinModal ... />`.
  - Saat `currentUser !== null`: tampilkan layout viewport penuh (`h-dvh flex flex-col overflow-hidden bg-slate-50`):
    - `<ChatHeader ... />`
    - Container flex utama (`flex-1 min-h-0 flex relative overflow-hidden`):
      - `<OnlineSidebar ... />`
      - Kolom chat (`flex-1 min-w-0 flex flex-col`):
        - `<MessageList ... />`
        - `<TypingIndicator ... />`
        - `<MessageComposer ... />`
- Ketika `leaveRoom()` dipanggil, pastikan `setIsSidebarOpen(false)` ikut dipanggil.
- Nonaktifkan input composer ketika `connectionStatus === 'disconnected'` agar user langsung tahu jika jaringan putus (atau biarkan tetap rapi dengan indikator status jelas).

### 2. `src/app/page.tsx`
- Server Component tipis:
  ```tsx
  import { ChatApp } from '@/components/ChatApp';

  export default function HomePage() {
    return <ChatApp />;
  }
  ```

### 3. Pengecekan Integrasi & Perapihan
- Pastikan tidak ada double scrollbar di `body` saat chat terbuka.
- Pastikan tidak ada warning React/TypeScript terkait prop, key, atau hydration.
- Jalankan `npm run typecheck` dan `npm run build`.
- Jalankan smoke check singkat terhadap `server.mjs --prod` (start pada port acak via `$env:PORT`, cek `GET /` dan `GET /api/health`, lalu hentikan proses dengan rapi agar tidak meninggalkan background server menggantung).

## Kriteria Selesai (Definition of Done)
- [ ] `src/components/ChatApp.tsx` menyatukan seluruh fitur MVP dengan rapi.
- [ ] `src/app/page.tsx` me-render `<ChatApp />` (Server Component bersih).
- [ ] `npm run typecheck` lulus 0 error.
- [ ] `npm run build` lulus 0 error.
- [ ] Smoke check `server.mjs --prod` pada port sementara mengembalikan `200` untuk `GET /` dan `200 { status: 'ok', online: 0 }` untuk `GET /api/health`.
- [ ] Status Task 04 di `docs/README.md` diperbarui menjadi `[x] Selesai`.

## Cara Verifikasi
```powershell
npm run typecheck; npm run build
```
*(Lakukan juga smoke check cepat ke `server.mjs --prod` lalu pastikan prosesnya dimatikan kembali.)*

---

## Prompt Siap Pakai (Task 04)

Salin dan kirim prompt di bawah ini untuk menjalankan Task 04:

```text
Kerjakan Task 04 dari proyek Web Chat Real-Time (Next.js + Custom Server + Socket.IO) di D:\LATIHAN\vibe_coding.

Instruksi:
1. Baca terlebih dahulu docs/PLAN.md dan docs/tasks/task-04-chat-integration.md.
2. Kerjakan HANYA cakupan Task 04:
   - Buat src/components/ChatApp.tsx yang menggabungkan useChatSocket dan keenam komponen UI (termasuk mobile drawer + tombol Escape).
   - Perbarui src/app/page.tsx agar me-render <ChatApp />.
   - Rapikan src/app/globals.css seperlunya (mis. mencegah double scrollbar).
3. Jalankan `npm run typecheck`, `npm run build`, dan smoke check cepat pada server.mjs --prod (cek GET / dan GET /api/health lalu hentikan prosesnya dengan rapi).
4. Perbarui status Task 04 di docs/README.md menjadi [x] Selesai.
5. Jangan membuat test/socket-server.test.mjs atau mengubah README.md root dulu.
6. Setelah selesai, berikan kepada saya:
   - Ringkasan jelas pekerjaan yang dilakukan (integrasi UI, hasil typecheck/build, hasil smoke check).
   - Prompt siap pakai untuk menjalankan Task 05 berdasarkan docs/tasks/task-05-tests-build-and-docs.md.
```
