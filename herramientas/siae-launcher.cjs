const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');

const APP = 'SIAE';
const userDir = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), APP);
const logPath = path.join(userDir, 'launcher.log');
const configPath = path.join(userDir, 'database.json');
const netPath = path.join(userDir, 'red.json');
const legacyNetPath = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Club Systems', 'red.json');
const baseDir = path.resolve(__dirname, '..');
const outputDir = path.join(baseDir, '.output');
const serverEntry = path.join(outputDir, 'server', 'index.mjs');

function ensureDir() { fs.mkdirSync(userDir, { recursive: true }); }
function log(msg) {
  const line = '[' + new Date().toISOString() + '] ' + msg;
  try { ensureDir(); fs.appendFileSync(logPath, line + '\n'); } catch {}
  console.log(line);
}
function htmlEscape(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function runPowerShell(script, input) {
  return new Promise((resolve, reject) => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], { windowsHide: true });
    let out = ''; let err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('error', reject);
    p.on('close', code => {
      if (code !== 0) return reject(new Error((err || out || ('PowerShell exit ' + code)).trim()));
      resolve(out.trim());
    });
    if (input != null) p.stdin.end(String(input)); else p.stdin.end();
  });
}
async function dpapiProtect(plain) {
  const b64 = Buffer.from(String(plain), 'utf16le').toString('base64');
  const script = "$in=[Console]::In.ReadToEnd(); $bytes=[Convert]::FromBase64String($in); $plain=[System.Text.Encoding]::Unicode.GetString($bytes); Add-Type -AssemblyName System.Security; $enc=[System.Security.Cryptography.ProtectedData]::Protect([System.Text.Encoding]::UTF8.GetBytes($plain),$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Convert]::ToBase64String($enc)";
  return String(await runPowerShell(script, b64)).trim();
}
async function dpapiUnprotect(b64) {
  if (!b64) return '';
  const script = "$in=[Console]::In.ReadToEnd(); Add-Type -AssemblyName System.Security; $bytes=[Convert]::FromBase64String($in); $dec=[System.Security.Cryptography.ProtectedData]::Unprotect($bytes,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Convert]::ToBase64String($dec)";
  const res = String(await runPowerShell(script, String(b64).trim())).trim();
  return Buffer.from(res, 'base64').toString('utf8');
}
function loadConfig() {
  try {
    if (fs.existsSync(configPath)) return JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
    // Migrate/prefill from old Electron app config (password may need re-entry once).
    const oldPath = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Club Systems', 'database.json');
    if (fs.existsSync(oldPath)) {
      const old = JSON.parse(fs.readFileSync(oldPath, 'utf8').replace(/^\uFEFF/, ''));
      return {
        host: old.host || '127.0.0.1',
        port: Number(old.port || 5432),
        user: old.user || 'postgres',
        database: old.database || 'SIAE',
        // old.passwordEncrypted is Electron safeStorage format; cannot be decrypted outside Electron.
        passwordProtected: undefined,
        _migratedFromOld: true
      };
    }
    return null;
  }
  catch (e) { log('loadConfig error: ' + e.message); return null; }
}
function saveConfig(cfg) {
  ensureDir();
  const tmp = configPath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2));
  fs.renameSync(tmp, configPath);
}
async function testPg(cfg) {
  let Client;
  try { ({ Client } = require('pg')); }
  catch {
    try { ({ Client } = require(path.join(outputDir, 'server', 'node_modules', 'pg'))); }
    catch (e) { return { ok:false, message:'No se encontró el módulo pg en la aplicación: ' + e.message }; }
  }
  const client = new Client({
    host: cfg.host || '127.0.0.1',
    port: Number(cfg.port || 5432),
    user: cfg.user || 'postgres',
    password: cfg.password == null ? undefined : String(cfg.password),
    database: cfg.database || 'SIAE',
    connectionTimeoutMillis: 4000,
  });
  try {
    await client.connect();
    const r = await client.query("SELECT to_regclass('public.usuarios') usuarios, to_regclass('public.roles') roles");
    const row = (r.rows || [])[0] || {};
    if (!row.usuarios || !row.roles) return { ok: false, message: 'La base existe pero no contiene las tablas de SIAE. Restaura el respaldo correcto.' };
    await client.query('SELECT 1');
    return { ok: true };
  } catch (e) {
    const code = e && e.code;
    const msg = e && e.message ? e.message : String(e);
    if (code === '28P01' || code === '28000') return { ok: false, message: 'Usuario o contraseña de PostgreSQL incorrectos.' };
    if (code === '3D000') return { ok: false, message: 'La base "' + (cfg.database || 'SIAE') + '" no existe. Crea/restaura la base en PostgreSQL.' };
    if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || /timeout|ECONNREFUSED/i.test(msg)) return { ok: false, message: 'PostgreSQL no responde en ' + (cfg.host || '127.0.0.1') + ':' + (cfg.port || 5432) + '. Verifica que el servicio esté activo.' };
    if (/password must be a string|SASL/i.test(msg)) return { ok: false, message: 'La contraseña de PostgreSQL no llegó como texto válido.' };
    return { ok: false, message: 'No se pudo conectar a PostgreSQL: ' + msg };
  } finally { try { await client.end(); } catch {} }
}
function openUrl(url) {
  const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const edge2 = 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = fs.existsSync(edge) ? edge : fs.existsSync(edge2) ? edge2 : null;
  if (browser) {
    const p = spawn(browser, ['--app=' + url, '--user-data-dir=' + path.join(userDir, 'webprofile')], { detached: true, stdio: 'ignore' });
    p.unref();
  } else {
    spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  }
}
async function showDbForm(defaults, reason) {
  return await new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      if (req.method === 'GET' && req.url === '/') {
        const body = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SIAE - Conexión BD</title>' +
'<style>body{font-family:Segoe UI,sans-serif;background:#eef4fb;margin:0;padding:24px;color:#18365c}.card{max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:24px;box-shadow:0 10px 30px #0001}h1{margin:0 0 8px;font-size:24px}p{line-height:1.45}.msg{padding:10px 12px;border-radius:10px;background:#fff3f3;color:#8a1f1f;margin:10px 0}label{display:block;margin:10px 0 6px;font-weight:600}input{width:100%;padding:10px;border:1px solid #bfd2ea;border-radius:10px;font:inherit;box-sizing:border-box}.row{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}button{padding:10px 16px;border-radius:10px;border:1px solid #bfd2ea;background:#fff;font:inherit;cursor:pointer}.primary{background:#1d5dab;color:#fff;border:0}small{color:#5a6f87}</style></head>' +
'<body><div class="card"><h1>Conectar base de datos</h1><p>SIAE necesita conectarse a PostgreSQL en este equipo. Solo hazlo la primera vez.</p>' +
(reason ? '<div class="msg">' + htmlEscape(reason) + '</div>' : '') +
'<form method="POST" action="/save">' +
'<label>Host</label><input name="host" value="' + htmlEscape(defaults.host || '127.0.0.1') + '" required>' +
'<label>Puerto</label><input name="port" type="number" value="' + htmlEscape(String(defaults.port || 5432)) + '" required>' +
'<label>Usuario PostgreSQL</label><input name="user" value="' + htmlEscape(defaults.user || 'postgres') + '" required>' +
'<label>Base de datos</label><input name="database" value="' + htmlEscape(defaults.database || 'SIAE') + '" required>' +
'<label>Contraseña de PostgreSQL</label><input name="password" type="password" autofocus placeholder="La contraseña de pgAdmin">' +
'<small>Se guarda protegida en este equipo (Windows). No es la contraseña de Super001.</small>' +
'<div class="row"><button type="button" onclick="fetch(\'/cancel\',{method:\'POST\'}).then(()=>window.close())">Cancelar</button><button class="primary" type="submit">Comprobar y guardar</button></div>' +
'</form></div></body></html>';
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(body); return;
      }
      if (req.method === 'POST' && req.url === '/cancel') {
        res.writeHead(200); res.end('ok'); setTimeout(() => { try { server.close(); } catch {} resolve(null); }, 100); return;
      }
      if (req.method === 'POST' && req.url === '/save') {
        let raw = ''; req.on('data', d => { raw += d; if (raw.length > 20000) req.destroy(); });
        req.on('end', async () => {
          const params = new URLSearchParams(raw);
          const cfg = { host: (params.get('host') || '127.0.0.1').trim(), port: Number(params.get('port') || 5432), user: (params.get('user') || 'postgres').trim(), database: (params.get('database') || 'SIAE').trim(), password: params.get('password') == null ? '' : String(params.get('password')) };
          const t = await testPg(cfg);
          if (t.ok) {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end('<!doctype html><html><body style="font-family:Segoe UI,sans-serif;padding:30px;color:#1f6a3a"><h2>Conexión correcta.</h2><p>Abriendo SIAE...</p><script>setTimeout(()=>window.close(),800)</script></body></html>');
            setTimeout(() => { try { server.close(); } catch {} resolve(cfg); }, 300);
          } else {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            res.end('<!doctype html><html><head><meta charset="utf-8"></head><body style="font-family:Segoe UI,sans-serif;padding:30px;color:#8a1f1f"><h2>No se pudo conectar</h2><p>' + htmlEscape(t.message) + '</p><p><a href="/">Volver</a></p></body></html>');
          }
        });
        return;
      }
      res.writeHead(404); res.end();
    });
    server.listen(0, '127.0.0.1', () => { const port = server.address().port; openUrl('http://127.0.0.1:' + port + '/'); });
    setTimeout(() => { try { server.close(); } catch {} resolve(null); }, 15 * 60 * 1000);
  });
}
async function resolvePg() {
  let cfg = loadConfig();
  let reason = '';
  if (cfg && (cfg.passwordProtected || cfg.passwordEncrypted || cfg.password != null)) {
    try {
      if (cfg.passwordProtected) cfg.password = await dpapiUnprotect(cfg.passwordProtected);
      else if (typeof cfg.password === 'string' && !cfg.passwordEncrypted) { /* legacy plain */ }
      else if (cfg.passwordEncrypted) { cfg.password = undefined; reason = 'Por seguridad, ingresa una vez la contraseña de PostgreSQL para completar la configuración de SIAE.'; }
    } catch (e) { log('password decrypt failed: ' + e.message); cfg.password = undefined; reason = 'Vuelve a ingresar la contraseña de PostgreSQL para este equipo.'; }
  }
  if (cfg && cfg.password != null) {
    const t = await testPg(cfg);
    if (t.ok) { log('db config ok'); return cfg; }
    reason = t.message; log('saved db config failed: ' + reason);
  } else if (!cfg) { reason = 'Configura la conexión a PostgreSQL local.'; }
  else { reason = reason || 'Escribe la contraseña de PostgreSQL.'; }
  const defaults = cfg || { host: '127.0.0.1', port: 5432, user: 'postgres', database: 'SIAE', password: '' };
  const result = await showDbForm(defaults, reason);
  if (!result) return null;
  const toSave = { host: result.host, port: Number(result.port || 5432), user: result.user, database: result.database, passwordProtected: await dpapiProtect(result.password) };
  saveConfig(toSave);
  return result;
}
function reservePort(host, preferredPort) {
  host = host || '127.0.0.1';
  const tryListen = (p) => new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(p, host, () => { const port = s.address().port; s.close(err => err ? reject(err) : resolve(port)); });
  });
  if (preferredPort) return tryListen(preferredPort).catch(() => tryListen(0));
  return tryListen(0);
}
async function waitForHealth(url, child, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let last = '';
  while (Date.now() < deadline) {
    if (child.exitCode != null) throw new Error('El servidor local terminó antes de iniciar (código ' + child.exitCode + '). ' + last);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(3000) });
      const text = await r.text();
      let body = null; try { body = JSON.parse(text); } catch {}
      if (r.ok && body && body.service === 'SIRCE Nitro' && body.database === 'connected') return body;
      if (r.status >= 500) {
        const reason = (body && body.data && body.data.reason) || (body && body.statusMessage) || text.slice(0, 300);
        last = 'HTTP ' + r.status + '. ' + reason;
        log('health 500: ' + last);
      } else { last = 'HTTP ' + r.status; }
    } catch (e) { last = e.message; }
    await new Promise(r => setTimeout(r, 400));
  }
  throw new Error('No se pudo iniciar SIAE. ' + (last ? ('Detalle: ' + last) : 'La API no respondió a tiempo.') + '\n\nRevisa PostgreSQL (servicio activo, usuario/contraseña/base). Log: ' + logPath);
}
function startNitro(cfg, port, host) {
  const env = Object.assign({}, process.env, {
    PG_HOST: cfg.host || '127.0.0.1', PG_PORT: String(cfg.port || 5432), PG_USER: cfg.user || 'postgres', PG_PASSWORD: cfg.password == null ? '' : String(cfg.password), PG_DATABASE: cfg.database || 'SIAE',
    NUXT_DATABASE_HOST: cfg.host || '127.0.0.1', NUXT_DATABASE_PORT: String(cfg.port || 5432), NUXT_DATABASE_USER: cfg.user || 'postgres', NUXT_DATABASE_PASSWORD: cfg.password == null ? '' : String(cfg.password), NUXT_DATABASE_NAME: cfg.database || 'SIAE',
    HOST: host, NITRO_HOST: host, PORT: String(port), NITRO_PORT: String(port),
  });
  const child = spawn(process.execPath, [serverEntry], { cwd: outputDir, env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  child.stdout.on('data', d => log('[nitro] ' + String(d).trim()));
  child.stderr.on('data', d => log('[nitro-err] ' + String(d).trim()));
  child.on('exit', code => log('nitro exit ' + code));
  return child;
}
const DEFAULT_NET_KEY = 'siae-local-network-v1-2026-0001'.padEnd(64,'0').slice(0,64).replace(/[^a-f0-9]/gi,'a').toLowerCase();
function makeId() { return require('node:crypto').randomUUID(); }
function defaultNetConfig(role) {
  return { role, key: DEFAULT_NET_KEY, id: makeId(), name: os.hostname() || 'SIAE' };
}
function normalizeServerUrl(value) {
  let v = String(value || '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = 'http://' + v;
  try {
    const u = new URL(v);
    if (!/^https?:$/.test(u.protocol)) return '';
    if (!u.pathname.endsWith('/')) u.pathname += '/';
    return u.toString();
  } catch { return ''; }
}
function saveNetConfig(cfg) {
  ensureDir();
  const tmp = netPath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2));
  fs.renameSync(tmp, netPath);
}
function readNetConfig() {
  try {
    const file = fs.existsSync(netPath) ? netPath : fs.existsSync(legacyNetPath) ? legacyNetPath : null;
    if (!file) return null;
    const c = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (!c || typeof c !== 'object') return null;
    if (c.serverUrl) c.serverUrl = normalizeServerUrl(c.serverUrl);
    if (c.preferredUrl) c.preferredUrl = normalizeServerUrl(c.preferredUrl);
    if (!c.key || !/^[a-f0-9]{64}$/i.test(String(c.key))) c.key = DEFAULT_NET_KEY;
    if (!c.id || !/^[a-f0-9-]{36}$/i.test(String(c.id))) c.id = makeId();
    if (c.role && !['server', 'client', 'auto'].includes(c.role)) c.role = 'auto';
    return c;
  } catch (e) { log('readNetConfig ' + e.message); return null; }
}
async function tryServerUrl(url) {
  const u = normalizeServerUrl(url);
  if (!u) return null;
  try {
    const r = await fetch(new URL('api/health', u), { signal: AbortSignal.timeout(3000) });
    const b = await r.json().catch(() => null);
    if (r.ok && b && b.service === 'SIRCE Nitro' && b.database === 'connected') return { id: 'manual', name: new URL(u).hostname, url: u };
  } catch {}
  return null;
}
async function showMessage(title, message) {
  const script = "Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show('" + String(message).replace(/'/g, "''").slice(0, 1500) + "','" + String(title).replace(/'/g, "''") + "','OK','Information') | Out-Null; 'ok'";
  await runPowerShell(script).catch(() => {});
}
async function discoverServer(netCfg, options = {}) {
  const discovery = require(path.join(baseDir, 'desktop', 'red', 'descubrimiento.cjs'));
  const interactive = options.interactive !== false;
  const allowFallbackToLocal = options.allowFallbackToLocal === true;
  const candidates = [];
  const push = (u) => { const n = normalizeServerUrl(u); if (n && !candidates.includes(n)) candidates.push(n); };
  push(netCfg.serverUrl);
  push(netCfg.preferredUrl);
  while (true) {
    for (const u of candidates.splice(0)) {
      const ok = await tryServerUrl(u);
      if (ok) { netCfg.preferredUrl = ok.url; saveNetConfig(netCfg); return ok.url; }
    }
    const servers = await discovery.discover(netCfg.key || DEFAULT_NET_KEY, 3500).catch(() => []);
    const healthy = (await Promise.all(servers.map(async s => {
      try { const r = await fetch(new URL('api/health', s.url), { signal: AbortSignal.timeout(3000) }); const b = await r.json().catch(() => null); return (r.ok && b && b.service === 'SIRCE Nitro' && b.database === 'connected') ? { ...s, url: normalizeServerUrl(s.url) } : null; } catch { return null; }
    }))).filter(Boolean);
    const preferred = healthy.find(s => s.id === netCfg.preferred) || healthy.find(s => normalizeServerUrl(s.url) === normalizeServerUrl(netCfg.preferredUrl));
    if (preferred) { netCfg.preferred = preferred.id; netCfg.preferredUrl = preferred.url; saveNetConfig(netCfg); return preferred.url; }
    if (healthy.length === 1) { netCfg.preferred = healthy[0].id; netCfg.preferredUrl = healthy[0].url; saveNetConfig(netCfg); return healthy[0].url; }
    if (healthy.length > 1) {
      const list = healthy.map((s, i) => (i + 1) + '. ' + (s.name || 'SIAE') + ' (' + new URL(s.url).hostname + ')').join('\n');
      const choice = await runPowerShell("Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.Interaction]::InputBox('Se encontraron varios servidores SIAE. Escribe el n?mero:\n" + list.replace(/'/g, "''") + "','SIAE - Seleccionar servidor','1')").catch(() => '1');
      const idx = Math.max(1, parseInt(String(choice).trim(), 10) || 1) - 1;
      const chosen = healthy[idx] || healthy[0];
      netCfg.preferred = chosen.id; netCfg.preferredUrl = chosen.url; saveNetConfig(netCfg);
      return chosen.url;
    }
    // No server found.
    if (!interactive) {
      log('no server found (non-interactive discovery)');
      return null;
    }
    const manual = await runPowerShell("Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.Interaction]::InputBox('No se encontr? un servidor SIAE autom?ticamente.\n\nSi conoces la IP o nombre del servidor (misma red o VPN), escr?bela as?:\nhttp://192.168.1.50:3001\n\nDeja vac?o para volver a buscar.', 'SIAE - Conectar a servidor', '" + String(netCfg.preferredUrl || netCfg.serverUrl || '').replace(/'/g, "''") + "')").catch(() => '');
    const manualUrl = normalizeServerUrl(manual);
    if (manualUrl) {
      const ok = await tryServerUrl(manualUrl);
      if (ok) { netCfg.serverUrl = manualUrl; netCfg.preferredUrl = manualUrl; saveNetConfig(netCfg); return manualUrl; }
      await showMessage('SIAE', 'No se pudo conectar a ' + manualUrl + '.\n\nVerifica que el servidor SIAE est? encendido y que la red/VPN permita la conexi?n al puerto.');
      continue;
    }
    if (!allowFallbackToLocal) {
      const again = await runPowerShell("Add-Type -AssemblyName PresentationFramework; $r=[System.Windows.MessageBox]::Show('No se encontr? un servidor SIAE en la red.\n\nS?: buscar otra vez\nCancelar: salir', 'SIAE', 'YesNoCancel', 'Warning'); $r.ToString()").catch(() => 'Cancel');
      const a = String(again).trim();
      if (a === 'Yes') continue;
      return '__CANCEL__';
    }
    const again = await runPowerShell("Add-Type -AssemblyName PresentationFramework; $r=[System.Windows.MessageBox]::Show('No se encontr? un servidor SIAE en la red.\n\nS?: buscar otra vez\nNo: usar esta PC como servidor (requiere PostgreSQL local)\nCancelar: salir', 'SIAE', 'YesNoCancel', 'Warning'); $r.ToString()").catch(() => 'Cancel');
    const a = String(again).trim();
    if (a === 'Yes') continue;
    if (a === 'No') return null;
    return '__CANCEL__';
  }
}
async function main() {
  ensureDir();
  log('=== SIAE launcher start ===');
  log('baseDir=' + baseDir);
  let netCfg = readNetConfig();
  // Default mode:
  // - client config: always try remote server (no PostgreSQL needed on this PC)
  // - server config: start local server
  // - auto/first run: discover server silently; if none found start local server
  if (!netCfg) netCfg = defaultNetConfig('auto');
  if (netCfg.role === 'client') {
    log('client mode');
    const url = await discoverServer(netCfg, { interactive: true, allowFallbackToLocal: false });
    if (url === '__CANCEL__') { log('cancelled by user'); process.exit(0); }
    if (url) { openUrl(url); return; }
    // No server selected/found but client must not become server.
    await showMessage('SIAE', 'No se pudo conectar a un servidor SIAE.\n\nEsta PC est? en modo cliente (no usa PostgreSQL local).\nPide la direcci?n del servidor o vuelve a intentar cuando el servidor est? encendido.');
    process.exit(0);
  }
  if (netCfg.role !== 'server') {
    log('discovery/client-first mode role=' + netCfg.role);
    const url = await discoverServer(netCfg, { interactive: false, allowFallbackToLocal: true });
    if (url === '__CANCEL__') { log('cancelled by user'); process.exit(0); }
    if (url) {
      netCfg.role = 'client';
      saveNetConfig(netCfg);
      log('opening server ' + url);
      openUrl(url);
      return;
    }
    log('no remote server found; falling back to local server mode');
  }

  // Server mode (local DB host). Only this PC needs PostgreSQL installed/configured.
  netCfg.role = 'server';
  netCfg.key = netCfg.key || DEFAULT_NET_KEY;
  netCfg.id = netCfg.id || makeId();
  netCfg.name = netCfg.name || os.hostname() || 'SIAE';
  saveNetConfig(netCfg);

  const cfg = await resolvePg();
  if (!cfg) { log('db config cancelled'); process.exit(0); }
  const host = '0.0.0.0';
  let port;
  try { port = await reservePort('0.0.0.0', 3001); } catch { port = await reservePort('0.0.0.0', 0); }
  log('starting nitro port=' + port + ' host=' + host + ' serverMode=true');
  const child = startNitro(cfg, port, host);
  const localUrl = 'http://127.0.0.1:' + port + '/';
  try { await waitForHealth(localUrl + 'api/health', child, 60000); }
  catch (e) { log('health failed: ' + e.message); await showMessage('SIAE', String(e.message).slice(0, 1400)); try { child.kill(); } catch {} process.exit(1); }
  try {
    const discovery = require(path.join(baseDir, 'desktop', 'red', 'descubrimiento.cjs'));
    const stop = discovery.advertise({ key: netCfg.key, id: netCfg.id, name: netCfg.name || os.hostname() || 'SIAE', port: Number(port) }, err => log('[discovery] ' + (err && err.message || err)));
    log('server advertised on port ' + port);
    process.on('exit', () => { try { stop(); } catch {} });
  } catch (e) { log('advertise failed ' + e.message); }
  openUrl(localUrl);
  await new Promise((resolve) => child.on('exit', resolve));
}
main().catch(async (e) => { log('fatal ' + (e && e.stack || e)); await showMessage('SIAE', 'Error al iniciar SIAE:\n' + String(e && e.message || e).slice(0, 1200) + '\n\nLog: ' + logPath); process.exit(1); });
