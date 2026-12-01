import {_electron as electron,expect as defaultExpect} from '@playwright/test';
import {mkdtemp,mkdir,writeFile,readFile,stat,rm} from 'node:fs/promises';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {dismissStartupSessions,closeTestApplication} from './session-dialog-helper.mjs';
const expect=defaultExpect.configure({timeout:30000});
await mkdir('test-results',{recursive:true});await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/folder-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/folder-fixture.cjs')).sshFixture({atomicRename:true,remoteHash:'supported'});
for(const path of ['/bundle 中文','/bundle 中文/nested','/bundle 中文/empty'])server.directories.add(path);
server.files.set('/bundle 中文/nested/file.txt',Buffer.from('REMOTE FOLDER'));
const data=await mkdtemp(join(tmpdir(),'hornet-folder-ui-')),compactTarget=join(data,'compact'),workspaceTarget=join(data,'workspace'),source=join(data,'source');
for(const path of [compactTarget,workspaceTarget,join(source,'upload bundle','nested'),join(source,'upload bundle','empty')])await mkdir(path,{recursive:true});
await writeFile(join(source,'upload bundle','nested','file.txt'),'LOCAL FOLDER');
const env={...process.env,HORNET_USER_DATA:join(data,'user-data'),HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;let app,page;
async function choose(path){await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},path);}
async function contents(path){try{return await readFile(path,'utf8');}catch{return '';}}
try{
 app=await electron.launch({args:process.platform==='linux'?['--no-sandbox','.']:['.'],env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(30000);await dismissStartupSessions(page,app);const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.getByLabel('快速连接地址',{exact:true}).fill('tester@127.0.0.1:'+server.port);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();await page.getByLabel('名称',{exact:true}).fill('Folder fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();
 const preview=page.getByRole('dialog',{name:'目录传输预览',exact:true});
 const compact=page.locator('.files-compact'),folder=compact.getByRole('row').filter({hasText:'bundle 中文'});await choose(compactTarget);
 await folder.click({button:'right'});await page.getByRole('menuitem',{name:'下载目录',exact:true}).click();await expect(preview).toContainText('bundle 中文/nested/file.txt');await expect(preview).toContainText('bundle 中文/empty');await preview.getByRole('button',{name:'关闭预览',exact:true}).click();expect(await contents(join(compactTarget,'bundle 中文','nested','file.txt'))).toBe('');
 await folder.click({button:'right'});await page.getByRole('menuitem',{name:'下载目录',exact:true}).click();await preview.getByRole('button',{name:'执行补齐传输',exact:true}).click();await expect.poll(()=>contents(join(compactTarget,'bundle 中文','nested','file.txt'))).toBe('REMOTE FOLDER');expect((await stat(join(compactTarget,'bundle 中文','empty'))).isDirectory()).toBe(true);
 await page.getByRole('button',{name:'打开文件',exact:true}).click();await choose(workspaceTarget);
 const right=page.locator('.remote-file-pane .files'),left=page.locator('.local-file-pane');
 await right.getByRole('row').filter({hasText:'bundle 中文'}).click({button:'right'});await page.getByRole('menuitem',{name:'下载目录',exact:true}).click();await expect(preview).toBeVisible();await preview.getByRole('button',{name:'执行补齐传输',exact:true}).click();await expect.poll(()=>contents(join(workspaceTarget,'bundle 中文','nested','file.txt'))).toBe('REMOTE FOLDER');expect((await stat(join(workspaceTarget,'bundle 中文','empty'))).isDirectory()).toBe(true);
 await choose(source);await left.getByRole('button',{name:'选择本地目录',exact:true}).click();await left.getByRole('row').filter({hasText:'upload bundle'}).click({button:'right'});await page.getByRole('menuitem',{name:'上传',exact:true}).click();await expect(preview).toContainText('upload bundle/nested/file.txt');await preview.getByRole('button',{name:'执行补齐传输',exact:true}).click();await expect.poll(()=>server.files.get('/upload bundle/nested/file.txt')?.toString()).toBe('LOCAL FOLDER');expect(server.directories.has('/upload bundle/empty')).toBe(true);
 await expect.poll(()=>page.evaluate(async()=>(await window.hornet.task.list()).every(task=>task.state==='succeeded'))).toBe(true);expect(errors).toEqual([]);await expect(page.locator('.error-banner')).toHaveCount(0);await page.screenshot({path:'test-results/folder-transfers.png'});
 console.log('Recursive folder UI passed: compact preview/cancel/download, first workspace download without a selected target, folder upload, nested Unicode paths and empty directories.');
}catch(error){if(page)await page.screenshot({path:'test-results/folder-transfers-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await closeTestApplication(app);await server.close();if(dirname(resolve(data))===resolve(tmpdir())&&basename(data).startsWith('hornet-folder-ui-'))await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
