import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { io as createClient } from 'socket.io-client';
import {
  createStandaloneChatServer,
  sanitizeUsername,
  sanitizeMessageText,
  MAX_HISTORY,
  USER_COLORS,
} from '../server/socket.mjs';

/**
 * Menunggu event tertentu dengan opsional predicate dan batas waktu agar test tidak pernah hang.
 * @template T
 * @param {import('socket.io-client').Socket} socket
 * @param {string} event
 * @param {(payload: T) => boolean} [predicate]
 * @param {number} [timeoutMs]
 * @returns {Promise<T>}
 */
function waitForEvent(socket, event, predicate = () => true, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timeout (${timeoutMs}ms) menunggu event "${event}".`));
    }, timeoutMs);

    function handler(payload) {
      if (predicate(payload)) {
        clearTimeout(timer);
        socket.off(event, handler);
        resolve(payload);
      }
    }

    socket.on(event, handler);
  });
}

/**
 * Mengirim event Socket.IO dengan acknowledgement Promise dan batas waktu.
 * @template T
 * @param {import('socket.io-client').Socket} socket
 * @param {string} event
 * @param {unknown} payload
 * @param {number} [timeoutMs]
 * @returns {Promise<T>}
 */
function emitWithAck(socket, event, payload, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout (${timeoutMs}ms) menunggu ack untuk "${event}".`));
    }, timeoutMs);

    socket.emit(event, payload, (response) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

describe('Socket.IO Chat Server & /api/health', () => {
  /** @type {ReturnType<typeof createStandaloneChatServer>} */
  let server;
  /** @type {string} */
  let baseUrl;
  /** @type {Array<import('socket.io-client').Socket>} */
  let clients;

  async function connectClient() {
    const socket = createClient(baseUrl, {
      path: '/socket.io',
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    clients.push(socket);

    if (!socket.connected) {
      await waitForEvent(socket, 'connect');
    }

    return socket;
  }

  async function joinUser(socket, username) {
    const ack = await emitWithAck(socket, 'user:join', { username });
    assert.equal(ack.ok, true);
    return ack.user;
  }

  async function fetchHealth() {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();
    return { status: response.status, body };
  }

  beforeEach(async () => {
    clients = [];
    server = createStandaloneChatServer();
    server.httpServer.listen(0, '127.0.0.1');
    await once(server.httpServer, 'listening');

    const address = server.httpServer.address();
    assert.ok(address && typeof address === 'object');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    for (const socket of clients) {
      socket.removeAllListeners();
      if (socket.connected || socket.active) {
        socket.disconnect();
      }
    }

    await new Promise((resolve) => {
      server.io.close(() => resolve());
    });

    if (server.httpServer.listening) {
      await new Promise((resolve, reject) => {
        server.httpServer.close((err) => {
          if (err && err.code !== 'ERR_SERVER_NOT_RUNNING') {
            reject(err);
            return;
          }
          resolve();
        });
      });
    }
  });

  it('1. GET /api/health mengembalikan 200 JSON { status: "ok", online: 0 }', async () => {
    const { status, body } = await fetchHealth();
    assert.equal(status, 200);
    assert.deepEqual(body, { status: 'ok', online: 0 });
  });

  it('2. Helper sanitasi membersihkan karakter kontrol, merapikan spasi nama, dan mempertahankan newline pesan', () => {
    assert.deepEqual(sanitizeUsername('  Budi\u0000   Santoso\u007F  '), {
      ok: true,
      value: 'Budi Santoso',
    });
    assert.equal(sanitizeUsername(123).ok, false);

    assert.deepEqual(sanitizeMessageText('  \u0007Halo\r\nDunia\rBaris\t3\u007F  '), {
      ok: true,
      value: 'Halo\nDunia\nBaris3',
    });
    assert.equal(sanitizeMessageText(null).ok, false);
  });

  it('3. Validasi user:join menolak username kosong, terlalu pendek, dan terlalu panjang via ack', async () => {
    const client = await connectClient();

    for (const invalidName of ['', '   ', 'a', 'x'.repeat(25)]) {
      const ack = await emitWithAck(client, 'user:join', { username: invalidName });
      assert.equal(ack.ok, false);
      assert.equal(typeof ack.error, 'string');
      assert.ok(ack.error.length > 0);
    }

    assert.equal(server.getOnlineCount(), 0);
  });

  it('4. Validasi user:join tanpa callback ack tetap mengirim event chat:error', async () => {
    const client = await connectClient();

    const errorPromise = waitForEvent(client, 'chat:error');
    client.emit('user:join', { username: 'a' });

    const payload = await errorPromise;
    assert.equal(typeof payload.message, 'string');
    assert.ok(payload.message.length > 0);
  });

  it('5. Dua client join, users:update & /api/health akurat, pesan diterima real-time dengan metadata server', async () => {
    const clientA = await connectClient();
    const clientB = await connectClient();

    const alice = await joinUser(clientA, 'Alice');
    const twoUsersPromise = waitForEvent(
      clientA,
      'users:update',
      (list) => Array.isArray(list) && list.length === 2,
    );
    const bob = await joinUser(clientB, 'Bob');

    const onlineList = await twoUsersPromise;
    assert.equal(onlineList.length, 2);
    assert.deepEqual(
      onlineList.map((u) => ({ id: u.id, username: u.username })),
      [
        { id: alice.id, username: 'Alice' },
        { id: bob.id, username: 'Bob' },
      ],
    );

    const health = await fetchHealth();
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { status: 'ok', online: 2 });

    const msgAPromise = waitForEvent(clientA, 'chat:message');
    const msgBPromise = waitForEvent(clientB, 'chat:message');

    const ack = await emitWithAck(clientA, 'chat:message', { text: 'Halo semua!' });
    assert.equal(ack.ok, true);

    const [msgA, msgB] = await Promise.all([msgAPromise, msgBPromise]);
    assert.deepEqual(msgA, ack.message);
    assert.deepEqual(msgB, ack.message);
    assert.equal(typeof msgA.id, 'string');
    assert.ok(msgA.id.length > 0);
    assert.equal(msgA.socketId, clientA.id);
    assert.equal(msgA.username, 'Alice');
    assert.ok(USER_COLORS.includes(msgA.color));
    assert.equal(Number.isNaN(Date.parse(msgA.timestamp)), false);
  });

  it('6. Client C yang baru bergabung menerima riwayat pesan sebelumnya via chat:history', async () => {
    const clientA = await connectClient();
    await joinUser(clientA, 'Alice');

    await emitWithAck(clientA, 'chat:message', { text: 'Pesan pertama' });
    await emitWithAck(clientA, 'chat:message', { text: 'Pesan kedua' });

    const clientC = await connectClient();
    const historyPromise = waitForEvent(clientC, 'chat:history');
    await joinUser(clientC, 'Charlie');

    const history = await historyPromise;
    assert.equal(history.length, 2);
    assert.equal(history[0].text, 'Pesan pertama');
    assert.equal(history[1].text, 'Pesan kedua');
  });

  it('7. Indikator mengetik: typing:start menambah user dan typing:stop mengosongkan kembali', async () => {
    const clientA = await connectClient();
    const clientB = await connectClient();
    const alice = await joinUser(clientA, 'Alice');
    await joinUser(clientB, 'Bob');

    const startPromise = waitForEvent(
      clientB,
      'typing:update',
      (list) => Array.isArray(list) && list.length === 1,
    );
    clientA.emit('typing:start');

    const typingAfterStart = await startPromise;
    assert.deepEqual(typingAfterStart, [{ id: alice.id, username: 'Alice' }]);

    const stopPromise = waitForEvent(
      clientB,
      'typing:update',
      (list) => Array.isArray(list) && list.length === 0,
    );
    clientA.emit('typing:stop');

    const typingAfterStop = await stopPromise;
    assert.deepEqual(typingAfterStop, []);
  });

  it('8. Mengirim chat:message otomatis menghapus pengirim dari typingUsers', async () => {
    const clientA = await connectClient();
    const clientB = await connectClient();
    await joinUser(clientA, 'Alice');
    await joinUser(clientB, 'Bob');

    const startPromise = waitForEvent(
      clientB,
      'typing:update',
      (list) => Array.isArray(list) && list.length === 1,
    );
    clientA.emit('typing:start');
    await startPromise;

    const clearedPromise = waitForEvent(
      clientB,
      'typing:update',
      (list) => Array.isArray(list) && list.length === 0,
    );
    const ack = await emitWithAck(clientA, 'chat:message', { text: 'Sudah selesai mengetik' });
    assert.equal(ack.ok, true);

    const typingAfterSend = await clearedPromise;
    assert.deepEqual(typingAfterSend, []);
    assert.equal(server.getState().typingUsers.has(clientA.id), false);
  });

  it('9. Validasi chat:message menolak socket belum join, pesan kosong/whitespace, dan pesan > 1000 karakter', async () => {
    const client = await connectClient();

    const notJoinedAck = await emitWithAck(client, 'chat:message', { text: 'Tes' });
    assert.equal(notJoinedAck.ok, false);

    await joinUser(client, 'Alice');

    for (const invalidText of ['', '   \n\r\t  ', 'x'.repeat(1001)]) {
      const ack = await emitWithAck(client, 'chat:message', { text: invalidText });
      assert.equal(ack.ok, false);
      assert.equal(typeof ack.error, 'string');
      assert.ok(ack.error.length > 0);
    }

    assert.equal(server.getState().messages.length, 0);
  });

  it('10. Disconnect menyiarkan users:update & chat:system; user:leave menurunkan online ke 0 dan bisa join ulang', async () => {
    const clientA = await connectClient();
    const clientB = await connectClient();
    await joinUser(clientA, 'Alice');
    const bob = await joinUser(clientB, 'Bob');

    const usersAfterDisconnectPromise = waitForEvent(
      clientB,
      'users:update',
      (list) => Array.isArray(list) && list.length === 1,
    );
    const systemLeavePromise = waitForEvent(
      clientB,
      'chat:system',
      (msg) => typeof msg?.text === 'string' && msg.text.includes('Alice') && msg.text.includes('keluar'),
    );

    clientA.disconnect();

    const [usersAfterDisconnect, systemMsg] = await Promise.all([
      usersAfterDisconnectPromise,
      systemLeavePromise,
    ]);
    assert.equal(usersAfterDisconnect.length, 1);
    assert.equal(usersAfterDisconnect[0].id, bob.id);
    assert.ok(systemMsg.text.includes('Alice'));

    const usersZeroPromise = waitForEvent(
      clientB,
      'users:update',
      (list) => Array.isArray(list) && list.length === 0,
    );
    clientB.emit('user:leave');
    await usersZeroPromise;

    const healthZero = await fetchHealth();
    assert.deepEqual(healthZero.body, { status: 'ok', online: 0 });
    assert.equal(clientB.connected, true);

    const rejoinedUser = await joinUser(clientB, 'Bob Baru');
    assert.equal(rejoinedUser.id, clientB.id);
    assert.equal(rejoinedUser.username, 'Bob Baru');

    const healthOne = await fetchHealth();
    assert.deepEqual(healthOne.body, { status: 'ok', online: 1 });
  });

  it('11. Batas riwayat MAX_HISTORY = 100 menyimpan tepat 100 pesan terakhir (pesan 1-5 terhapus)', async () => {
    assert.equal(MAX_HISTORY, 100);

    const clientA = await connectClient();
    await joinUser(clientA, 'Alice');

    for (let i = 1; i <= 105; i += 1) {
      const ack = await emitWithAck(clientA, 'chat:message', { text: `Pesan #${i}` });
      assert.equal(ack.ok, true);
    }

    const clientB = await connectClient();
    const historyPromise = waitForEvent(clientB, 'chat:history');
    await joinUser(clientB, 'Bob');

    const history = await historyPromise;
    assert.equal(history.length, MAX_HISTORY);
    assert.equal(history[0].text, 'Pesan #6');
    assert.equal(history[MAX_HISTORY - 1].text, 'Pesan #105');
  });
});
