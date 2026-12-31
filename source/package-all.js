// Builds ONE Windows installer holding all gyms. Usage: node package-all.js gyms.built.json app/index.html <outDir>
const fs = require('fs'), path = require('path'), { execSync, execFileSync } = require('child_process');
const [gymsFile, appHtml, outDir] = process.argv.slice(2);
const gyms = JSON.parse(fs.readFileSync(gymsFile, 'utf8'));
const html = fs.readFileSync(appHtml, 'utf8');
const BUILD = path.join(__dirname, 'build'), work = path.join(BUILD, 'work', 'all');
fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(path.join(work, 'gyms'), { recursive: true });
const list = [];
for (const g of gyms) {
  const d = path.join(work, 'gyms', g.id); fs.mkdirSync(d);
  const brand = { id: g.id, name: g.name, short: g.short, initials: g.initials, tagline: g.tagline, color: g.color, side: g.side, phone: g.phone, address: g.address, logo: 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, g.logo)).toString('base64') };
  fs.writeFileSync(path.join(d, 'index.html'), html.replace(/\/\*BRAND_START\*\/[\s\S]*?\/\*BRAND_END\*\//, '/*BRAND_START*/\nwindow.BRAND = ' + JSON.stringify(brand).replace(/</g, '\\u003c') + ';\n/*BRAND_END*/'));
  fs.copyFileSync(path.join(__dirname, g.icon), path.join(d, 'icon.png'));
  fs.copyFileSync(path.join(__dirname, g.ico), path.join(d, 'icon.ico'));
  list.push({ id: g.id, name: g.name, folder: g.folder, icon: 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, g.icon)).toString('base64') });
}
fs.writeFileSync(path.join(work, 'gyms', 'list.json'), JSON.stringify(list.map(({ id, name }) => ({ id, name }))));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
fs.writeFileSync(path.join(work, 'gyms', 'launcher.html'), `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Splinx Gym Demos</title><style>
body{margin:0;min-height:100vh;background:radial-gradient(120% 90% at 50% 0%,#101a33,#03050b 60%);color:#fff;font:15px/1.4 "Segoe UI Variable","Segoe UI",system-ui,sans-serif;display:grid;place-items:center}
main{padding:40px;width:min(1000px,100%)}h1{font-size:30px;margin:0 0 6px;font-weight:700}p{color:#9aa3b5;margin:0 0 28px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:16px}
button{all:unset;cursor:pointer;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:18px;text-align:center;transition:transform .2s,background .2s}
button:hover{transform:translateY(-3px);background:rgba(255,255,255,.1)}button:focus-visible{outline:2px solid #7dd3fc}
img{width:84px;height:84px;border-radius:20px;display:block;margin:0 auto 12px;background:#fff;object-fit:contain}
b{font-size:14px;font-weight:600}</style></head><body><main><h1>Gym demos</h1><p>Choose a gym to open its software.</p><div class="g">
${list.map(g => `<button data-id="${esc(g.id)}"><img alt="" src="${g.icon}"><b>${esc(g.name)}</b></button>`).join('')}
</div></main><script>document.querySelectorAll('button').forEach(b=>b.onclick=()=>window.gymApi.launch(b.dataset.id));</script></body></html>`);
for (const f of ['main.js', 'preload.js']) fs.copyFileSync(path.join(BUILD, 'tpl', f), path.join(work, f));
fs.cpSync(path.join(BUILD, 'runtime', 'node_modules'), path.join(work, 'node_modules'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'logos/splinx-icon.png'), path.join(work, 'icon.png'));
fs.copyFileSync(path.join(__dirname, 'logos/splinx.ico'), path.join(work, 'icon.ico'));
const productName = 'Splinx Gym Demos';
fs.writeFileSync(path.join(work, 'package.json'), JSON.stringify({
  name: 'splinx-gym-demos', version: '1.3.0', main: 'main.js', productName, description: 'Gym management demos', author: 'Splinx Studio',
  dependencies: require(path.join(BUILD, 'runtime', 'package.json')).dependencies,
  build: { appId: 'com.splinx.gym.all', productName, directories: { output: path.join(BUILD, 'out', 'all') }, files: ['**/*'], asar: false, npmRebuild: false,
    electronVersion: require(path.join(BUILD, 'node_modules/electron/package.json')).version,
    win: { target: [{ target: 'dir', arch: ['x64'] }], signAndEditExecutable: true, signExecutable: false, icon: 'icon.ico' } }
}, null, 2));
execSync(`"${path.join(BUILD, 'node_modules/.bin/electron-builder')}" --win --x64 --dir --projectDir "${work}"`, { stdio: 'inherit', env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' } });
const src = path.join(BUILD, 'out', 'all', 'win-unpacked'), EXE = productName + '.exe';
const q = s => s.replace(/"/g, "'");
const nsi = `Unicode true
!include "MUI2.nsh"
Name "${productName}"
OutFile "${path.join(outDir, 'Install all gym demos.exe')}"
InstallDir "$LOCALAPPDATA\\Programs\\${productName}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "${path.join(__dirname, 'logos/splinx.ico')}"
!define MUI_UNICON "${path.join(__dirname, 'logos/splinx.ico')}"
!define MUI_COMPONENTSPAGE_TEXT_TOP "Tick the gyms to put on this computer. Each one gets its own desktop icon."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Open the gym list"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section "-Core"
  SectionIn RO
  SetOutPath "$INSTDIR"
  File /r "${src}\\*.*"
  WriteUninstaller "$INSTDIR\\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\\${productName}"
  CreateShortCut "$SMPROGRAMS\\${productName}\\All gyms.lnk" "$INSTDIR\\${EXE}"
  CreateShortCut "$SMPROGRAMS\\${productName}\\Uninstall.lnk" "$INSTDIR\\Uninstall.exe"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${productName}" "DisplayName" "${productName}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${productName}" "UninstallString" "$INSTDIR\\Uninstall.exe"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${productName}" "Publisher" "Splinx Studio"
SectionEnd
${gyms.map(g => `Section "${q(g.name)}"
  CreateShortCut "$DESKTOP\\${q(g.name)} Manager.lnk" "$INSTDIR\\${EXE}" "--gym=${g.id}" "$INSTDIR\\resources\\app\\gyms\\${g.id}\\icon.ico"
  CreateShortCut "$SMPROGRAMS\\${productName}\\${q(g.name)} Manager.lnk" "$INSTDIR\\${EXE}" "--gym=${g.id}" "$INSTDIR\\resources\\app\\gyms\\${g.id}\\icon.ico"
SectionEnd`).join('\n')}
Section "Uninstall"
${gyms.map(g => `  Delete "$DESKTOP\\${q(g.name)} Manager.lnk"`).join('\n')}
  RMDir /r "$SMPROGRAMS\\${productName}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${productName}"
SectionEnd
`;
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(BUILD, 'all.nsi'), nsi);
const NS = '/root/.cache/electron-builder/nsis-3.0.4.1/nsis-3.0.4.1-1mx3n';
execFileSync(NS + '/linux/makensis', ['-V2', path.join(BUILD, 'all.nsi')], { stdio: 'inherit', env: { ...process.env, NSISDIR: NS } });
console.log('OK all');
