require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { Pool } = require('pg');

const { JWT_SECRET, ADMIN_PASSWORD } = process.env;
// Neon se copy karte waqt aksar psql '...' ya quotes saath aa jate hain, unhe saaf karein
let DATABASE_URL = (process.env.DATABASE_URL || '').trim().replace(/^psql\s+/, '').replace(/^['"]|['"]$/g, '');
if (DATABASE_URL) {
  try {
    const u = new URL(DATABASE_URL);
    u.searchParams.delete('channel_binding');
    if (u.hostname.endsWith('.neon.tech')) u.searchParams.set('sslmode', 'verify-full');
    DATABASE_URL = u.toString();
  } catch { console.error('DATABASE_URL ka format galat hai. Yeh postgresql:// se shuru ho.'); process.exit(1); }
}
if (!DATABASE_URL || !JWT_SECRET || !ADMIN_PASSWORD) {
  console.error('DATABASE_URL, JWT_SECRET aur ADMIN_PASSWORD lazmi hain.');
  process.exit(1);
}
if (JWT_SECRET.length < 24) { console.error('JWT_SECRET kam az kam 24 characters ka ho.'); process.exit(1); }

const pool = new Pool({ connectionString: DATABASE_URL, max: 5, connectionTimeoutMillis: 15000, idleTimeoutMillis: 30000 });
// Neon khali connection band kar deta hai; is ke baghair server crash ho sakta hai
pool.on('error', (e) => console.error('Database connection band hui:', e.message));
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

const limiter = (max, windowMin, msg) => rateLimit({ windowMs: windowMin * 60 * 1000, max, standardHeaders: true, legacyHeaders: false, message: { error: msg } });
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

/* ---------- Public: contact form ---------- */
app.post('/api/contact', limiter(5, 15, 'Bohat zyada messages, thori der baad try karein'), wrap(async (req, res) => {
  if (clean(req.body.website, 50)) return res.json({ ok: true }); // honeypot: bots ke liye
  const name = clean(req.body.name, 80), contact = clean(req.body.contact, 100), message = clean(req.body.message, 1000);
  if (name.length < 2) return res.status(400).json({ error: 'Apna naam likhein' });
  if (message.length < 5) return res.status(400).json({ error: 'Message thora tafseel se likhein' });
  await pool.query('INSERT INTO portfolio_contacts (name, contact, message) VALUES ($1,$2,$3)', [name, contact, message]);
  res.status(201).json({ ok: true });
}));

/* ---------- Admin ---------- */
app.post('/api/admin/login', limiter(10, 15, 'Bohat zyada koshishen, thori der baad try karein'), (req, res) => {
  const ok = crypto.timingSafeEqual(sha(req.body.password || ''), sha(ADMIN_PASSWORD));
  if (!ok) return res.status(401).json({ error: 'Password galat hai' });
  res.json({ token: jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '8h' }) });
});

const requireAdmin = (req, res, next) => {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  try { jwt.verify(t, JWT_SECRET); next(); } catch { res.status(401).json({ error: 'Login zaroori hai' }); }
};

app.get('/api/admin/messages', requireAdmin, wrap(async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, contact, message, is_read, created_at FROM portfolio_contacts ORDER BY created_at DESC LIMIT 300');
  res.json(rows);
}));
app.patch('/api/admin/messages/:id', requireAdmin, wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Galat id' });
  const { rowCount } = await pool.query('UPDATE portfolio_contacts SET is_read = $2 WHERE id = $1', [id, req.body.is_read === true]);
  rowCount ? res.json({ ok: true }) : res.status(404).json({ error: 'Nahi mila' });
}));
app.delete('/api/admin/messages/:id', requireAdmin, wrap(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Galat id' });
  await pool.query('DELETE FROM portfolio_contacts WHERE id = $1', [id]);
  res.json({ ok: true });
}));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
// Files repo mein bahar hon (public folder ke baghair). Sirf yeh files browser ko milti hain.
const pages = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/script.js': 'script.js', '/admin': 'admin.html', '/admin.html': 'admin.html', '/images/faryad.jpg': 'faryad.jpg' };
for (const [url, file] of Object.entries(pages)) app.get(url, (req, res) => res.sendFile(path.join(__dirname, file)));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Galat JSON' });
  console.error(err);
  res.status(500).json({ error: 'Server mein masla aa gaya' });
});

(async () => {
  // Alag table name, taake kisi purane project ki table se na takraye
  await pool.query(`CREATE TABLE IF NOT EXISTS portfolio_contacts (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  console.log('Neon connected; portfolio_contacts table ready.');
  app.listen(process.env.PORT || 3000, () => console.log('Portfolio running on port ' + (process.env.PORT || 3000)));
})().catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
