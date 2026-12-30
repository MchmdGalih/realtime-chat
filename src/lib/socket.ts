import Pusher from 'pusher-js';

export const PUSHER_CHANNEL_NAME = 'presence-webchat';

/**
 * Membuat instance `pusher-js` untuk browser dengan parameter auth dinamis
 * (username & user_id) agar kompatibel dengan presence channel di Vercel.
 */
export function createPusherClient(params: {
  username: string;
  userId: string;
}): Pusher {
  if (typeof window === 'undefined') {
    throw new Error('createPusherClient() hanya dapat dipanggil di lingkungan browser.');
  }

  const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
  const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

  if (!key || !cluster) {
    throw new Error(
      'NEXT_PUBLIC_PUSHER_KEY dan NEXT_PUBLIC_PUSHER_CLUSTER wajib diset.',
    );
  }

  return new Pusher(key, {
    cluster,
    channelAuthorization: {
      endpoint: '/api/pusher/auth',
      transport: 'ajax',
      params: {
        username: params.username,
        user_id: params.userId,
      },
    },
  });
}
