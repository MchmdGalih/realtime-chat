# Task 03 — Socket Client, Custom Hook & Komponen UI

## Informasi Task
- **Urutan**: 3 dari 5
- **Prasyarat**: Task 01 dan Task 02 selesai (`src/types/chat.ts` dan kontrak `server/socket.mjs` sudah tersedia).
- **File yang dibuat**:
  - `src/lib/socket.ts`
  - `src/hooks/useChatSocket.ts`
  - `src/components/JoinModal.tsx`
  - `src/components/ChatHeader.tsx`
  - `src/components/OnlineSidebar.tsx`
  - `src/components/MessageList.tsx`
  - `src/components/TypingIndicator.tsx`
  - `src/components/MessageComposer.tsx`
- **Acuan**: [PLAN.md](../PLAN.md) bagian 5 & 6.

## Tujuan
Membangun lapisan logika real-time React yang aman terhadap SSR & React Strict Mode (`socket.ts`, `useChatSocket.ts`), serta 6 komponen UI Tailwind CSS yang bersih, responsif, dan siap disatukan pada Task 04.

## Detail Pekerjaan

### 1. `src/lib/socket.ts`
- Ekspor fungsi `getSocket(): Socket`:
  - Buat singleton `io({ path: '/socket.io', autoConnect: false })` di browser.
  - Pastikan tidak dieksekusi di server saat SSR (`typeof window === 'undefined'` ditangani aman atau hanya dipanggil dari `useEffect` di `'use client'`).

### 2. `src/hooks/useChatSocket.ts` (`'use client'`)
Mengelola seluruh koneksi Socket.IO dan state chat:
- **State yang diekspos**:
  - `connectionStatus`: `'connected' | 'reconnecting' | 'disconnected'`
  - `currentUser`: `ChatUser | null`
  - `savedUsername`: `string` (dibaca dari `localStorage` di dalam `useEffect` agar bebas *hydration mismatch*!)
  - `users`: `ChatUser[]`
  - `feed`: `ChatFeedItem[]` (gabungan pesan chat & pesan sistem)
  - `typingUsers`: `TypingUser[]` (sudah difilter `u.id !== currentUser?.id` lewat `useMemo` atau saat expose)
  - `joinError`: `string`
  - `composerError`: `string`
  - `isJoining`: `boolean`
  - `isSending`: `boolean`
- **Actions yang diekspos**:
  - `joinRoom(rawUsername: string): Promise<boolean>` — validasi lokal 2–24 karakter, emit `user:join` dengan ack; jika sukses, simpan ke `localStorage`, simpan `activeUsernameRef.current`, clear error.
  - `leaveRoom(): void` — stop typing, emit `user:leave`, kosongkan `activeUsernameRef.current`, reset `currentUser`, `feed`, `composerError`, `joinError`.
  - `sendMessage(rawText: string): Promise<boolean>` — validasi lokal 1–1.000 karakter, emit `chat:message` dengan ack, stop typing jika sukses.
  - `notifyTyping(): void` — emit `typing:start` bila belum mengetik, reset timer debounce `1.500 ms` untuk otomatis emit `typing:stop`.
  - `stopTyping(): void` — clear timer dan emit `typing:stop` bila sedang mengetik.
  - `clearJoinError()` / `clearComposerError()`.
- **Pengelolaan Event & Reconnect (Anti-Bug Strict Mode)**:
  - Simpan `activeUsernameRef` dan `currentUserIdRef` menggunakan `useRef` agar event handler selalu membaca nilai terbaru tanpa stale closure.
  - Pada event `connect`: set `connectionStatus = 'connected'`; jika `activeUsernameRef.current` tidak kosong (berarti baru reconnect), otomatis emit `user:join` ulang secara diam-diam.
  - Pada event `disconnect`: set `connectionStatus = 'disconnected'`.
  - Pada `socket.io.on('reconnect_attempt')` dan `connect_error`: set `connectionStatus = 'reconnecting'`.
  - Pada `user:joined`, `chat:history`, `chat:message`, `chat:system`, `users:update`, `typing:update`, `chat:error`: update state secara immutable.
  - Cleanup lengkap semua `socket.off(...)` dan `socket.io.off(...)` serta `clearTimeout(typingTimer)` saat unmount.

### 3. Komponen UI di `src/components/` (`'use client'`, Tailwind CSS, Bahasa Indonesia)
Semua komponen **wajib** merender data user lewat JSX biasa (tanpa `dangerouslySetInnerHTML`).

1. **`JoinModal.tsx`**
   - Props: `defaultUsername`, `error`, `isJoining`, `connectionStatus`, `onJoin(username)`.
   - Card bersih di tengah layar dengan judul *"WebChat Publik"*, subjudul singkat, input nama (`maxLength={24}`, `autoFocus`, `autoComplete="off"`), pesan error (`role="alert"`), dan tombol *"Masuk Chat"*.
   - Sinkronkan nilai input ketika `defaultUsername` selesai dimuat dari `localStorage` (hanya jika user belum mulai mengetik manual).

