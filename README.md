# WebChat Publik — Chat Real-Time (Next.js + Socket.IO)

Aplikasi web chat real-time yang sederhana, ringan, aman, dan responsif dengan **1 room publik**. Cukup masukkan nama tampilan dan Anda bisa langsung mengobrol secara instan — **tanpa login, tanpa database, dan tanpa setup dua server**.

> **1 Project · 1 Proses · 1 Port (`3000`)** — Next.js App Router, Custom HTTP Server (`server.mjs`), dan Socket.IO berjalan bersama dalam satu perintah.

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [Prasyarat](#prasyarat)
- [Mulai Cepat (Quick Start)](#mulai-cepat-quick-start)
- [Cara Menggunakan Aplikasi](#cara-menggunakan-aplikasi)
- [Menjalankan di Mode Produksi](#menjalankan-di-mode-produksi)
- [Konfigurasi Port & Host](#konfigurasi-port--host)
- [Akses dari HP / Perangkat Lain (Wi-Fi / LAN)](#akses-dari-hp--perangkat-lain-wi-fi--lan)
- [Pengujian & Pemeriksaan Kode](#pengujian--pemeriksaan-kode)
- [Endpoint Utama](#endpoint-utama)
- [Struktur Proyek](#struktur-proyek)
- [Pemecahan Masalah & FAQ](#pemecahan-masalah--faq)
- [Dokumentasi Terkait](#dokumentasi-terkait)

---

## Fitur Utama

| Fitur | Keterangan |
|---|---|
| **Masuk Instan (Tanpa Login)** | Cukup ketik nama tampilan (`2–24` karakter). Nama duplikat diperbolehkan. |
| **Nama Terakhir Diingat** | Browser menyimpan nama terakhir di `localStorage` sebagai nilai awal saat membuka kembali aplikasi. |
| **Pesan Real-Time Dua Arah** | Lengkap dengan nama pengirim, warna identitas otomatis, dan jam lokal (`HH:mm`). |
| **Riwayat Sementara (100 Pesan)** | Pengguna baru otomatis menerima hingga 100 pesan terakhir selama server masih berjalan. |
| **Daftar Pengguna Online** | Sidebar tetap di desktop dan drawer geser pada layar mobile (`<= 768px`). |
| **Indikator Sedang Mengetik** | Menampilkan siapa yang mengetik dengan jeda otomatis `1,5 detik` dan langsung hilang saat pesan dikirim. |
| **Notifikasi Sistem** | Pemberitahuan otomatis saat pengguna bergabung atau keluar dari room. |
| **Status Koneksi & Auto-Rejoin** | Menampilkan status `Terhubung`, `Menghubungkan...`, atau `Terputus`, serta otomatis bergabung ulang saat koneksi kembali. |
| **Ganti Nama / Keluar Cepat** | Tombol keluar mengembalikan ke layar gabung tanpa memutus koneksi WebSocket. |
| **Aman dari XSS** | Pesan seperti `<b>halo</b>` ditampilkan sebagai teks biasa, bukan kode HTML yang dieksekusi. |

---

## Prasyarat

Pastikan di komputer Anda sudah terpasang:
- **Node.js `>= 20`** (sudah termasuk `npm`)

Cek versi di terminal:
```powershell
node -v
npm -v
```

---

## Mulai Cepat (Quick Start)

Jalankan 3 langkah berikut di terminal (dari folder proyek):

### 1. Instal dependensi
```powershell
npm install
```

### 2. Jalankan server development
```powershell
npm run dev
```

### 3. Buka di browser
Kunjungi:
```text
http://localhost:3000
```

> **Tip pengujian cepat:** Buka alamat yang sama di **2 tab berbeda** (atau 1 tab normal + 1 tab incognito) dengan dua nama berbeda untuk melihat pesan, daftar online, dan indikator mengetik bekerja secara langsung.

---

## Cara Menggunakan Aplikasi

1. **Bergabung ke Room**
   - Masukkan nama tampilan (`2–24` karakter) pada layar **WebChat Publik**, lalu klik **Masuk Chat**.
   - Jika sebelumnya pernah masuk, nama terakhir akan otomatis terisi dan tetap bisa Anda ubah.
2. **Mengirim Pesan**
   - **`Enter`** → Kirim pesan.
   - **`Shift + Enter`** → Buat baris baru tanpa mengirim.
   - Panjang pesan maksimal **`1.000` karakter** (penghitung karakter muncul otomatis mulai **`800` karakter**).
3. **Melihat Daftar Pengguna Online**
   - **Desktop (`>= 768px`)**: Selalu tampil di sidebar kiri.
   - **Mobile (`< 768px`)**: Tekan tombol menu garis di pojok kiri atas untuk membuka drawer; tekan area gelap di luar drawer, tombol `X`, atau tombol **`Esc`** untuk menutup.
4. **Memantau Status Koneksi**
   - Hijau (**`Terhubung`**): Koneksi normal dan pesan terkirim seketika.
   - Kuning (**`Menghubungkan...`**): Sedang menyambung atau menyambung ulang ke server.
   - Merah (**`Terputus`**): Koneksi terhenti; input pesan dinonaktifkan sementara hingga tersambung kembali.
5. **Keluar atau Ganti Nama**
   - Klik tombol **Keluar / Ganti Nama** (atau **Keluar** di layar kecil) di pojok kanan atas untuk kembali ke layar gabung dan memakai nama baru.

---

## Menjalankan di Mode Produksi

Bangun bundle produksi terlebih dahulu, lalu jalankan server produksi:

```powershell
npm run build
npm start
```

> `npm start` menjalankan `node server.mjs --prod`, sehingga langsung berjalan lancar di **Windows PowerShell**, **CMD**, **macOS**, dan **Linux** tanpa paket tambahan seperti `cross-env`.

---

## Konfigurasi Port & Host

Server mendukung environment variable berikut:

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `3000` | Port HTTP & WebSocket server. |
| `HOST` | `0.0.0.0` | Alamat interface yang didengarkan (`0.0.0.0` agar bisa diakses lewat LAN). |
| `NODE_ENV` | *(otomatis)* | Jika bernilai `production` (atau diberi flag `--prod`), server berjalan di mode produksi. |

**Contoh mengganti port ke `4000`:**

- **Windows PowerShell**
  ```powershell
  $env:PORT=4000; npm run dev
  ```
  *(Untuk produksi: `$env:PORT=4000; npm start`)*

- **Windows CMD**
  ```cmd
  set PORT=4000 && npm run dev
  ```

- **macOS / Linux (Bash/Zsh)**
  ```bash
  PORT=4000 npm run dev
  ```

---

## Akses dari HP / Perangkat Lain (Wi-Fi / LAN)

Karena server default mendengarkan di `0.0.0.0`, perangkat lain pada jaringan Wi-Fi/LAN yang sama bisa ikut masuk:

1. Cek alamat **IPv4** komputer yang menjalankan server:
   - Windows: jalankan `ipconfig` di PowerShell, lihat baris **IPv4 Address** (mis. `192.168.1.15`).
   - macOS/Linux: jalankan `ip addr` atau `ifconfig`.
2. Di HP atau laptop lain pada Wi-Fi yang sama, buka:
   ```text
   http://192.168.1.15:3000
   ```
   *(Ganti dengan IPv4 komputer Anda dan port yang sedang dipakai.)*
3. Jika halaman tidak terbuka, pastikan **Windows Firewall** mengizinkan `Node.js` atau port `3000` untuk jaringan *Private*.

---

## Pengujian & Pemeriksaan Kode

| Perintah | Fungsi |
|---|---|
| `npm run typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`). |
| `npm test` | Menjalankan 11 skenario uji otomatis backend Socket.IO & `/api/health` (`node --test`). |
| `npm run build` | Menguji kompilasi produksi Next.js App Router. |

Menjalankan ketiganya sekaligus di PowerShell:
```powershell
npm run typecheck; npm test; npm run build
```

---

## Endpoint Utama

| Endpoint | Keterangan |
|---|---|
| `GET /` | Antarmuka utama web chat (Next.js App Router). |
| `GET /api/health` | Status server dan jumlah pengguna aktif dalam format JSON: `{ "status": "ok", "online": 0 }`. |
| `/socket.io/*` | Jalur handshake dan komunikasi real-time Socket.IO. |

---

## Struktur Proyek

```text
├── server.mjs                  # Entry point tunggal (Next.js + HTTP + Socket.IO + /api/health)
├── server/
│   └── socket.mjs              # Logika event Socket.IO, validasi, sanitasi, buffer 100 pesan
├── src/
│   ├── app/                    # Root layout, Tailwind CSS global, dan halaman utama
│   ├── components/             # 7 komponen UI chat (modal, header, sidebar, pesan, composer)
│   ├── hooks/
│   │   └── useChatSocket.ts    # Hook manajemen koneksi, state, debounce ketik, auto-rejoin
│   ├── lib/
│   │   └── socket.ts           # Singleton socket.io-client (autoConnect: false)
│   └── types/
│       └── chat.ts             # Tipe TypeScript bersama
├── test/
│   └── socket-server.test.mjs  # 11 skenario uji otomatis backend
├── docs/                       # Rencana teknis & catatan pengerjaan task
├── README.md                   # Panduan pengguna (file ini)
└── README-CODE.md              # Panduan teknis & bedah kode lengkap untuk developer
```

---

## Pemecahan Masalah & FAQ

<details>
<summary><strong>Port 3000 sudah dipakai (error EADDRINUSE)</strong></summary>

Hentikan aplikasi lain yang memakai port `3000`, atau jalankan server di port lain:
```powershell
$env:PORT=4000; npm run dev
```
</details>

<details>
<summary><strong>Kenapa riwayat chat hilang setelah server dimatikan/restart?</strong></summary>

Aplikasi ini sengaja menyimpan riwayat pesan (maksimal 100 pesan terakhir) dan daftar pengguna **di memori server (in-memory)** agar tetap ringan tanpa perlu setup database.
</details>

<details>
<summary><strong>Apakah bisa dibuka dari HP di jaringan Wi-Fi yang sama tetapi gagal terhubung?</strong></summary>

Pastikan komputer dan HP terhubung ke Wi-Fi yang sama (bukan *guest network* dengan isolasi client) dan izinkan **Node.js / port 3000** pada Firewall sistem operasi.
</details>

<details>
<summary><strong>Apakah aplikasi ini cocok di-deploy ke Vercel?</strong></summary>

**Ya.** Aplikasi ini sudah mendukung deployment **100% di Vercel** menggunakan **Pusher Channels** melalui Next.js API Routes (`/api/pusher/auth`, `/api/chat`, `/api/health`). Cukup isi 6 environment variable Pusher dari [`.env.example`](./.env.example) di pengaturan **Environment Variables** Vercel, lalu deploy.
</details>

---

## Dokumentasi Terkait

- **[README-CODE.md](./README-CODE.md)** — Bedah kode teknis lengkap (arsitektur Mermaid, alur `server.mjs` & `socket.mjs`, kontrak event Socket.IO, hook React, komponen UI, test, dan panduan modifikasi kode).
- **[docs/README.md](./docs/README.md)** — Daftar dokumen perencanaan & status penyelesaian seluruh task.
- **[docs/PLAN.md](./docs/PLAN.md)** — Master plan arsitektur, kontrak event, dan aturan keamanan proyek.
