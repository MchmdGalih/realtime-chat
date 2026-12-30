import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  CHANNEL_NAME,
  getPusherServer,
  pickColorForUser,
  sanitizeUsername,
} from '@/lib/pusher-server';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const socketId = formData.get('socket_id');
    const channelName = formData.get('channel_name');
    const rawUsername = formData.get('username');
    const rawUserId = formData.get('user_id');

    if (typeof socketId !== 'string' || typeof channelName !== 'string') {
      return NextResponse.json(
        { error: 'Parameter socket_id dan channel_name wajib diisi.' },
        { status: 400 },
      );
    }

    if (channelName !== CHANNEL_NAME) {
      return NextResponse.json({ error: 'Channel tidak diizinkan.' }, { status: 403 });
    }

    const usernameResult = sanitizeUsername(rawUsername);
    if (!usernameResult.ok) {
      return NextResponse.json({ error: usernameResult.error }, { status: 400 });
    }

    const userId =
      typeof rawUserId === 'string' && rawUserId.trim().length > 0
        ? rawUserId.trim()
        : randomUUID();

    const pusher = getPusherServer();
    const authResponse = pusher.authorizeChannel(socketId, channelName, {
      user_id: userId,
      user_info: {
        username: usernameResult.value,
        color: pickColorForUser(userId),
        joinedAt: new Date().toISOString(),
      },
    });

    return NextResponse.json(authResponse, { status: 200 });
  } catch (err) {
    console.error('Gagal melakukan autentikasi Pusher:', err);
    return NextResponse.json(
      { error: 'Gagal melakukan autentikasi channel.' },
      { status: 500 },
    );
  }
}
