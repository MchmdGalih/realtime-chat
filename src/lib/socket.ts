import { io, type Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

/**
 * Mengembalikan instance singleton `socket.io-client` untuk browser.
 * Menggunakan `autoConnect: false` agar siklus hidup koneksi dikontrol penuh oleh hook.
 */
export function getSocket(): Socket {
  if (typeof window === 'undefined') {
    throw new Error('getSocket() hanya dapat dipanggil di lingkungan browser.');
  }

  if (!socketInstance) {
    socketInstance = io({
      path: '/socket.io',
      autoConnect: false,
    });
  }

  return socketInstance;
}
