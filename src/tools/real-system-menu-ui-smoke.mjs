import { _electron as electron,expect } from '@playwright/test';
import { mkdtemp,mkdir,rm,unlink,realpath } from 'node:fs/promises';
import { join,resolve,relative,isAbsolute } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import {dismissStartupSessions,closeTestApplication} from './session-dialog-helper.mjs';
await mkdir('test-results',{recursive:true});await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/external-editor-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/external-editor-fixture.cjs')).sshFixture({atomicRename:true,remoteHash:'supported'});
const original=Buffer.alloc(256*1024,0);server.files.set('/el2.bin',original);
const data=await mkdtemp(join(tmpdir(),'hornet-external-ui-')),env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app,page;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(30000);await dismissStartupSessions(page,app);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.getByLabel('快速连接地址',{exact:true}).fill('tester@127.0.0.1:'+server.port);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();await page.getByLabel('名称',{exact:true}).fill('Editor fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();await page.getByRole('button',{name:'打开文件',exact:true}).click();
 await app.evaluate(async()=>{
 const cp=process.getBuiltinModule('child_process'),original=cp.spawn;globalThis.__realMenu={};
 cp.spawn=(...args)=>{const child=original(...args);const record={path:args[0],pid:child.pid,out:'',error:'',code:null};const end=child.stdin.end.bind(child.stdin);child.stdin.end=(input,...rest)=>{try{if(JSON.parse(input).op==='fileMenu')globalThis.__realMenu=record;}catch{}return end(input,...rest);};child.stdout?.on('data',data=>record.out+=data);child.on('error',e=>record.error=e.message);child.on('close',code=>record.code=code);return child;};
 });
 const remote=page.locator('.remote-file-pane .files'),row=remote.getByRole('row').filter({hasText:'el2.bin'});
 const {execFileSync}=await import('node:child_process');
 let previousPid=0;
 for(let attempt=0;attempt<2;attempt++){
  if(attempt){const path=await page.evaluate(async()=>(await window.hornet.task.list()).find(task=>task.direction==='download'&&task.name==='el2.bin').localPath),inside=relative(await realpath(data),await realpath(path));if(inside==='..'||inside.startsWith('..\\')||inside.startsWith('../')||isAbsolute(inside))throw new Error('Cache fixture outside temporary user data');await unlink(path);}
  await row.click({button:'right'});await page.getByRole('menuitem',{name:'打开方式',exact:true}).hover();await page.getByRole('menuitem',{name:'用本地编辑器打开',exact:true}).click();await expect.poll(()=>app.evaluate(()=>globalThis.__realMenu.pid)).toBeGreaterThan(0);await expect.poll(()=>app.evaluate(()=>globalThis.__realMenu.pid)).not.toBe(previousPid);
  const captured=await app.evaluate(()=>globalThis.__realMenu);if(!captured.pid)throw new Error('Native helper did not start');previousPid=captured.pid;
  try{execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',resolve('tools/system-file-menu-smoke.ps1'),'-AttachProcessId',String(captured.pid)],{stdio:'inherit',windowsHide:true});}finally{console.log('Native response: '+JSON.stringify(await app.evaluate(()=>globalThis.__realMenu)));}
  await expect(remote.getByRole('button',{name:'上传编辑内容',exact:true})).toHaveCount(1);await expect(page.locator('.error-banner')).toHaveCount(0);
 }
 console.log('Real binary file menu through application UI passed, including re-download after cached file deletion.');
}catch(error){if(page)await page.screenshot({path:'test-results/external-editor-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await closeTestApplication(app);await server.close();await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