2. **`ChatHeader.tsx`**
   - Props: `onlineCount`, `connectionStatus`, `currentUsername`, `onToggleUsers`, `onLeave`.
   - Menampilkan tombol toggle daftar online (tampil di `< md` / mobile), judul *"Room Publik"*, jumlah online (`"{n} online"`), badge status koneksi (`Terhubung` hijau / `Menghubungkan...` amber / `Terputus` merah), dan tombol *"Keluar / Ganti Nama"*.

3. **`OnlineSidebar.tsx`**
   - Props: `users`, `currentUserId`, `isOpen`, `onClose`.
   - Desktop (`md:` ke atas): sidebar statis lebar nyaman (`w-64`).
   - Mobile (`< md`): drawer geser dari kiri dengan backdrop gelap transparan (klik backdrop / tombol tutup / `Escape` menutup drawer).
   - Tiap item menampilkan avatar lingkaran inisial berwarna (`backgroundColor: user.color`), nama tampilan, dan badge `(Anda)` untuk user sendiri.

4. **`MessageList.tsx`**
   - Props: `feed`, `currentUserId`.
   - Empty state ramah saat `feed.length === 0`.
   - Pesan sendiri (`kind: 'message' && socketId === currentUserId`): rata kanan, bubble biru (`bg-blue-600 text-white`), timestamp lokal `HH:mm`.
   - Pesan orang lain: rata kiri, bubble putih dengan border tipis, nama pengirim berwarna (`style={{ color: msg.color }}`), timestamp lokal `HH:mm`.
   - Pesan sistem (`kind: 'system'`): pill abu-abu lembut rata tengah.
   - `whitespace-pre-wrap break-words` agar baris baru (`Shift+Enter`) & teks panjang tidak meluap.
   - Auto-scroll pintar ke bawah hanya jika pesan baru berasal dari diri sendiri atau pengguna memang sedang dekat bagian bawah (`<= 120px`).

5. **`TypingIndicator.tsx`**
   - Props: `typingUsers: TypingUser[]`.
   - Reserve tinggi baris tipis agar layout tidak melompat saat indikator muncul/hilang.
   - Format teks Bahasa Indonesia:
     - 0 -> kosong
     - 1 -> `"{a} sedang mengetik..."`
     - 2 -> `"{a} dan {b} sedang mengetik..."`
     - >= 3 -> `"{a}, {b}, dan {n} lainnya sedang mengetik..."`

6. **`MessageComposer.tsx`**
   - Props: `disabled`, `isSending`, `error`, `onSend(text)`, `onTyping()`, `onStopTyping()`.
   - `<textarea>` auto-resize (maks. ~140px), `maxLength={MAX_MESSAGE_LEN}`.
   - `Enter` (tanpa `Shift`) mengirim pesan; `Shift+Enter` membuat baris baru.
   - Tampilkan penghitung karakter (`{length}/1000`) secara jelas ketika `length >= 800`.
   - Tampilkan pesan error inline (`role="alert"`).
   - Fokus kembali ke textarea setelah pesan berhasil terkirim.

## Kriteria Selesai (Definition of Done)
- [ ] `src/lib/socket.ts`, `src/hooks/useChatSocket.ts`, dan 6 komponen di `src/components/` selesai dibuat.
- [ ] Tidak ada penggunaan `dangerouslySetInnerHTML`.
- [ ] Tidak ada pembacaan `localStorage` di luar `useEffect`.
- [ ] Tidak ada penggunaan warna/layout di luar Tailwind CSS standar (hanya inline `style` dinamis untuk warna user).
- [ ] `npm run typecheck` lulus dengan 0 error.
- [ ] Status Task 03 di `docs/README.md` diperbarui menjadi `[x] Selesai`.

## Cara Verifikasi
```powershell
npm run typecheck
```

---

## Prompt Siap Pakai (Task 03)

Salin dan kirim prompt di bawah ini untuk menjalankan Task 03:

```text
Kerjakan Task 03 dari proyek Web Chat Real-Time (Next.js + Custom Server + Socket.IO) di D:\LATIHAN\vibe_coding.

Instruksi:
1. Baca terlebih dahulu docs/PLAN.md, src/types/chat.ts, dan docs/tasks/task-03-socket-hook-and-ui.md.
2. Kerjakan HANYA cakupan Task 03:
   - Buat src/lib/socket.ts (singleton socket.io-client dengan autoConnect: false).
   - Buat src/hooks/useChatSocket.ts (bebas hydration mismatch & stale closure, auto-rejoin saat reconnect, debounce typing 1500ms, cleanup lengkap).
   - Buat 6 komponen UI Tailwind responsif di src/components/: JoinModal.tsx, ChatHeader.tsx, OnlineSidebar.tsx, MessageList.tsx, TypingIndicator.tsx, MessageComposer.tsx.
3. Jalankan `npm run typecheck` dan pastikan nol error.
4. Perbarui status Task 03 di docs/README.md menjadi [x] Selesai.
5. Jangan membuat ChatApp.tsx, mengubah src/app/page.tsx, atau membuat test/socket-server.test.mjs dulu.
6. Setelah selesai, berikan kepada saya:
   - Ringkasan jelas pekerjaan yang dilakukan (hook, komponen, perilaku UX/keamanan, hasil typecheck).
   - Prompt siap pakai untuk menjalankan Task 04 berdasarkan docs/tasks/task-04-chat-integration.md.
```
