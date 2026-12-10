const http = require('http');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const PORT = Number(process.env.PORT || 8000);
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'ronaltech.sqlite');
const LEGACY_STATE_FILE = path.join(DATA_DIR, 'central-state.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS app_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`);
if (!db.prepare('SELECT 1 FROM app_state WHERE id = 1').get() && fs.existsSync(LEGACY_STATE_FILE)) {
  try {
    const legacy = JSON.parse(fs.readFileSync(LEGACY_STATE_FILE, 'utf8'));
    if (legacy?.data && typeof legacy.data === 'object') {
      db.prepare('INSERT INTO app_state (id, data, updated_at) VALUES (1, ?, ?)')
        .run(JSON.stringify(legacy.data), legacy.updatedAt || new Date().toISOString());
    }
  } catch (error) {
    console.warn('No se pudo migrar el estado central anterior:', error.message);
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

async function readState() {
  const row = db.prepare('SELECT data, updated_at FROM app_state WHERE id = 1').get();
  if (!row) return { data: {}, updatedAt: null };
  return { data: JSON.parse(row.data), updatedAt: row.updated_at };
}

async function writeState(data) {
  const updatedAt = new Date().toISOString();
  db.prepare(`INSERT INTO app_state (id, data, updated_at) VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`)
    .run(JSON.stringify(data), updatedAt);
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 10 * 1024 * 1024) reject(new Error('Payload demasiado grande'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function serveStatic(req, res) {
  const requested = decodeURIComponent((req.url || '/').split('?')[0]);
  const relative = requested === '/' ? 'index.html' : requested.replace(/^\/+/, '');
  const filePath = path.resolve(ROOT, relative);
  if (!filePath.startsWith(ROOT + path.sep)) return sendJson(res, 403, { error: 'Ruta no permitida' });

  try {
    const stat = await fs.promises.stat(filePath);
    if (!stat.isFile()) return sendJson(res, 404, { error: 'No encontrado' });
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': requested.startsWith('/js/') ? 'no-cache' : 'public, max-age=3600'
    });
    fs.createReadStream(filePath).pipe(res);
  } catch {
    sendJson(res, 404, { error: 'No encontrado' });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/state' && req.method === 'GET') {
      return sendJson(res, 200, await readState());
    }
    if (req.url === '/api/state' && req.method === 'PUT') {
      const payload = JSON.parse(await readBody(req));
      if (!payload || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
        return sendJson(res, 400, { error: 'Estado inválido' });
      }
      await writeState(payload.data);
      return sendJson(res, 200, { ok: true });
    }
    return serveStatic(req, res);
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`RonalTech disponible en http://localhost:${PORT}`);
  console.log(`Base central SQLite: ${DB_FILE}`);
});
