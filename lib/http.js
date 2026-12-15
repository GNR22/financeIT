const MAX_BODY_BYTES = 64 * 1024;

/**
 * Reads and parses JSON or URL-encoded POST bodies from either Vercel's req.body
 * or a raw Node IncomingMessage stream.
 */
async function parseBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }

  let raw = '';
  if (typeof req.body === 'string') {
    raw = req.body;
  } else if (Buffer.isBuffer(req.body)) {
    raw = req.body.toString('utf8');
  } else {
    raw = await new Promise((resolve, reject) => {
      let bytes = 0;
      const chunks = [];
      req.on('data', chunk => {
        bytes += chunk.length;
        if (bytes > MAX_BODY_BYTES) {
          reject(new Error('Request body too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
    });
  }

  const contentType = (req.headers['content-type'] || '').toLowerCase();
  if (contentType.includes('application/json')) {
    return raw ? JSON.parse(raw) : {};
  }

  return Object.fromEntries(new URLSearchParams(raw));
}

/**
 * Sends a plain text or HTML response with no-store caching.
 */
function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  res.statusCode = status;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'no-store');
  res.end(text);
}

/**
 * Sends a JSON response with no-store caching.
 */
function sendJson(res, status, data) {
  sendText(res, status, JSON.stringify(data), 'application/json; charset=utf-8');
}

/**
 * Escapes HTML special characters for safe server-side table rendering.
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

module.exports = { parseBody, sendText, sendJson, escapeHtml };
