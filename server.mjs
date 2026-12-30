import { createServer } from 'node:http';
import next from 'next';
import { attachSocketServer } from './server/socket.mjs';

const isProd = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const dev = !isProd;
const port = Number(process.env.PORT) || 3000;
const listenHost = process.env.HOST || '0.0.0.0';
const nextHostname = listenHost === '0.0.0.0' ? 'localhost' : listenHost;

const app = next({ dev, hostname: nextHostname, port });
const handle = app.getRequestHandler();

async function startServer() {
  await app.prepare();

  /** @type {ReturnType<typeof attachSocketServer>} */
  let chat;

  const httpServer = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');

      if (req.method === 'GET' && url.pathname === '/api/health') {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(JSON.stringify({ status: 'ok', online: chat.getOnlineCount() }));
        return;
      }

      await handle(req, res);
    } catch (err) {
      console.error('Terjadi kesalahan saat menangani request:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
      } else {
        res.end();
      }
    }
  });

  chat = attachSocketServer(httpServer);

  httpServer.listen(port, listenHost, () => {
    const modeLabel = dev ? 'development' : 'production';
    console.log(`> WebChat siap (${modeLabel}) di http://localhost:${port}`);
    if (listenHost === '0.0.0.0') {
      console.log(`> Mendengarkan di semua interface (${listenHost}:${port})`);
    }
  });

  let isShuttingDown = false;
  const shutdown = (signal) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.log(`\n> Menerima ${signal}, menutup server...`);

    chat.io.close();
    httpServer.close((err) => {
      if (err && err.code !== 'ERR_SERVER_NOT_RUNNING') {
        console.error('Gagal menutup HTTP server:', err);
        process.exit(1);
      }
      process.exit(0);
    });

    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
