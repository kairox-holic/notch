'use strict';

// Builds a portable app folder and an NSIS installer without extra npm packages.
// Run: npm run build:win

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const APP_DIR = path.join(DIST, 'Notch-win32-x64');
const BUILD_DIR = path.join(ROOT, 'build');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function log(msg) { console.log('[build] ' + msg); }

function rmrf(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

function copyDir(src, dst, filter) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dst, entry.name);
    if (filter && !filter(from, entry)) continue;
    if (entry.isDirectory()) copyDir(from, to, filter);
    else fs.copyFileSync(from, to);
  }
}

function findMakensis() {
  const candidates = [];
  if (process.env.MAKENSIS) candidates.push(process.env.MAKENSIS);
  candidates.push('C:\\Program Files (x86)\\NSIS\\makensis.exe');
  candidates.push('C:\\Program Files\\NSIS\\makensis.exe');
  const cache = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache');
  if (fs.existsSync(cache)) {
    for (const name of fs.readdirSync(cache)) {
      if (!name.startsWith('nsis-')) continue;
      const dir = path.join(cache, name);
      const sub = fs.readdirSync(dir).find((d) => fs.existsSync(path.join(dir, d, 'makensis.exe')));
      if (sub) candidates.push(path.join(dir, sub, 'makensis.exe'));
    }
  }
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function ensureIcon() {
  const ico = path.join(BUILD_DIR, 'icon.ico');
  if (fs.existsSync(ico)) return ico;
  const script = path.join(__dirname, 'make-ico.ps1');
  const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script], { stdio: 'inherit' });
  if (r.status !== 0 || !fs.existsSync(ico)) throw new Error('Could not create build/icon.ico');
  return ico;
}

function buildApp() {
  log('Preparing app folder');
  rmrf(APP_DIR);
  fs.mkdirSync(DIST, { recursive: true });

  const electronExe = require('electron');
  const electronDist = path.dirname(electronExe);
  fs.cpSync(electronDist, APP_DIR, { recursive: true });

  // Electron's default app and unused locale files only add size.
  rmrf(path.join(APP_DIR, 'resources', 'default_app.asar'));
  const locales = path.join(APP_DIR, 'locales');
  if (fs.existsSync(locales)) {
    for (const name of fs.readdirSync(locales)) {
      if (name !== 'en-US.pak') fs.rmSync(path.join(locales, name), { force: true });
    }
  }
  fs.renameSync(path.join(APP_DIR, 'electron.exe'), path.join(APP_DIR, 'Notch.exe'));

  const appRoot = path.join(APP_DIR, 'resources', 'app');
  fs.mkdirSync(appRoot, { recursive: true });
  const appPkg = {
    name: pkg.name,
    productName: pkg.productName,
    version: pkg.version,
    description: pkg.description,
    main: pkg.main,
    author: pkg.author,
    license: pkg.license,
    dependencies: pkg.dependencies
  };
  fs.writeFileSync(path.join(appRoot, 'package.json'), JSON.stringify(appPkg, null, 2) + '\n');

  log('Copying app files');
  copyDir(path.join(ROOT, 'src'), path.join(appRoot, 'src'));
  copyDir(path.join(ROOT, 'assets'), path.join(appRoot, 'assets'), (_from, entry) => /\.(png|ico)$/i.test(entry.name));
  copyDir(path.join(ROOT, 'helper', 'publish'), path.join(appRoot, 'helper', 'publish'));
  for (const name of ['media-bridge.ps1', 'clipboard-bridge.ps1']) {
    fs.copyFileSync(path.join(ROOT, 'helper', name), path.join(appRoot, 'helper', name));
  }
  copyDir(path.join(ROOT, 'node_modules', 'adm-zip'), path.join(appRoot, 'node_modules', 'adm-zip'));
  log('App folder ready: ' + APP_DIR);
}

function buildInstaller() {
  const icon = ensureIcon();
  const makensis = findMakensis();
  if (!makensis) {
    log('NSIS not found. Set MAKENSIS to makensis.exe to build the installer.');
    return null;
  }
  const outFile = path.join(DIST, 'Notch-Setup-' + pkg.version + '.exe');
  rmrf(outFile);
  const nsiPath = path.join(BUILD_DIR, 'installer.nsi');
  const nsi = `
Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
Name "${pkg.productName}"
Caption "${pkg.productName} Setup"
OutFile "${outFile}"
InstallDir "$LOCALAPPDATA\\Programs\\${pkg.productName}"
InstallDirRegKey HKCU "Software\\${pkg.productName}" "InstallDir"
RequestExecutionLevel user
Icon "${icon}"
UninstallIcon "${icon}"
BrandingText "${pkg.productName} ${pkg.version}"

!include "MUI2.nsh"
!define MUI_ICON "${icon}"
!define MUI_UNICON "${icon}"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\\${pkg.productName}.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Start ${pkg.productName}"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Section "Install"
  SetOutPath "$INSTDIR"
  File /r "${APP_DIR}\\*.*"
  CreateShortcut "$DESKTOP\\${pkg.productName}.lnk" "$INSTDIR\\${pkg.productName}.exe"
  CreateShortcut "$SMPROGRAMS\\${pkg.productName}.lnk" "$INSTDIR\\${pkg.productName}.exe"
  WriteUninstaller "$INSTDIR\\Uninstall.exe"
  WriteRegStr HKCU "Software\\${pkg.productName}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "DisplayName" "${pkg.productName}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "DisplayVersion" "${pkg.version}"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "Publisher" "kairox-holic"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "DisplayIcon" "$INSTDIR\\${pkg.productName}.exe"
  WriteRegStr HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "UninstallString" "$INSTDIR\\Uninstall.exe"
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "NoModify" 1
  WriteRegDWORD HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\\${pkg.productName}.lnk"
  Delete "$SMPROGRAMS\\${pkg.productName}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\\${pkg.productName}"
  DeleteRegKey HKCU "Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\${pkg.productName}"
SectionEnd
`;
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  fs.writeFileSync(nsiPath, nsi);
  log('Running NSIS');
  const r = spawnSync(makensis, ['/V2', nsiPath], { stdio: 'inherit', cwd: ROOT });
  if (r.status !== 0) throw new Error('NSIS failed with code ' + r.status);
  log('Installer ready: ' + outFile);
  return outFile;
}

buildApp();
buildInstaller();
log('Done');
