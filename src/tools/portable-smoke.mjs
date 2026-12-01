import {_electron as electron,expect as baseExpect} from '@playwright/test';
import {readFile,mkdir,mkdtemp,rename,readdir,stat,writeFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {resolve,join,relative,isAbsolute} from 'node:path';
import {dismissStartupSessions,presentTestApplication,closeTestApplication} from './session-dialog-helper.mjs';
const require=createRequire(import.meta.url),expect=baseExpect.configure({timeout:30000});
if(process.platform!=='win32')throw Error('Run the Windows portable smoke test on Windows.');
const zip=resolve(process.argv[2]??''),name=zip.split(/[\\/]/).at(-1).replace(/\.zip$/,'');
if(!/^Hornet-Remote-Suite-\d+\.\d+\.\d+-windows-x64-portable$/.test(name))throw Error('Pass the portable ZIP path.');
const cache=resolve('.cache/portable-'+name.split('-')[3].replaceAll('.',''));await mkdir(cache,{recursive:true});const scratch=await mkdtemp(join(cache,'verification-'));
const {getPath7za}=require('app-builder-lib/out/toolsets/7zip');execFileSync(await getPath7za(),['x',zip,'-o'+scratch,'-y'],{stdio:'pipe',windowsHide:true});
let folder=join(scratch,name),app;
const env={...process.env,HORNET_SMOKE:'1'};delete env.HORNET_USER_DATA;delete env.ELECTRON_RUN_AS_NODE;
const probeArgs=['--portable-probe=中文 空格','--portable-quote=one"two'];
async function hash(file){const value=createHash('sha256');for await(const chunk of createReadStream(file))value.update(chunk);return value.digest('hex');}
const manifest=JSON.parse(await readFile(join(folder,'portable-build.json'),'utf8'));
expect(await readdir(join(folder,'data'))).toEqual([]);expect(await hash(join(folder,'app/resources/app.asar'))).toBe(manifest.appAsarSha256);
expect(await hash(join(folder,'Hornet Remote Suite Portable.exe'))).toBe(manifest.launcherSha256);
// Playwright's Windows shell wrapper does not escape trailing backslashes.
// Verify those cases separately with the native Windows argument parser.
console.log(execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',resolve('tools/portable-arguments.ps1'),'-Launcher',join(folder,'Hornet Remote Suite Portable.exe')],{encoding:'utf8',windowsHide:true}).trim());
const registry=()=>execFileSync('powershell.exe',['-NoProfile','-Command',"$paths=@('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*'); Get-ItemProperty -Path $paths -ErrorAction SilentlyContinue | Where-Object DisplayName -Like '*Hornet Remote Suite*' | Select-Object PSPath,DisplayName,InstallLocation,UninstallString | ConvertTo-Json -Compress"],{encoding:'utf8',windowsHide:true});
const priorRegistry=registry();
const elevated=()=>execFileSync('whoami.exe',['/groups'],{encoding:'utf8',windowsHide:true}).includes('S-1-16-12288');
const parentElevated=elevated();
async function launch(){
 app=await electron.launch({executablePath:join(folder,'Hornet Remote Suite Portable.exe'),args:probeArgs,cwd:scratch,env,timeout:60000});
 const page=await app.firstWindow();page.setDefaultTimeout(30000);await presentTestApplication(app);
 await app.evaluate(({net})=>{const fetch=net.fetch.bind(net);net.fetch=(url,options)=>String(url).startsWith('https://api.github.com/repos/codehubcloud/hornet-remote-suite-release/')?Promise.reject(Error('Offline update fixture')):fetch(url,options);});
 const info=await app.evaluate(({app})=>({packaged:app.isPackaged,version:app.getVersion(),data:app.getPath('userData'),args:process.argv}));
 expect(info.packaged).toBe(true);expect(info.version).toBe(manifest.version);expect(resolve(info.data)).toBe(resolve(folder,'data'));
 for(const argument of probeArgs)expect(info.args).toContain(argument);
 expect(await app.evaluate(()=>process.getBuiltinModule('child_process').execFileSync('whoami.exe',['/groups'],{encoding:'utf8',windowsHide:true}).includes('S-1-16-12288'))).toBe(parentElevated);
 return page;
}
async function closeNormally(){
 const closed=app.waitForEvent('close',{timeout:20000});
 await app.evaluate(({dialog,BrowserWindow})=>{dialog.showMessageBox=async()=>({response:0,checkboxChecked:false});BrowserWindow.getAllWindows()[0].close();});
 await closed;app=undefined;
}
try{
 let page=await launch();await dismissStartupSessions(page,app);
 const profile={profileId:randomUUID(),name:'Portable persistence fixture',host:'127.0.0.1',port:2222,username:'portable-test',group:'Portable',authType:'password',revision:0};
 await page.evaluate(profile=>window.hornet.profiles.save(profile,0),profile);
 await expect.poll(()=>page.evaluate(()=>window.hornet.profiles.list())).toEqual([expect.objectContaining({profileId:profile.profileId,name:profile.name})]);
 expect((await stat(join(folder,'data/data/hornet.db'))).isFile()).toBe(true);
 await closeNormally();
 const moved=join(scratch,'移动后的 便携目录');
 // Verify both directory-move targets remain inside this owned scratch root.
 for(const target of [folder,moved]){const value=relative(scratch,resolve(target));if(!value||value.startsWith('..')||isAbsolute(value))throw Error('Invalid portable relocation target.');}
 for(let attempt=0;;attempt++){try{await rename(folder,moved);break;}catch(error){if(!['EPERM','EBUSY'].includes(error.code)||attempt>=20)throw error;await new Promise(resolve=>setTimeout(resolve,250));}}
 folder=moved;page=await launch();await expect(page.locator('.app-shell')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>window.hornet.profiles.list())).toEqual([expect.objectContaining({profileId:profile.profileId,name:profile.name})]);
 expect(await hash(join(folder,'app/resources/app.asar'))).toBe(manifest.appAsarSha256);
 await closeNormally();expect(registry()).toBe(priorRegistry);
 const result={version:manifest.version,zipSha256:await hash(zip),defaultDataDirectory:true,relocationRetainsProfile:true,unicodeAndQuotedArguments:true,unchangedApplicationArchive:true,unchangedInstallRegistration:true,elevationRequested:false,parentElevated,verifiedFolder:folder};
 await writeFile(join(scratch,'verification.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}catch(error){console.error('Portable smoke failed:',error);throw error;}
finally{if(app)await closeTestApplication(app);}
