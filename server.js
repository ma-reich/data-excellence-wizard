/* =========================================================================
   Data Excellence Wizard — Auth-Server (Render Web Service)
   Zero-Dependency Node-Server. Liefert den Wizard erst nach Login aus.
   - Passwort-Hashing: crypto.scrypt (Node-Bordmittel, kein bcrypt nötig)
   - Sessions: HMAC-signiertes, httpOnly Cookie (stateless, übersteht Neustarts)
   ========================================================================= */
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PROD = process.env.NODE_ENV === 'production';
const SECRET = process.env.SESSION_SECRET || 'dev-insecure-secret-bitte-setzen';
const MAX_AGE = 1000 * 60 * 60 * 24 * 7; // 7 Tage

if (!process.env.SESSION_SECRET && PROD) {
  console.warn('WARNUNG: SESSION_SECRET ist nicht gesetzt. In Render unter Environment setzen!');
}

const usersPath = path.join(__dirname, 'users.json');
function loadUsers() {
  try { return JSON.parse(fs.readFileSync(usersPath, 'utf8')); }
  catch (e) { console.error('users.json konnte nicht gelesen werden:', e.message); return []; }
}

/* ---- Passwort prüfen (Format: scrypt$<saltHex>$<hashHex>) ---- */
function verifyPassword(pw, stored) {
  try {
    const parts = String(stored).split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
    const salt = Buffer.from(parts[1], 'hex');
    const expected = Buffer.from(parts[2], 'hex');
    const actual = crypto.scryptSync(String(pw), salt, expected.length);
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (e) { return false; }
}

/* ---- Session: signiertes Cookie ---- */
function sign(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return data + '.' + sig;
}
function unsign(token) {
  if (!token) return null;
  const i = token.lastIndexOf('.');
  if (i < 0) return null;
  const data = token.slice(0, i), sig = token.slice(i + 1);
  const expect = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const o = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (o.exp && Date.now() > o.exp) return null;
    return o;
  } catch (e) { return null; }
}
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(c => {
    const i = c.indexOf('='); if (i < 0) return;
    out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
function sessionUser(req) {
  return unsign(parseCookies(req).dexc);
}
function setSessionCookie(res, payload) {
  const token = sign(payload);
  const attrs = ['dexc=' + token, 'HttpOnly', 'Path=/', 'Max-Age=' + Math.floor(MAX_AGE / 1000), 'SameSite=Lax'];
  if (PROD) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}
function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'dexc=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
}

/* ---- HTML-Hüllen ---- */
function htmlShell(title, bodyInner) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title></head><body>${bodyInner}</body></html>`;
}

function loginPage(error) {
  return htmlShell('Anmeldung · Data Excellence Wizard', `
<style>
  *{box-sizing:border-box} html,body{margin:0;height:100%}
  body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;background:#F7F7F7;color:#343434;display:grid;place-items:center;min-height:100vh}
  .box{background:#fff;border:1px solid #E0E0E0;border-radius:12px;box-shadow:0 4px 24px rgba(0,0,0,.07);padding:34px;width:360px;max-width:92vw}
  .mark{width:34px;height:34px;border-radius:8px;background:#DC0000;color:#fff;display:grid;place-items:center;font-weight:800;font-size:16px}
  .eyebrow{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#757575;margin:14px 0 2px}
  h1{font-size:21px;margin:0 0 4px;letter-spacing:-.01em}
  p.sub{color:#757575;font-size:13.5px;margin:0 0 20px}
  label{display:block;font-weight:700;font-size:13px;margin:14px 0 5px}
  input{width:100%;padding:10px 12px;font-size:14px;border:1px solid #CFCFCF;border-radius:8px;outline:none}
  input:focus{border-color:#DC0000;box-shadow:0 0 0 3px #FFD6D6}
  button{width:100%;margin-top:20px;padding:11px;border:none;border-radius:8px;background:#DC0000;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
  button:hover{background:#BD0000}
  .err{background:#FFF0F0;border:1px solid #FFD6D6;color:#BD0000;border-radius:8px;padding:10px 12px;font-size:13.5px;margin-bottom:6px}
  .foot{margin-top:18px;font-size:12px;color:#A8A8A8;text-align:center}
</style>
<form class="box" method="POST" action="/login">
  <div class="mark">A</div>
  <div class="eyebrow">Austria Tourism · Data Stewards</div>
  <h1>Data Excellence Wizard</h1>
  <p class="sub">Bitte mit Ihren Zugangsdaten anmelden.</p>
  ${error ? '<div class="err">Benutzername oder Passwort ist nicht korrekt.</div>' : ''}
  <label for="u">Benutzername</label>
  <input id="u" name="username" autocomplete="username" autofocus required>
  <label for="p">Passwort</label>
  <input id="p" name="password" type="password" autocomplete="current-password" required>
  <button type="submit">Anmelden</button>
  <div class="foot">Geschlossener Zugang der Data-Stewards-Runde (LTOs + ÖW)</div>
</form>`);
}

/* Wizard-Inhalt + injizierte Logout-Leiste */
function wizardPage(user) {
  const content = fs.readFileSync(path.join(__dirname, 'wizard.content.html'), 'utf8');
  const bar = `
<div style="display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:6px 24px;background:#343434;color:#fff;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:12.5px">
  <span style="opacity:.8">Angemeldet als <b style="opacity:1">${escapeHtml(user.name || user.username)}</b></span>
  <form method="POST" action="/logout" style="margin:0">
    <button type="submit" style="border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:200px;padding:4px 13px;font-weight:700;font-size:12px;cursor:pointer">Abmelden</button>
  </form>
</div>`;
  return htmlShell('Data Excellence Wizard · Tourismus Österreich', bar + content);
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function readBody(req) {
  return new Promise(resolve => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e5) req.destroy(); });
    req.on('end', () => {
      const out = {};
      data.split('&').forEach(pair => {
        const i = pair.indexOf('=');
        if (i < 0) return;
        out[decodeURIComponent(pair.slice(0, i).replace(/\+/g, ' '))] = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
      });
      resolve(out);
    });
  });
}

function send(res, code, type, body) {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
function redirect(res, loc) { res.writeHead(302, { Location: loc }); res.end(); }

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const query = req.url.includes('?') ? req.url.split('?')[1] : '';

  if (req.method === 'GET' && url === '/health') return send(res, 200, 'text/plain', 'ok');

  if (req.method === 'GET' && url === '/login') {
    if (sessionUser(req)) return redirect(res, '/');
    return send(res, 200, 'text/html; charset=utf-8', loginPage(query.includes('error=1')));
  }

  if (req.method === 'POST' && url === '/login') {
    const body = await readBody(req);
    const users = loadUsers();
    const u = users.find(x => String(x.username).toLowerCase() === String(body.username || '').toLowerCase());
    if (u && verifyPassword(body.password, u.hash)) {
      setSessionCookie(res, { username: u.username, name: u.name, exp: Date.now() + MAX_AGE });
      return redirect(res, '/');
    }
    return redirect(res, '/login?error=1');
  }

  if (req.method === 'POST' && url === '/logout') {
    clearSessionCookie(res);
    return redirect(res, '/login');
  }

  if (req.method === 'GET' && url === '/') {
    const user = sessionUser(req);
    if (!user) return redirect(res, '/login');
    return send(res, 200, 'text/html; charset=utf-8', wizardPage(user));
  }

  send(res, 404, 'text/plain', 'Nicht gefunden');
});

server.listen(PORT, () => console.log('Data Excellence Wizard läuft auf Port ' + PORT));
