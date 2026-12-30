# Task 01 — Setup Next.js, TypeScript, Tailwind CSS & Dependensi

## Informasi Task
- **Urutan**: 1 dari 5
- **Prasyarat**: Tidak ada (folder proyek `D:\LATIHAN\vibe_coding` saat ini hanya berisi `docs/`).
- **File yang dibuat**:
  - `package.json` (plus `package-lock.json` dan `node_modules/`)
  - `next.config.ts`
  - `tsconfig.json`
  - `postcss.config.mjs`
  - `src/app/layout.tsx`
  - `src/app/globals.css`
  - `src/app/page.tsx` (placeholder sementara)
  - `.gitignore`
- **Acuan**: [PLAN.md](../PLAN.md) bagian 2, 3, dan 6.

## Tujuan
Menyiapkan fondasi proyek **Next.js (App Router) + TypeScript + Tailwind CSS + Socket.IO** lengkap dengan konfigurasi TypeScript path alias `@/*`, script cross-platform yang ramah Windows PowerShell, dan kerangka halaman dasar agar siap disambungkan ke Custom Server pada Task 02.

## Detail Pekerjaan

1. **Buat `package.json`**:
   - `name`: `"simple-realtime-webchat"`
   - `version`: `"1.0.0"`
   - `private`: `true`
   - `scripts`:
     - `"dev": "node server.mjs"`
     - `"build": "next build"`
     - `"start": "node server.mjs --prod"` *(ramah Windows PowerShell tanpa butuh `cross-env`)*
     - `"test": "node --test"`
     - `"typecheck": "tsc --noEmit"`
   - `engines`: `{ "node": ">=20" }`

2. **Install dependensi** (gunakan versi stabil terbaru dari npm):
   ```powershell
   npm install next react react-dom socket.io socket.io-client
   npm install --save-dev typescript @types/node @types/react @types/react-dom tailwindcss @tailwindcss/postcss
   ```
   *(Catatan: `socket.io-client` dipakai oleh frontend **dan** oleh `test/socket-server.test.mjs`, jadi diletakkan di `dependencies`.)*

3. **Buat file konfigurasi**:
   - `next.config.ts`: konfigurasi minimal (`reactStrictMode: true`).
   - `tsconfig.json`: config standar Next.js App Router dengan `"strict": true` dan path alias `"@/*": ["./src/*"]`.
   - `postcss.config.mjs`: daftarkan plugin `@tailwindcss/postcss` (sesuai Tailwind CSS v4). *(Jika versi Tailwind yang terpasang berbeda, sesuaikan konfigurasi dengan versi tersebut dan laporkan di ringkasan.)*
   - `.gitignore`: abaikan `node_modules/`, `.next/`, `out/`, `.env*.local`, `next-env.d.ts`, `*.log`.

4. **Buat kerangka awal `src/app/`**:
   - `src/app/globals.css`: `@import "tailwindcss";` plus styling dasar `html, body` (background terang lembut `#f8fafc`, warna teks `#0f172a`, tinggi penuh).
   - `src/app/layout.tsx`: Root layout `<html lang="id">`, metadata judul `"WebChat Publik — Real-Time"`, deskripsi singkat, import `./globals.css`.
   - `src/app/page.tsx`: halaman placeholder sederhana (mis. menampilkan judul *"WebChat Publik — Siap diintegrasikan"*), karena implementasi penuh ada di Task 04.

5. **Jangan** membuat `server.mjs`, `server/socket.mjs`, `src/types/`, `src/components/`, `src/hooks/`, `src/lib/`, atau `test/` di task ini.

## Kriteria Selesai (Definition of Done)
- [ ] Semua file konfigurasi dan kerangka `src/app/` tersedia.
- [ ] Seluruh dependensi (`next`, `react`, `react-dom`, `socket.io`, `socket.io-client`) dan devDependencies (`typescript`, `@types/*`, `tailwindcss`, `@tailwindcss/postcss`) terpasang tanpa error.
- [ ] Script `dev`, `build`, `start`, `test`, dan `typecheck` terdaftar di `package.json`.
- [ ] `npm run typecheck` lulus dengan 0 error.
- [ ] `npm run build` lulus dengan 0 error (memastikan konfigurasi Next.js + Tailwind + TypeScript valid sejak awal).
- [ ] Status Task 01 di `docs/README.md` diperbarui menjadi `[x] Selesai`.

## Cara Verifikasi
```powershell
npm run typecheck; npm run build
```

---

## Prompt Siap Pakai (Task 01)

Salin dan kirim prompt di bawah ini untuk menjalankan Task 01:

```text
Kerjakan Task 01 dari proyek Web Chat Real-Time (Next.js + Custom Server + Socket.IO) di D:\LATIHAN\vibe_coding.

Instruksi:
1. Baca terlebih dahulu docs/PLAN.md dan docs/tasks/task-01-setup-nextjs.md.
2. Kerjakan HANYA cakupan Task 01:
   - Buat package.json dengan scripts dev, build, start (node server.mjs --prod), test, dan typecheck.
   - Install dependencies: next, react, react-dom, socket.io, socket.io-client.
   - Install devDependencies: typescript, @types/node, @types/react, @types/react-dom, tailwindcss, @tailwindcss/postcss.
   - Buat next.config.ts, tsconfig.json (strict + alias @/* -> ./src/*), postcss.config.mjs, dan .gitignore.
   - Buat kerangka awal src/app/globals.css, src/app/layout.tsx (lang="id"), dan src/app/page.tsx (placeholder).
3. Verifikasi dengan menjalankan `npm run typecheck` dan `npm run build`.
4. Perbarui status Task 01 di docs/README.md menjadi [x] Selesai.
5. Jangan membuat server.mjs, server/socket.mjs, src/types/, src/components/, src/hooks/, atau test/ dulu.
6. Setelah selesai, berikan kepada saya:
   - Ringkasan jelas pekerjaan yang dilakukan (file dibuat/diubah, versi next/react/tailwindcss/socket.io yang terpasang, hasil typecheck & build).
   - Prompt siap pakai untuk menjalankan Task 02 berdasarkan docs/tasks/task-02-shared-and-server.md.
```
