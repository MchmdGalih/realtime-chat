import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { Server } from 'socket.io';

export const MAX_HISTORY = 100;
export const MIN_USERNAME_LEN = 2;
export const MAX_USERNAME_LEN = 24;
export const MAX_MESSAGE_LEN = 1000;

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

/**
 * Membersihkan dan memvalidasi nama tampilan pengguna (2-24 karakter).
 * @param {unknown} raw
 * @returns {{ ok: true, value: string } | { ok: false, error: string }}
 */
export function sanitizeUsername(raw) {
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

/**
 * Membersihkan dan memvalidasi teks pesan (1-1000 karakter, mempertahankan newline).
 * @param {unknown} raw
 * @returns {{ ok: true, value: string } | { ok: false, error: string }}
 */
export function sanitizeMessageText(raw) {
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

/**
 * Mengirim respon error via callback ack jika tersedia, atau via event `chat:error`.
 * @param {import('socket.io').Socket} socket
 * @param {unknown} ack
 * @param {string} error
 */
function respondError(socket, ack, error) {
  if (typeof ack === 'function') {
    ack({ ok: false, error });
    return;
  }

  socket.emit('chat:error', { message: error });
}

/**
 * Memasang Socket.IO server ke instance `http.Server` dengan state in-memory terisolasi.
 * @param {import('node:http').Server} httpServer
 */
export function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    path: '/socket.io',
  });

  /** @type {Map<string, { id: string, username: string, color: string, joinedAt: string }>} */
  const users = new Map();
  /** @type {Set<string>} */
  const typingUsers = new Set();
  /** @type {Array<{ id: string, socketId: string, username: string, color: string, text: string, timestamp: string }>} */
  const messages = [];
  let colorCursor = 0;

  function nextColor() {
    const color = USER_COLORS[colorCursor % USER_COLORS.length];
    colorCursor += 1;
    return color;
  }

  function createSystemMessage(text) {
    return {
      id: randomUUID(),
      text,
      timestamp: new Date().toISOString(),
    };
  }

  function emitUsersUpdate() {
    io.emit('users:update', Array.from(users.values()));
  }

  function emitTypingUpdate() {
    const list = [];
    for (const id of typingUsers) {
      const user = users.get(id);
      if (user) {
        list.push({ id: user.id, username: user.username });
      }
    }
    io.emit('typing:update', list);
  }

  function removeUser(socketId) {
    const user = users.get(socketId);
    typingUsers.delete(socketId);

    if (!user) {
      return;
    }

    users.delete(socketId);
    emitUsersUpdate();
    emitTypingUpdate();
    io.emit('chat:system', createSystemMessage(`${user.username} keluar dari chat`));
  }

  io.on('connection', (socket) => {
    socket.on('user:join', (payload, ack) => {
      const result = sanitizeUsername(payload?.username);
      if (!result.ok) {
        respondError(socket, ack, result.error);
        return;
      }

      const existingUser = users.get(socket.id);
      const wasTyping = typingUsers.delete(socket.id);

      const user = {
        id: socket.id,
        username: result.value,
        color: existingUser?.color ?? nextColor(),
        joinedAt: new Date().toISOString(),
      };

      users.set(socket.id, user);

      socket.emit('user:joined', user);
      socket.emit('chat:history', messages.slice());
      emitUsersUpdate();
      if (wasTyping) {
        emitTypingUpdate();
      }
      io.emit('chat:system', createSystemMessage(`${user.username} bergabung ke chat`));

      if (typeof ack === 'function') {
        ack({ ok: true, user });
      }
    });

    socket.on('chat:message', (payload, ack) => {
      const user = users.get(socket.id);
      if (!user) {
        respondError(socket, ack, 'Silakan bergabung ke chat terlebih dahulu.');
        return;
      }

      const result = sanitizeMessageText(payload?.text);
      if (!result.ok) {
        respondError(socket, ack, result.error);
        return;
      }

      const message = {
        id: randomUUID(),
        socketId: socket.id,
        username: user.username,
        color: user.color,
        text: result.value,
        timestamp: new Date().toISOString(),
      };

      messages.push(message);
      if (messages.length > MAX_HISTORY) {
        messages.shift();
      }

      if (typingUsers.delete(socket.id)) {
        emitTypingUpdate();
      }

      io.emit('chat:message', message);

      if (typeof ack === 'function') {
        ack({ ok: true, message });
      }
    });

    socket.on('typing:start', () => {
      if (!users.has(socket.id)) {
        return;
      }
      if (!typingUsers.has(socket.id)) {
        typingUsers.add(socket.id);
        emitTypingUpdate();
      }
    });

    socket.on('typing:stop', () => {
      if (typingUsers.delete(socket.id)) {
        emitTypingUpdate();
      }
    });

    socket.on('user:leave', () => {
      removeUser(socket.id);
    });

    socket.on('disconnect', () => {
      removeUser(socket.id);
    });
  });

  return {
    io,
    getState: () => ({ users, messages, typingUsers }),
    getOnlineCount: () => users.size,
  };
}

/**
 * Membuat HTTP server ringan + Socket.IO + `/api/health` untuk automated test tanpa Next.js.
 */
export function createStandaloneChatServer() {
  /** @type {ReturnType<typeof attachSocketServer>} */
  let chat;

  const httpServer = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/api/health') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ status: 'ok', online: chat.getOnlineCount() }));
      return;
    }

    res.writeHead(404, {
      'Content-Type': 'application/json; charset=utf-8',
    });
    res.end(JSON.stringify({ error: 'Not found' }));
  });

  chat = attachSocketServer(httpServer);

  return {
    httpServer,
    ...chat,
  };
}
