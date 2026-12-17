const fs = require('fs');
const http = require('http');
const path = require('path');
const { DatabaseConnection, loadLocalEnv } = require('./src/patterns/DatabaseConnection');

loadLocalEnv();

const STATIC_ROOT = path.resolve(__dirname, 'FinanceIT');
const ALLOWED_STATIC_PREFIXES = ['HTML/', 'CSS/', 'ASSETS/'];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const API_HANDLERS = {
  '/api/saveallowance': require('./api/saveallowance'),
  '/api/displaybudget': require('./api/displaybudget'),
  '/api/budgets': require('./api/budgets'),
  '/api/saveexpenses': require('./api/saveexpenses'),
  '/api/showexpense': require('./api/showexpense'),
  '/api/expenses': require('./api/expenses'),
  '/api/health': require('./api/health'),
};

function serveStaticFile(reqPath, res) {
  let cleanRel;
  try {
    cleanRel = decodeURIComponent(reqPath).replace(/^\/+/, '');
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const isAllowed = ALLOWED_STATIC_PREFIXES.some(prefix => cleanRel.startsWith(prefix));
  if (!isAllowed) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const resolvedPath = path.resolve(STATIC_ROOT, cleanRel);
  if (!resolvedPath.startsWith(STATIC_ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    fs.createReadStream(resolvedPath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/') {
    res.writeHead(302, { Location: '/HTML/welcome.html' });
    res.end();
    return;
  }

  const normalizedApiPath = pathname.replace(/\/+$/, '');
  if (Object.prototype.hasOwnProperty.call(API_HANDLERS, normalizedApiPath)) {
    return API_HANDLERS[normalizedApiPath](req, res);
  }

  return serveStaticFile(pathname, res);
});

async function shutdown(signal) {
  console.log(`Received ${signal}. Closing FinanceIT server gracefully...`);
  server.close(async () => {
    try {
      await DatabaseConnection.getInstance().close();
    } catch (err) {
      console.error('Error closing database pool:', err);
    }
    process.exit(0);
  });
}

const PORT = Number(process.env.PORT || 3000);
if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FinanceIT server listening on http://localhost:${PORT}`);
  });

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = server;
