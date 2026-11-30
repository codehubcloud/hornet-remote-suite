import { _electron as electron,expect } from '@playwright/test';
import { mkdtemp,mkdir,rm } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { dismissStartupSessions } from './session-dialog-helper.mjs';
await mkdir('test-results',{recursive:true});await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/external-editor-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/external-editor-fixture.cjs')).sshFixture({atomicRename:true,remoteHash:'supported'});
const original=Buffer.alloc(256*1024,65);server.files.set('/large file.txt',original);
const data=await mkdtemp(join(tmpdir(),'hornet-external-ui-')),env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app,page;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(30000);await dismissStartupSessions(page);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.getByLabel('快速连接地址',{exact:true}).fill('tester@127.0.0.1:'+server.port);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();await page.getByLabel('名称',{exact:true}).fill('Editor fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();await page.getByRole('button',{name:'打开文件',exact:true}).click();
 // Keep real downloads and uploads; stub only the system-menu boundary.
 await app.evaluate(async({dialog,shell})=>{
  const cp=process.getBuiltinModule('child_process'),{EventEmitter}=process.getBuiltinModule('events'),{PassThrough}=process.getBuiltinModule('stream'),fs=process.getBuiltinModule('fs').promises;
  globalThis.__editorCalls=[];dialog.showOpenDialog=async()=>{throw new Error('Editor picker must not open');};
  if(process.platform!=='win32'){const sync=process.getBuiltinModule('fs');shell.showItemInFolder=path=>{globalThis.__editorCalls.push({op:'reveal',bytes:sync.readFileSync(path).length});sync.appendFileSync(path,'\nEDITED_LOCALLY');};}
  cp.spawn=(editor,args,options)=>{const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();let input='';child.stdin.on('data',data=>input+=data);child.stdin.on('finish',()=>{void(async()=>{try{const request=JSON.parse(input),before=await fs.readFile(request.path);globalThis.__editorCalls.push({editor,args,options,op:request.op,bytes:before.length});await fs.appendFile(request.path,'\nEDITED_LOCALLY');child.stdout.write('{"completed":true}\n');child.emit('close',0);}catch(error){child.emit('error',error);}})();});return child;};
 });
 const remote=page.locator('.remote-file-pane .files'),row=remote.getByRole('row').filter({hasText:'large file.txt'});
 async function openFileActions(){
  await row.click({button:'right'});
  if(process.platform==='linux'){
   const menu=page.getByRole('menu',{name:'文件操作',exact:true});await expect(menu).toBeVisible();
   for(const name of ['下载','编辑','重命名','权限','删除'])await expect(menu.getByRole('menuitem',{name,exact:true})).toBeEnabled();
   await page.keyboard.press('Escape');await expect(menu).toHaveCount(0);
   await row.focus();await page.keyboard.press('Shift+F10');await expect(menu).toBeVisible();
   await menu.getByRole('menuitem',{name:'编辑',exact:true}).click();
  }
  await expect(page.getByRole('menuitem',{name:'用本地编辑器打开',exact:true})).toHaveCount(0);
 }
 if(process.platform==='linux'){
  await row.click({button:'right'});await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();
  expect(await app.evaluate(()=>globalThis.__editorCalls.length)).toBe(0);
  expect(await page.evaluate(async()=>(await window.hornet.task.list()).length)).toBe(0);
  await page.keyboard.press('Escape');
 }
 await openFileActions();
 await expect(remote.getByRole('button',{name:'上传编辑内容',exact:true})).toBeVisible();expect(server.files.get('/large file.txt')).toEqual(original);
 const calls=await app.evaluate(()=>globalThis.__editorCalls);expect(calls).toHaveLength(1);expect(calls[0].bytes).toBe(original.length);if(process.platform==='win32'){expect(calls[0].editor).toMatch(/NativeHost\.exe$/);expect(calls[0].op).toBe('fileMenu');expect(calls[0].args).toHaveLength(0);expect(calls[0].options.shell).toBe(false);}else expect(calls[0].op).toBe('reveal');
 await remote.getByRole('button',{name:'上传编辑内容',exact:true}).click();const conflict=page.getByRole('dialog',{name:'目标文件已存在',exact:true});await expect(conflict).toBeVisible();await conflict.getByLabel('操作',{exact:true}).selectOption('replace');await conflict.getByRole('button',{name:'确定',exact:true}).click();
 await expect.poll(()=>server.files.get('/large file.txt')?.subarray(-15).toString(),{timeout:30000}).toContain('EDITED_LOCALLY');
 await expect.poll(()=>page.evaluate(async()=>(await window.hornet.task.list()).every(task=>task.state==='succeeded'))).toBe(true);
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);window.showInactive();}});await page.screenshot({path:'test-results/external-editor.png'});
 await remote.getByRole('button',{name:'结束编辑',exact:true}).click();await expect(remote.getByRole('button',{name:'上传编辑内容',exact:true})).toHaveCount(0);expect(errors).toEqual([]);
 await openFileActions();await expect(remote.getByRole('button',{name:'上传编辑内容',exact:true})).toBeVisible();expect(await app.evaluate(()=>globalThis.__editorCalls.length)).toBe(2);await remote.getByRole('button',{name:'结束编辑',exact:true}).click();expect(errors).toEqual([]);
 if(process.platform==='linux'){
  await page.locator('.workspace [data-tab-view-id] button').first().click();
  const compact=page.locator('.terminal-files .files-compact').getByRole('row').filter({hasText:'large file.txt'});
  const before=await page.evaluate(async()=>(await window.hornet.task.list()).length);
  await compact.click({button:'right'});await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();
  expect(await app.evaluate(()=>globalThis.__editorCalls.length)).toBe(2);expect(await page.evaluate(async()=>(await window.hornet.task.list()).length)).toBe(before);
  await page.keyboard.press('Escape');await compact.focus();await page.keyboard.press('Shift+F10');await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();await page.keyboard.press('Escape');
 }
 console.log('System file actions passed: direct file right-click without editor picker, verified 256 KiB download, system helper arguments, conflict-reviewed upload and finished editing.');
}catch(error){if(page)await page.screenshot({path:'test-results/external-editor-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await server.close();await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
