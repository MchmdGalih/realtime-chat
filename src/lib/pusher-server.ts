import Pusher from 'pusher';
import { MAX_MESSAGE_LEN, MAX_USERNAME_LEN, MIN_USERNAME_LEN } from '@/types/chat';

export const CHANNEL_NAME = 'presence-webchat';

export const USER_COLORS = [
  '#2563EB', // cobalt ink
  '#0F766E', // deep teal
  '#C2410C', // burnt orange
  '#BE123C', // crimson berry
  '#6D28D9', // royal violet
  '#0369A1', // ocean blue
  '#A16207', // ochre gold
  '#374151', // charcoal slate
];

const USERNAME_CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const MESSAGE_CONTROL_CHARS_RE = /[\u0000-\u0009\u000B-\u001F\u007F]/g;

let pusherServerInstance: Pusher | null = null;

/**
 * Mengembalikan instance singleton Pusher untuk server (API Routes Vercel).
 */
export function getPusherServer(): Pusher {
  if (!pusherServerInstance) {
    const appId = process.env.PUSHER_APP_ID;
    const key = process.env.PUSHER_KEY || process.env.NEXT_PUBLIC_PUSHER_KEY;
    const secret = process.env.PUSHER_SECRET;
    const cluster = process.env.PUSHER_CLUSTER || process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

    if (!appId || !key || !secret || !cluster) {
      throw new Error(
        'Konfigurasi Pusher belum lengkap. Pastikan PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, dan PUSHER_CLUSTER sudah diset.',
      );
    }

    pusherServerInstance = new Pusher({
      appId,
      key,
      secret,
      cluster,
      useTLS: true,
    });
  }

  return pusherServerInstance;
}

export function sanitizeUsername(
  raw: unknown,
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Nama tampilan harus berupa teks.' };
  }

  const value = raw
    .replace(USERNAME_CONTROL_CHARS_RE, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (value.length === 0) {
    return { ok: false, error: 'Nama tampilan wajib diisi.' };
  }

  if (value.length < MIN_USERNAME_LEN) {
    return {
      ok: false,
      error: `Nama tampilan minimal ${MIN_USERNAME_LEN} karakter.`,
    };
  }

  if (value.length > MAX_USERNAME_LEN) {
    return {
      ok: false,
      error: `Nama tampilan maksimal ${MAX_USERNAME_LEN} karakter.`,
    };
  }

  return { ok: true, value };
}

export function sanitizeMessageText(
  raw: unknown,
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Pesan harus berupa teks.' };
  }

  const value = raw
    .replace(/\r\n|\r/g, '\n')
    .replace(MESSAGE_CONTROL_CHARS_RE, '')
    .trim();

  if (value.length === 0) {
    return { ok: false, error: 'Pesan tidak boleh kosong.' };
  }

  if (value.length > MAX_MESSAGE_LEN) {
    return {
      ok: false,
      error: `Pesan maksimal ${MAX_MESSAGE_LEN} karakter.`,
    };
  }

  return { ok: true, value };
}

export function pickColorForUser(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return USER_COLORS[hash % USER_COLORS.length];
}
