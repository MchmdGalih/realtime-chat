import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  CHANNEL_NAME,
  getPusherServer,
  pickColorForUser,
  sanitizeMessageText,
  sanitizeUsername,
} from '@/lib/pusher-server';

interface ChatRequestBody {
  action?: 'message' | 'typing:start' | 'typing:stop';
  userId?: unknown;
  username?: unknown;
  color?: unknown;
  text?: unknown;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ChatRequestBody;
    const action = body?.action;

    const usernameResult = sanitizeUsername(body?.username);
    if (!usernameResult.ok) {
      return NextResponse.json({ ok: false, error: usernameResult.error }, { status: 400 });
    }

    const userId =
      typeof body?.userId === 'string' && body.userId.trim().length > 0
        ? body.userId.trim()
        : '';
    if (!userId) {
      return NextResponse.json(
        { ok: false, error: 'Silakan bergabung ke chat terlebih dahulu.' },
        { status: 400 },
      );
    }

    const pusher = getPusherServer();

    if (action === 'typing:start' || action === 'typing:stop') {
      await pusher.trigger(CHANNEL_NAME, action, {
        id: userId,
        username: usernameResult.value,
      });
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    if (action === 'message') {
      const textResult = sanitizeMessageText(body?.text);
      if (!textResult.ok) {
        return NextResponse.json({ ok: false, error: textResult.error }, { status: 400 });
      }

      const color =
        typeof body?.color === 'string' && body.color.trim().length > 0
          ? body.color.trim()
          : pickColorForUser(userId);

      const message = {
        id: randomUUID(),
        socketId: userId,
        username: usernameResult.value,
        color,
        text: textResult.value,
        timestamp: new Date().toISOString(),
      };

      await pusher.trigger(CHANNEL_NAME, 'chat:message', message);
      return NextResponse.json({ ok: true, message }, { status: 200 });
    }

    return NextResponse.json({ ok: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
  } catch (err) {
    console.error('Gagal memproses request /api/chat:', err);
    return NextResponse.json(
      { ok: false, error: 'Terjadi kesalahan pada server chat.' },
      { status: 500 },
    );
  }
}
