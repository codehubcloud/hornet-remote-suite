import { _electron as electron,expect as defaultExpect } from '@playwright/test';
import { mkdtemp,mkdir,rm,writeFile,rename,stat } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { dismissStartupSessions,closeTestApplication } from './session-dialog-helper.mjs';
const expect=defaultExpect.configure({timeout:30000});
await mkdir('test-results',{recursive:true});await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/external-editor-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/external-editor-fixture.cjs')).sshFixture({atomicRename:true,remoteHash:'supported'});
const original=Buffer.alloc(256*1024,65);server.files.set('/large file.txt',original);
server.files.set('/compact.txt',Buffer.from('one\r\ntwo\r\n'));
server.files.set('/binary.dat',Buffer.from([0,1,2]));
const data=await mkdtemp(join(tmpdir(),'hornet-external-ui-')),env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app,page;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(30000);await dismissStartupSessions(page,app);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.getByLabel('快速连接地址',{exact:true}).fill('tester@127.0.0.1:'+server.port);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();await page.getByLabel('名称',{exact:true}).fill('Editor fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();await page.getByRole('button',{name:'打开文件',exact:true}).click();
 // Keep real SFTP reads and writes; stub only the system-menu boundary.
 await app.evaluate(async({dialog,shell})=>{
  const cp=process.getBuiltinModule('child_process'),{EventEmitter}=process.getBuiltinModule('events'),{PassThrough}=process.getBuiltinModule('stream'),fs=process.getBuiltinModule('fs').promises;
  globalThis.__editorCalls=[];dialog.showOpenDialog=async()=>{throw new Error('Editor picker must not open');};
  if(process.platform!=='win32'){const sync=process.getBuiltinModule('fs');shell.showItemInFolder=path=>{globalThis.__editorCalls.push({op:'reveal',bytes:sync.readFileSync(path).length});sync.appendFileSync(path,'\nEDITED_LOCALLY');};}
  cp.spawn=(editor,args,options)=>{const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();let input='';child.stdin.on('data',data=>input+=data);child.stdin.on('finish',()=>{void(async()=>{try{const request=args[0]==='list'?{op:'associatedApps',path:args[1]}:args[0]==='open'?{op:'associatedOpen',path:args[1],application:args[2]}:JSON.parse(input);if(request.op==='associatedApps'){child.stdout.write(JSON.stringify({apps:[{id:'fixture-editor',name:'Fixture Editor'}]}));child.emit('close',0);return;}const before=await fs.readFile(request.path);globalThis.__editorCalls.push({editor,args,options,op:request.op,bytes:before.length});await fs.appendFile(request.path,'\nEDITED_LOCALLY');child.stdout.write('{"completed":true}\n');child.emit('close',0);}catch(error){child.emit('error',error);}})();});return child;};
 });
 const remote=page.locator('.remote-file-pane .files'),row=remote.getByRole('row').filter({hasText:'large file.txt'});
 async function openFileActions(associated=false){
  await row.click({button:'right'});
  {
   const menu=page.getByRole('menu',{name:'文件操作',exact:true});await expect(menu).toBeVisible();
   for(const name of ['下载','编辑','重命名','权限','删除'])await expect(menu.getByRole('menuitem',{name,exact:true})).toBeEnabled();
   await page.keyboard.press('Escape');await expect(menu).toHaveCount(0);
   await row.focus();await page.keyboard.press('Shift+F10');await expect(menu).toBeVisible();
   if(associated){await menu.getByRole('menuitem',{name:'打开方式',exact:true}).hover();await page.getByRole('menuitem',{name:'Fixture Editor',exact:true}).click();}else await menu.getByRole('menuitem',{name:'编辑',exact:true}).click();
  }
  await expect(page.getByRole('menuitem',{name:'用本地编辑器打开',exact:true})).toHaveCount(0);
 }
 {
  await row.click({button:'right'});await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();
  expect(await app.evaluate(()=>globalThis.__editorCalls.length)).toBe(0);
  expect(await page.evaluate(async()=>(await window.hornet.task.list()).length)).toBe(0);
  await page.keyboard.press('Escape');
 }
 const filesTab=page.locator('.workspace [data-tab-view-id]').filter({hasText:'· 文件'}).locator('button').first();
 const editor=page.locator('.editor:visible textarea'),tasks=()=>page.evaluate(async()=>(await window.hornet.task.list()).length);
 await remote.getByRole('row').filter({hasText:'binary.dat'}).dblclick();
 await expect(page.locator('.error-banner')).toContainText('FILE_BINARY');
 await page.locator('.error-banner button').click();
 await row.dblclick();await expect(editor).toBeVisible();
 expect(await editor.evaluate(el=>el.value.length)).toBe(original.length);
 // Control+End does not move the caret to the end of a textarea on macOS.
 await editor.evaluate(el=>{el.focus();el.setSelectionRange(el.value.length,el.value.length);});
 await page.keyboard.insertText(' REMOTE');
 expect(await editor.evaluate(el=>el.value.endsWith(' REMOTE'))).toBe(true);
 await filesTab.click();await openFileActions();
 await expect(page.locator('.editor textarea')).toHaveCount(1);
 await expect.poll(()=>editor.evaluate(el=>el.value.endsWith(' REMOTE'))).toBe(true);
 const saveShortcut=process.platform==='darwin'?'Meta+s':'Control+s';
 await editor.press(saveShortcut);
 const written=Buffer.concat([original,Buffer.from(' REMOTE')]);
 await expect.poll(()=>server.files.get('/large file.txt')?.equals(written)).toBe(true);
 expect(await tasks()).toBe(0);expect(await app.evaluate(()=>globalThis.__editorCalls.length)).toBe(0);
 await expect(stat(join(data,'external-edits'))).rejects.toMatchObject({code:'ENOENT'});
 await filesTab.click();
 await page.evaluate(()=>{globalThis.__prompts=[];window.confirm=message=>{globalThis.__prompts.push(message);return globalThis.__prompts.length===1;};});
 await openFileActions(true);
 const save=remote.getByRole('button',{name:'保存到远端',exact:true});
 await expect(save).toBeVisible();
 const calls=await app.evaluate(()=>globalThis.__editorCalls);expect(calls).toHaveLength(1);expect(calls[0].bytes).toBe(written.length);expect(calls[0].op).toBe('associatedOpen');
 await expect.poll(()=>server.files.get('/large file.txt')?.subarray(-15).toString()).toContain('EDITED_LOCALLY');
 expect(await page.evaluate(()=>globalThis.__prompts[0])).toContain('/large file.txt');
 const copy=await remote.locator('.filebar span[title]').filter({hasText:'large file.txt'}).getAttribute('title');
 await expect(save).toBeEnabled();
 await writeFile(copy+'.new','ATOMIC SAVE');await rename(copy+'.new',copy);
 await expect.poll(()=>page.evaluate(()=>globalThis.__prompts.length)).toBe(2);
 expect(server.files.get('/large file.txt').toString().endsWith('EDITED_LOCALLY')).toBe(true);
 await save.click();await expect.poll(()=>server.files.get('/large file.txt').toString()).toBe('ATOMIC SAVE');
 await expect(save).toBeEnabled();
 await remote.getByRole('button',{name:'结束编辑',exact:true}).click();
 await expect.poll(()=>stat(copy).then(()=>true,()=>false)).toBe(false);
 expect(await tasks()).toBe(0);
 {
  await page.locator('.workspace [data-tab-view-id] button').first().click();
  const compact=page.locator('.terminal-files .files-compact').getByRole('row').filter({hasText:'compact.txt'});
  const before=await page.evaluate(async()=>(await window.hornet.task.list()).length);
  await compact.click({button:'right'});await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();
  expect(await app.evaluate(()=>globalThis.__editorCalls.length)).toBe(1);expect(await tasks()).toBe(before);
  await page.keyboard.press('Escape');await compact.focus();await page.keyboard.press('Shift+F10');await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();await page.keyboard.press('Escape');
  await compact.dblclick();await editor.fill('one\nthree\n');await editor.press(saveShortcut);
  await expect.poll(()=>server.files.get('/compact.txt').toString()).toBe('one\r\nthree\r\n');
  await expect(page.locator('.editor:visible button')).toBeDisabled();
  server.files.set('/compact.txt',Buffer.from('another writer'));
  await editor.fill('draft');await editor.press(saveShortcut);
  await expect(page.locator('.error-banner')).toContainText('FILE_CONFLICT');
  expect(server.files.get('/compact.txt').toString()).toBe('another writer');await expect(editor).toHaveValue('draft');
  await page.locator('.error-banner button').click();await editor.fill('one\nthree\n');
  expect(await tasks()).toBe(0);
 }
 {
  await page.locator('.workspace [data-tab-view-id]').filter({hasText:'· 文件'}).locator('button').first().click();
  const directory=join(data,'local'),path=join(directory,'local file.txt');await app.evaluate(async({dialog},{directory,path})=>{const fs=process.getBuiltinModule('fs').promises;await fs.mkdir(directory);await fs.writeFile(path,'LOCAL COPY');dialog.showOpenDialog=async()=>({canceled:false,filePaths:[directory]});},{directory,path});
  const left=page.locator('.local-file-pane');await left.getByRole('button',{name:'选择本地目录',exact:true}).click();await left.getByRole('row').filter({hasText:'local file.txt'}).click({button:'right'});await page.getByRole('menuitem',{name:'打开方式',exact:true}).hover();await page.getByRole('menuitem',{name:'Fixture Editor',exact:true}).click();await expect.poll(()=>app.evaluate(()=>globalThis.__editorCalls.length)).toBe(2);expect(await app.evaluate(()=>globalThis.__editorCalls[1].op)).toBe('associatedOpen');
 }
 expect(errors).toEqual([]);
 console.log('Remote editing passed: no downloads, 256 KiB Ctrl+S, external saves, cancellation, CRLF and conflict protection.');
}catch(error){console.error('Remote editor check failed:',error);if(page)await page.screenshot({path:'test-results/external-editor-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{try{if(app)await closeTestApplication(app);}finally{await server.close();await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}}
