// Gym Manager desktop shell: window, QR self-registration server, WhatsApp link.
const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path'), http = require('http'), os = require('os'), fs = require('fs');
const QR = require('qrcode');
const pkg = require('./package.json');

let win = null;
let cfg = { brand: { name: pkg.productName }, plans: [] };
const queued = []; // members who registered before the window was ready
let port = 0;

// Multi-gym mode: one install holds every gym under ./gyms/<id>; a shortcut opens one with --gym=<id>.
const MULTI = fs.existsSync(path.join(__dirname, 'gyms', 'list.json'));
const GYMS = MULTI ? JSON.parse(fs.readFileSync(path.join(__dirname, 'gyms', 'list.json'), 'utf8')) : [];
let gymId = null;
if (MULTI) {
  const a = process.argv.find(x => x.startsWith('--gym='));
  const id = a ? a.slice(6).replace(/[^a-z0-9]/g, '') : '';
  if (GYMS.some(g => g.id === id)) gymId = id;
  if (gymId) { app.setPath('userData', path.join(app.getPath('appData'), 'Splinx Gym Demos', gymId)); app.setAppUserModelId('com.splinx.gym.' + gymId); }
  else app.setAppUserModelId('com.splinx.gym.launcher');
} else app.setAppUserModelId(pkg.build?.appId || 'gym.demo');
const GYMDIR = MULTI && gymId ? path.join(__dirname, 'gyms', gymId) : __dirname;
const TITLE = MULTI ? (gymId ? GYMS.find(g => g.id === gymId).name + ' Manager' : 'Splinx Gym Demos') : pkg.productName;
if (!app.requestSingleInstanceLock()) app.quit();

const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };

// ---------- QR self-registration ----------
function lanUrls() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal) out.push({ name, ip: a.address });
    }
  }
  // prefer usual home / hotspot ranges
  const rank = ip => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : ip.startsWith('172.') ? 2 : 3;
  out.sort((a, b) => rank(a.ip) - rank(b.ip));
  return out.map(o => ({ name: o.name, url: `http://${o.ip}:${port}/join` }));
}

