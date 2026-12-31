// Usage: node package.js <gymsJson> <appHtml> <outRoot>
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const [gymsFile, appHtml, outRoot] = process.argv.slice(2);
const gyms = JSON.parse(fs.readFileSync(gymsFile, 'utf8'));
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const html = fs.readFileSync(appHtml, 'utf8');
const BUILD = path.join(__dirname, 'build');
for (const g of gyms) {
  if (only && !only.includes(g.id)) continue;
  const work = path.join(BUILD, 'work', g.id);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const brand = { id: g.id, name: g.name, tagline: g.tagline, color: g.color, logo: '', phone: g.phone, address: g.address, logoDark: !!g.logoDark };
  if (g.logo) brand.logo = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, g.logo)).toString('base64');
  const page = html.replace(/\/\*BRAND_START\*\/[\s\S]*?\/\*BRAND_END\*\//, '/*BRAND_START*/\nwindow.BRAND = ' + JSON.stringify(brand) + ';\n/*BRAND_END*/');
  fs.writeFileSync(path.join(work, 'index.html'), page);
  fs.copyFileSync(path.join(BUILD, 'tpl', 'main.js'), path.join(work, 'main.js'));
  fs.copyFileSync(path.join(BUILD, 'tpl', 'preload.js'), path.join(work, 'preload.js'));
  fs.cpSync(path.join(BUILD, 'runtime', 'node_modules'), path.join(work, 'node_modules'), { recursive: true });
  if (g.icon) fs.copyFileSync(path.join(__dirname, g.icon), path.join(work, 'icon.png'));
  if (g.ico) fs.copyFileSync(path.join(__dirname, g.ico), path.join(work, 'icon.ico'));
  const productName = g.name + ' Manager';
  const pkg = {
    name: 'gym-' + g.id, version: '1.1.0', main: 'main.js', dependencies: require(path.join(BUILD, 'runtime', 'package.json')).dependencies, productName, description: g.name + ' gym management (demo)', author: 'Splinx Studio',
    build: {
      appId: 'com.splinx.gym.' + g.id, productName, directories: { output: path.join(BUILD, 'out', g.id) },
      files: ['index.html', 'main.js', 'preload.js', 'icon.png', 'package.json', 'node_modules/**/*'], asar: false, npmRebuild: false,
      electronVersion: require(path.join(BUILD, 'node_modules/electron/package.json')).version,
      win: { target: [{ target: 'dir', arch: ['x64'] }], signAndEditExecutable: true, signExecutable: false, icon: 'icon.ico' },
      nsis: { oneClick: false, perMachine: false, allowToChangeInstallationDirectory: true, createDesktopShortcut: true, createStartMenuShortcut: true, shortcutName: productName, artifactName: g.name.replace(/[^A-Za-z0-9]+/g, '-') + '-Setup.${ext}', include: undefined },
      compression: 'normal'
    }
  };
  fs.writeFileSync(path.join(work, 'package.json'), JSON.stringify(pkg, null, 2));
  execSync(`"${path.join(BUILD, 'node_modules/.bin/electron-builder')}" --win --x64 --dir --projectDir "${work}"`, { stdio: 'inherit', env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' } });
  const outDir = path.join(outRoot, g.folder || g.name);
  fs.mkdirSync(outDir, { recursive: true });
  if (process.env.NOINST) { console.log('DIRONLY'); continue; }
  const NS = '/root/.cache/electron-builder/nsis-3.0.4.1/nsis-3.0.4.1-1mx3n';
  const setup = path.join(outDir, 'Install ' + g.name + '.exe');
  const args = ['-V2', `-DPRODUCT=${productName}`, `-DEXE=${productName}.exe`, `-DSRC=${path.join(BUILD, 'out', g.id, 'win-unpacked')}`, `-DOUTFILE=${setup}`, `-DICON=${path.join(__dirname, g.ico)}`, path.join(BUILD, 'tpl', 'installer.nsi')];
  require('child_process').execFileSync(NS + '/linux/makensis', args, { stdio: 'inherit', env: { ...process.env, NSISDIR: NS } });
  console.log('OK', g.id, outDir);
}
