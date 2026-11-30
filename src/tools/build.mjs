import { build } from 'esbuild';
import './prepare-native.mjs';
import { build as viteBuild } from 'vite';
import { mkdir, writeFile, readFile,copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
const release = process.argv.includes('--release');
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
await mkdir('dist', { recursive: true });
await copyFile('build/icons/icon.png','dist/icon.png');
await copyFile('build/icons/icon.ico','dist/icon.ico');
if(process.platform==='win32')execFileSync(join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319','csc.exe'),['/nologo','/target:exe','/win32icon:'+resolve('build/icons/icon.ico'),'/out:'+resolve('dist/NativeHost.exe'),'/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll','/reference:Microsoft.CSharp.dll',resolve('services/native/NativeHost.cs'),resolve('services/native/XServerHost.cs'),resolve('services/native/ShellFileMenu.cs'),resolve('services/native/ShellAssociations.cs')],{stdio:'inherit',windowsHide:true});
if(process.platform==='linux'){const flags=execFileSync('pkg-config',['--cflags','--libs','gio-unix-2.0'],{encoding:'utf8'}).trim().split(/\s+/);execFileSync('cc',['services/native/AssociatedApps.c','-o','dist/AssociatedApps',...flags],{stdio:'inherit'});}
if(process.platform==='darwin')execFileSync('clang',['services/native/AssociatedApps.m','-mmacosx-version-min=12.0','-framework','AppKit','-framework','Foundation','-o','dist/AssociatedApps'],{stdio:'inherit'});
await build({ entryPoints: { main: 'apps/desktop/main/index.ts', preload: 'apps/desktop/preload/index.ts', host: 'services/protocol-host/index.ts' }, outdir: 'dist', outExtension: { '.js': '.cjs' }, bundle: true, platform: 'node', format: 'cjs', target: 'node22', sourcemap: !release, minify: release, external: ['electron', 'ssh2', 'node-pty', 'serialport'] });
await viteBuild({ root: 'apps/desktop/renderer', base: './', define: { __APP_VERSION__: JSON.stringify(version) }, build: { outDir: '../../../dist/renderer', emptyOutDir: true, sourcemap: false } });
await writeFile('dist/schema.sql', (await readFile('packages/storage/schema.sql','utf8')).replace(/\r\n/g,'\n'));
console.log('Built desktop, sandboxed preload and protocol host.');