function joinPage() {
  const data = JSON.stringify({ brand: cfg.brand, plans: cfg.plans }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Join</title>
<style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#f4f5f7;color:#15181d}
header{background:var(--side);color:#fff;padding:22px 18px;text-align:center}
.logo{width:76px;height:76px;border-radius:18px;background:#fff;margin:0 auto 10px;display:grid;place-items:center;overflow:hidden;font-weight:800;font-size:26px;color:var(--c)}
.logo img{width:100%;height:100%;object-fit:contain}
h1{margin:0;font-size:22px}header p{margin:4px 0 0;opacity:.8;font-size:14px}
form{padding:18px;max-width:520px;margin:0 auto}
label{display:block;font-size:14px;color:#475467;margin-bottom:12px}
input,select,textarea{display:block;width:100%;margin-top:4px;font:inherit;font-size:16px;padding:12px;border:1px solid #d0d5dd;border-radius:12px;background:#fff;color:#15181d}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ph{display:flex;align-items:center;gap:12px;margin-bottom:14px}.ph span{width:64px;height:64px;border-radius:50%;background:#e4e7ec;display:grid;place-items:center;overflow:hidden;flex:none}.ph img{width:100%;height:100%;object-fit:cover}
.ph label{margin:0;padding:10px 14px;border:1px solid #d0d5dd;border-radius:12px;background:#fff;color:#15181d}
button{width:100%;padding:14px;border:0;border-radius:12px;background:var(--c);color:#fff;font:inherit;font-weight:700;font-size:17px;margin-top:6px}
.ok{padding:40px 20px;text-align:center;max-width:520px;margin:0 auto}.ok b{font-size:22px;display:block;margin:10px 0}
.err{color:#c01048;font-size:14px;min-height:20px}
</style></head><body><div id="root"></div>
<script>
const D=${data};const B=D.brand||{};document.documentElement.style.setProperty('--c',B.color||'#e4572e');document.documentElement.style.setProperty('--side',B.side||'#1c1917');
document.title='Join '+(B.name||'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ini=(B.name||'G').replace(/&/g,'').split(/\\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
document.getElementById('root').innerHTML='<header><div class="logo">'+(B.logo?'<img alt="" src="'+esc(B.logo)+'">':esc(ini))+'</div><h1>'+esc(B.name)+'</h1><p>Membership form</p></header>'+
'<form id="f"><div class="ph"><span id="pv">📷</span><label>Add your photo<input type="file" id="photo" accept="image/*" capture="user" hidden></label></div>'+
'<label>Full name<input name="name" required maxlength="80" autocomplete="name"></label>'+
'<label>WhatsApp number<input name="phone" required maxlength="20" inputmode="tel" placeholder="03XX XXXXXXX" autocomplete="tel"></label>'+
'<div class="two"><label>Gender<select name="gender"><option value="M">Male</option><option value="F">Female</option></select></label><label>Date of birth<input type="date" name="dob"></label></div>'+
'<label>Address / area<input name="address" maxlength="160"></label>'+
'<label>Emergency contact (name and number)<input name="emergency" maxlength="80"></label>'+
'<label>Package<select name="plan">'+(D.plans||[]).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · Rs '+Number(p.fee).toLocaleString('en-PK')+'</option>').join('')+'</select></label>'+
'<label>Your goal<select name="goal"><option>Weight loss</option><option>Muscle gain</option><option>General fitness</option><option>Cardio / stamina</option></select></label>'+
'<div class="err" id="err"></div><button>Submit</button></form>';
let photo='';
document.getElementById('photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image(),u=URL.createObjectURL(f);img.onload=()=>{const c=document.createElement('canvas'),S=200,k=Math.max(S/img.width,S/img.height);c.width=c.height=S;c.getContext('2d').drawImage(img,(S-img.width*k)/2,(S-img.height*k)/2,img.width*k,img.height*k);photo=c.toDataURL('image/jpeg',.8);document.getElementById('pv').innerHTML='<img alt="" src="'+photo+'">';URL.revokeObjectURL(u)};img.src=u};
document.getElementById('f').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;b.textContent='Sending...';
const body=Object.fromEntries(new FormData(e.target));body.photo=photo;
try{const r=await fetch('/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!j.ok)throw new Error(j.error||'Error');
document.getElementById('root').innerHTML='<header><div class="logo">'+(B.logo?'<img alt="" src="'+esc(B.logo)+'">':esc(ini))+'</div><h1>'+esc(B.name)+'</h1></header><div class="ok">✅<b>Welcome, '+esc(body.name.split(' ')[0])+'!</b>Your form has reached the front desk. Please pay your fee at the counter to start.</div>';}
catch(x){document.getElementById('err').textContent='Could not send. Please make sure you are on the gym Wi-Fi and try again.';b.disabled=false;b.textContent='Submit';}};
</script></body></html>`;
}

const recent = [];
function startServer() {
  const server = http.createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    if (req.method === 'GET' && (url === '/' || url === '/join')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(joinPage());
    }
    if (req.method === 'POST' && url === '/api/join') {
      const now = Date.now();
      while (recent.length && now - recent[0] > 10 * 60e3) recent.shift();
      if (recent.length >= 40) { res.writeHead(429, { 'Content-Type': 'application/json' }); return res.end('{"ok":false,"error":"Too many forms, try later"}'); }
      let body = '', size = 0;
      req.on('data', c => { size += c.length; if (size > 1.5e6) { req.destroy(); return; } body += c; });
      req.on('end', () => {
        let d; try { d = JSON.parse(body); } catch (e) { d = null; }
        const str = (v, n) => String(v ?? '').trim().slice(0, n);
        if (!d || !str(d.name, 80) || !str(d.phone, 20)) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end('{"ok":false,"error":"Name and number are needed"}'); }
        const m = {
          name: str(d.name, 80), phone: str(d.phone, 20), gender: d.gender === 'F' ? 'F' : 'M', dob: /^\d{4}-\d{2}-\d{2}$/.test(d.dob || '') ? d.dob : '',
          address: str(d.address, 160), emergency: str(d.emergency, 80), plan: str(d.plan, 40), goal: str(d.goal, 40),
          photo: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.photo || '') && d.photo.length < 400000 ? d.photo : ''
        };
        recent.push(now);
        if (win && !win.isDestroyed() && !win.webContents.isLoading()) send('gym:new-member', m); else queued.push(m);
        if (win && !win.isDestroyed()) { win.flashFrame(true); }
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}');
      });
      return;
    }
    res.writeHead(404); res.end();
  });
  const tryListen = p => server.listen(p, '0.0.0.0');
  server.on('error', e => { if (e.code === 'EADDRINUSE' && port !== -1) { port = -1; tryListen(0); } });
  server.on('listening', () => { port = server.address().port; });
  tryListen(8787);
}

// ---------- WhatsApp (linked device, like WhatsApp Web) ----------
let sock = null, wa = { state: 'off', me: '' }, B = null, starting = false;
const authDir = () => path.join(app.getPath('userData'), 'wa-auth');
const waStatus = () => send('wa:status', wa);
async function waStart() {
  if (starting) return; starting = true;
  try {
    B = B || await import('baileys');
    const makeWASocket = B.default?.default || B.default || B.makeWASocket;
    const { state, saveCreds } = await B.useMultiFileAuthState(authDir());
    let version; try { ({ version } = await B.fetchLatestBaileysVersion()); } catch (e) {}
    wa = { state: 'connecting', me: '' }; waStatus();
    const logger = require('pino')({ level: 'silent' });
    sock = makeWASocket({ auth: state, version, logger, browser: B.Browsers?.windows ? B.Browsers.windows('Desktop') : ['Gym Manager', 'Desktop', '1.0'], syncFullHistory: false, markOnlineOnConnect: false, generateHighQualityLinkPreview: false });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', async u => {
      if (u.qr) { wa = { state: 'qr', me: '' }; waStatus(); send('wa:qr', await QR.toDataURL(u.qr, { margin: 1, width: 300 })); }
      if (u.connection === 'open') { wa = { state: 'open', me: String(sock.user?.id || '').split(':')[0].split('@')[0] }; waStatus(); }
      if (u.connection === 'close') {
        const code = u.lastDisconnect?.error?.output?.statusCode;
        sock = null;
        if (code === B.DisconnectReason.loggedOut) { fs.rmSync(authDir(), { recursive: true, force: true }); wa = { state: 'off', me: '' }; waStatus(); }
        else if (wa.state !== 'off') { wa = { state: 'connecting', me: '' }; waStatus(); setTimeout(() => waStart(), 3000); }
      }
    });
  } catch (e) {
    wa = { state: 'error', me: '', error: String(e.message || e).slice(0, 200) }; waStatus();
  } finally { starting = false; }
}

ipcMain.handle('gym:launch', (e, id) => {
  if (!GYMS.some(g => g.id === id)) return false;
  require('child_process').spawn(process.execPath, ['--gym=' + id], { detached: true, stdio: 'ignore' }).unref();
  setTimeout(() => app.quit(), 300); return true;
});
ipcMain.handle('gym:set-config', (e, c) => { if (c && typeof c === 'object') cfg = { brand: c.brand || cfg.brand, plans: Array.isArray(c.plans) ? c.plans.slice(0, 30) : [] }; return true; });
ipcMain.handle('gym:join-info', async () => {
  const urls = lanUrls();
  const out = [];
  for (const u of urls) out.push({ ...u, qr: await QR.toDataURL(u.url, { margin: 1, width: 320 }) });
  return { urls: out, port };
});
ipcMain.handle('gym:take-queued', () => queued.splice(0));
ipcMain.handle('wa:connect', () => { if (wa.state === 'off' || wa.state === 'error') { wa.state = 'connecting'; waStart(); } return wa; });
ipcMain.handle('wa:status', () => wa);
ipcMain.handle('wa:logout', async () => { const s = sock; wa = { state: 'off', me: '' }; try { await s?.logout(); } catch (e) {} try { s?.end?.(); } catch (e) {} sock = null; fs.rmSync(authDir(), { recursive: true, force: true }); waStatus(); return wa; });
ipcMain.handle('wa:send', async (e, number, text) => {
  if (!sock || wa.state !== 'open') return { ok: false, error: 'WhatsApp is not connected' };
  const digits = String(number || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return { ok: false, error: 'Bad number' };
  try { await sock.sendMessage(digits + '@s.whatsapp.net', { text: String(text || '').slice(0, 2000) }); return { ok: true }; }
  catch (err) { return { ok: false, error: String(err.message || err).slice(0, 200) }; }
});

function create() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 900, minHeight: 600,
    title: TITLE, icon: path.join(GYMDIR, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.js') }
  });
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.loadFile(MULTI && !gymId ? path.join(__dirname, 'gyms', 'launcher.html') : path.join(GYMDIR, 'index.html'));
}
app.whenReady().then(() => {
  if (MULTI && !gymId) return create();
  startServer();
  create();
  if (fs.existsSync(authDir())) waStart();
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
