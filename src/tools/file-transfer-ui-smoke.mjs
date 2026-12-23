import { _electron as electron,expect } from '@playwright/test';
import { mkdtemp,mkdir,rm,writeFile,readFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import {dismissStartupSessions,closeTestApplication} from './session-dialog-helper.mjs';
await mkdir('test-results',{recursive:true});await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/file-transfer-ui-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/file-transfer-ui-fixture.cjs')).sshFixture({atomicRename:true,writeDelay:15,remoteHash:'supported',hashDelayMs:150,directoryReadDelayMs:400});
const peer=await createRequire(import.meta.url)(resolve('test-results/file-transfer-ui-fixture.cjs')).sshFixture({atomicRename:true});
const data=await mkdtemp(join(tmpdir(),'hornet-transfer-ui-')),local=join(data,'local'),external=join(data,'progress.bin');await mkdir(local);await writeFile(external,Buffer.alloc(8*1024*1024,0x4a));
for(const [name,content]of [['same.txt','LOCAL NEW'],['download.txt','LOCAL OLD'],['a.txt','LOCAL A'],['b.txt','LOCAL B']])await writeFile(join(local,name),content);
for(const [name,content]of [['same.txt','REMOTE OLD'],['download.txt','REMOTE NEW'],['a.txt','REMOTE A'],['b.txt','REMOTE B']])server.files.set('/'+name,Buffer.from(content));
await mkdir(join(local,'bundle'));await writeFile(join(local,'bundle','nested.txt'),'NEW NESTED');server.directories.add('/bundle');server.files.set('/bundle/nested.txt',Buffer.from('OLD NESTED'));
await writeFile(join(local,'menu-local.txt'),'LOCAL MENU');server.files.set('/menu-remote.txt',Buffer.from('REMOTE MENU'));
await writeFile(join(local,'clip-up.txt'),'clipboard upload');server.files.set('/clip-down.txt',Buffer.from('clipboard download'));
const batchNames=['multi-one.txt','multi-two.txt'];
for(const name of batchNames)await writeFile(join(local,name),'contents of '+name);
server.files.set('/multi-spacer.bin',Buffer.from('keep'));
const extraNames=['extra-a.bin','extra-b.bin','extra-c.bin'];
for(const name of extraNames)server.files.set('/'+name,Buffer.from(name));
const env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;let app;
let executable=process.env.HORNET_PACKAGED_EXECUTABLE;
if(!executable&&process.argv.includes('--packaged'))executable=process.platform==='win32'?resolve('release/win-unpacked/Hornet Remote Suite.exe'):process.platform==='darwin'?resolve('release',process.arch==='arm64'?'mac-arm64':'mac','Hornet Remote Suite.app/Contents/MacOS/Hornet Remote Suite'):resolve('release',process.arch==='arm64'?'linux-arm64-unpacked':'linux-unpacked','hornet-remote-suite');
async function screenshot(path){
 // Static file pages need a visible compositor surface after native dialogs.
 // Re-present the test window before requesting a frame, including on Windows
 // desktops where a foreground editor may otherwise occlude the smoke window.
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);window.show();window.focus();}});
 await (await app.firstWindow()).screenshot({path});
}
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);window.showInactive();}});
 await app.evaluate(({net})=>{const fetch=net.fetch.bind(net);net.fetch=(url,options)=>String(url).startsWith('https://api.github.com/repos/codehubcloud/hornet-remote-suite-release/')?Promise.reject(new Error('Offline update fixture')):fetch(url,options);});
 const page=await app.firstWindow();page.setDefaultTimeout(20000);await dismissStartupSessions(page,app);const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.getByLabel('快速连接地址',{exact:true}).fill('tester@127.0.0.1:'+server.port);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();await page.getByLabel('名称',{exact:true}).fill('Transfer UI fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();
 const tasks=page.getByRole('region',{name:'任务中心',exact:true}),sidebar=page.locator('.terminal-files');await expect(tasks).toHaveAttribute('data-dock','left');
 // Resolve the initial directory before testing an external-file drop. Later
 // refresh tests deliberately overlap listing with context actions and uploads.
 await expect(sidebar.locator('.table-scroll').getByText('hello.txt',{exact:false})).toBeVisible();
 await tasks.getByRole('button',{name:'折叠任务中心',exact:true}).click();const terminalBefore=await page.locator('.terminal-pane').boundingBox();
 await page.evaluate(()=>{const input=document.createElement('input');input.type='file';input.id='upload-source';input.hidden=true;document.body.append(input);});await page.locator('#upload-source').setInputFiles(external);const transfer=await page.evaluateHandle(()=>{const value=new DataTransfer();value.items.add(document.querySelector('#upload-source').files[0]);return value;});await page.locator('.files-compact').dispatchEvent('drop',{dataTransfer:transfer});await transfer.dispose();
 await expect(tasks).toHaveAttribute('data-dock','left');await expect(sidebar.getByRole('region',{name:'任务中心',exact:true})).toBeVisible();
 // A new task expands the dock asynchronously. Read all geometry in one frame
 // so the comparison cannot mix collapsed and expanded layouts.
 await expect(tasks).not.toHaveClass(/tasks-collapsed/);
 await expect.poll(()=>page.evaluate(before=>{
  const terminal=document.querySelector('.terminal-pane').getBoundingClientRect(),files=document.querySelector('.terminal-files .workspace-file-views').getBoundingClientRect(),tasks=document.querySelector('.terminal-files [aria-label="任务中心"]').getBoundingClientRect();
  return Math.abs(terminal.height-before)<=1&&tasks.top>=files.bottom-1&&tasks.right<=terminal.left;
 },terminalBefore.height)).toBe(true);
 await expect.poll(()=>page.evaluate(async()=>(await window.hornet.task.list()).some(task=>task.name==='progress.bin'&&task.state==='running'&&task.transferredBytes>0)),{timeout:30000}).toBe(true);
 await expect(tasks).toContainText(/(?:KiB|MiB)\/s/);await screenshot('test-results/file-transfer-progress.png');
 await tasks.locator('.task').filter({hasText:'progress.bin'}).click({button:'right'});
 await expect(page.getByRole('menuitem',{name:'清除此条记录',exact:true})).toBeDisabled();await expect(page.getByRole('menuitem',{name:'清除传输历史',exact:true})).toBeDisabled();await expect(page.getByRole('menuitem',{name:'暂停传输',exact:true})).toBeEnabled();await expect(page.getByRole('menuitem',{name:'继续传输',exact:true})).toBeDisabled();await expect(page.getByRole('menuitem',{name:'终止传输',exact:true})).toBeEnabled();await page.getByRole('menuitem',{name:'暂停传输',exact:true}).click();
 // Pause before clearing the log so completion cannot race with menu interaction
 // on faster CI runners. Resume explicitly to produce new states afterwards.
 expect(await page.evaluate(()=>window.hornet.task.clearHistory())).toEqual([]);
 await expect.poll(()=>page.evaluate(async()=>(await window.hornet.task.list()).find(task=>task.name==='progress.bin')?.state)).toBe('paused');
 await tasks.getByRole('tab',{name:'日志',exact:true}).click();const transferLog=tasks.getByRole('log');await expect(transferLog).toContainText('progress.bin');await transferLog.click({button:'right'});
 await expect(page.getByRole('menuitem',{name:'清除传输历史',exact:true})).toHaveCount(0);await page.getByRole('menuitem',{name:'清空日志',exact:true}).click();await expect(transferLog).toBeEmpty();
 expect((await page.evaluate(()=>window.hornet.task.list())).some(task=>task.name==='progress.bin')).toBe(true);await tasks.getByRole('tab',{name:/传输/}).click();
 await tasks.locator('.task').filter({hasText:'progress.bin'}).click({button:'right'});await expect(page.getByRole('menuitem',{name:'暂停传输',exact:true})).toBeDisabled();await page.getByRole('menuitem',{name:'继续传输',exact:true}).click();
 await expect.poll(()=>page.evaluate(async()=>(await window.hornet.task.list()).find(task=>task.name==='progress.bin')?.state),{timeout:45000}).toBe('succeeded');
 await tasks.getByRole('tab',{name:'日志',exact:true}).click();await expect(transferLog).toContainText('已完成');await tasks.getByRole('tab',{name:/传输/}).click();
 const times=await page.evaluate(async()=>{const task=(await window.hornet.task.list()).find(task=>task.name==='progress.bin');return [task.startedAt,task.updatedAt].map(value=>(()=>{const parts=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)),get=type=>parts.find(p=>p.type===type).value;return get('year')+'-'+get('month')+'-'+get('day')+' '+get('hour')+':'+get('minute')+':'+get('second');})());});
 await expect(tasks.locator('.compact-transfer-times').nth(0)).toHaveText('开始时间：'+times[0]);await expect(tasks.locator('.compact-transfer-times').nth(1)).toHaveText('结束时间：'+times[1]);
 await tasks.getByRole('combobox',{name:'任务中心位置',exact:true}).selectOption('bottom');
 await expect(tasks.getByRole('columnheader',{name:'开始时间',exact:true})).toBeVisible();
 await expect(tasks.getByRole('columnheader',{name:'结束时间',exact:true})).toBeVisible();
 const completed=tasks.locator('.task').filter({hasText:'progress.bin'});await expect(completed.locator('.transfer-timestamp').nth(0)).toHaveText(times[0]);await expect(completed.locator('.transfer-timestamp').nth(1)).toHaveText(times[1]);
  await expect(tasks.getByRole('columnheader',{name:'消耗时间',exact:true})).toBeVisible();
  const elapsed=completed.locator('td').nth(9);await expect(elapsed).toHaveText(/^(?:\d+天 )?(?:\d+小时 )?(?:\d+分 )?\d+秒$/);
  const finishedElapsed=await elapsed.innerText();await page.waitForTimeout(1200);await expect(elapsed).toHaveText(finishedElapsed);
  const nameHeader=tasks.getByRole('columnheader',{name:'名称',exact:true}),stateHeader=tasks.getByRole('columnheader',{name:'状态',exact:true}),nameGrip=tasks.getByRole('separator',{name:'调整列宽：名称',exact:true});
 const columnWidth=async header=>(await header.boundingBox()).width;
 const originalWidth=await columnWidth(nameHeader),neighbourWidth=await columnWidth(stateHeader);
 async function resizeColumn(grip,delta,cancel=false){await grip.scrollIntoViewIfNeeded();const box=await grip.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+delta,box.y+box.height/2,{steps:10});if(cancel)await page.keyboard.press('Escape');await page.mouse.up();}
 await resizeColumn(nameGrip,80);await expect.poll(()=>columnWidth(nameHeader)).toBeCloseTo(originalWidth+80,0);expect(await columnWidth(stateHeader)).toBeCloseTo(neighbourWidth,0);
 await nameGrip.focus();await page.keyboard.press('ArrowLeft');await expect.poll(()=>columnWidth(nameHeader)).toBeCloseTo(originalWidth+64,0);
 await resizeColumn(nameGrip,50,true);await expect.poll(()=>columnWidth(nameHeader)).toBeCloseTo(originalWidth+64,0);
 const endHeader=tasks.getByRole('columnheader',{name:'结束时间',exact:true}),endWidth=await columnWidth(endHeader);
 await resizeColumn(tasks.getByRole('separator',{name:'调整列宽：结束时间',exact:true}),60);await expect.poll(()=>columnWidth(endHeader)).toBeCloseTo(endWidth+60,0);
 const savedWidths=await page.evaluate(()=>JSON.parse(localStorage.getItem('hornet.transfer.columnWidths.v1')));expect(savedWidths).toHaveLength(13);
 await tasks.getByRole('combobox',{name:'任务中心位置',exact:true}).selectOption('left');await tasks.getByRole('combobox',{name:'任务中心位置',exact:true}).selectOption('bottom');
 await expect.poll(()=>columnWidth(nameHeader)).toBeCloseTo(originalWidth+64,0);await expect.poll(()=>columnWidth(endHeader)).toBeCloseTo(endWidth+60,0);
 await tasks.locator('.transfer-table-scroll').evaluate(el=>el.scrollLeft=0);
 await tasks.getByRole('combobox',{name:'任务中心位置',exact:true}).selectOption('left');
 await tasks.locator('.task').filter({hasText:'progress.bin'}).click({button:'right'});for(const name of ['暂停传输','继续传输','终止传输'])await expect(page.getByRole('menuitem',{name,exact:true})).toBeDisabled();await page.getByRole('menuitem',{name:'清除此条记录',exact:true}).click();await expect(tasks.locator('.task')).toHaveCount(0);
 await tasks.getByRole('button',{name:'刷新任务',exact:true}).click();await expect(tasks.locator('.task')).toHaveCount(0);expect(await page.evaluate(()=>window.hornet.task.list())).toEqual([]);
 await page.getByRole('button',{name:'打开文件',exact:true}).click();await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},local);
 await expect(tasks).toHaveAttribute('data-dock','bottom');await expect(tasks.locator('.task')).toHaveCount(0);
 const left=page.locator('.local-file-pane'),right=page.locator('.remote-file-pane .files'),conflict=page.getByRole('dialog',{name:'目标文件已存在',exact:true});
 const chooseLocal=left.getByRole('button',{name:'选择本地目录',exact:true});
 for(const canceled of [true,false]){
  await app.evaluate(({dialog},canceled)=>{dialog.showOpenDialog=async()=>({canceled,filePaths:[]});},canceled);
  await chooseLocal.click();await expect(chooseLocal).toBeEnabled();
  await expect(left.locator('.empty')).toContainText('选择本地工作目录后');
  await expect(page.locator('.error-banner')).toHaveCount(0);
 }
 await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},local);
 await chooseLocal.click();
 const leftRow=name=>left.getByRole('row').filter({has:page.getByRole('checkbox',{name:'选择本地文件 '+name,exact:true})}),rightRow=name=>right.getByRole('row').filter({has:page.getByRole('checkbox',{name:'选择远端文件 '+name,exact:true})});
 await expect(left.getByLabel('选择本地文件 same.txt',{exact:true})).toBeVisible();
 await expect(rightRow('menu-remote.txt')).toBeVisible();
 async function fileMenu(target,name){
  await target.click({button:'right'});
  await page.getByRole('menu',{name:'文件操作',exact:true}).getByRole('menuitem',{name,exact:true}).click();
 }
 await fileMenu(leftRow('clip-up.txt'),'复制');
 await fileMenu(right.locator('thead'),'粘贴');
 await expect.poll(()=>server.files.get('/clip-up.txt')?.toString()).toBe('clipboard upload');
 await expect(rightRow('clip-up.txt')).toBeVisible();
 await fileMenu(rightRow('clip-down.txt'),'复制');
 await fileMenu(left.locator('thead'),'粘贴');
 await expect(leftRow('clip-down.txt')).toBeVisible();
 expect(await readFile(join(local,'clip-down.txt'),'utf8')).toBe('clipboard download');
 // Context actions target the clicked row, including when another file was selected.
 await left.getByLabel('选择本地文件 same.txt',{exact:true}).check();
 await leftRow('menu-local.txt').click({button:'right'});await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();await page.getByRole('menuitem',{name:'重命名',exact:true}).click();
 await page.locator('.modal').getByLabel('名称',{exact:true}).fill('menu-renamed.txt');await page.locator('.modal').getByRole('button',{name:'保存',exact:true}).click();
 await expect(leftRow('menu-renamed.txt')).toBeVisible();expect(await readFile(join(local,'same.txt'),'utf8')).toBe('LOCAL NEW');
 await leftRow('menu-renamed.txt').focus();await page.keyboard.press('Shift+F10');await expect(page.getByRole('menuitem',{name:'上传',exact:true})).toBeFocused();await page.keyboard.press('Enter');await expect.poll(()=>server.files.get('/menu-renamed.txt')?.toString()).toBe('LOCAL MENU');
 await leftRow('menu-renamed.txt').click({button:'right'});page.once('dialog',dialog=>dialog.accept());await page.getByRole('menuitem',{name:'删除',exact:true}).click();await expect(leftRow('menu-renamed.txt')).toHaveCount(0);
 // Keep the menu available during a delayed same-directory refresh. Actions
 // become enabled when listing completes, and the upload destination survives.
 await right.getByRole('button',{name:'刷新',exact:true}).click();
 await rightRow('menu-remote.txt').locator('.file-more-button').click();await expect(page.getByRole('menu',{name:'文件操作',exact:true})).toBeVisible();await page.getByRole('menuitem',{name:'重命名',exact:true}).click();await page.locator('.modal').getByLabel('名称',{exact:true}).fill('menu-remote-renamed.txt');await page.locator('.modal').getByRole('button',{name:'确认',exact:true}).click();await expect(rightRow('menu-remote-renamed.txt')).toBeVisible();
 await rightRow('menu-remote-renamed.txt').locator('.file-more-button').click();await page.getByRole('menuitem',{name:'权限',exact:true}).click();await page.locator('.modal').getByLabel('八进制权限',{exact:true}).fill('600');await page.locator('.modal').getByRole('button',{name:'确认',exact:true}).click();await expect(rightRow('menu-remote-renamed.txt').locator('.mono')).toHaveText('600');
 await rightRow('menu-remote-renamed.txt').locator('.file-more-button').click();page.once('dialog',dialog=>dialog.accept());await page.getByRole('menuitem',{name:'删除',exact:true}).click();await expect(rightRow('menu-remote-renamed.txt')).toHaveCount(0);expect(server.files.has('/menu-remote-renamed.txt')).toBe(false);
 // A checked row targets the whole selection. Cancelling must preserve both checks.
 async function deleteBatch(row,accept,trigger=()=>fileMenu(row(batchNames[1]),'删除')){
  const messages=[];
  const respond=dialog=>{messages.push(dialog.message());return accept?dialog.accept():dialog.dismiss();};
  page.on('dialog',respond);
  try{
   await trigger();
   if(accept)for(const name of batchNames)await expect(row(name)).toHaveCount(0);
   else for(const name of batchNames)await expect(row(name).getByRole('checkbox')).toBeChecked();
   expect(messages).toHaveLength(1);
   for(const name of batchNames)expect(messages[0]).toContain(name);
   expect(messages[0]).not.toContain('multi-spacer.bin');
   expect(messages[0]).toContain('2 个条目');
  }finally{page.off('dialog',respond);}
 }
 for(const name of batchNames)await leftRow(name).getByRole('checkbox').check();
 await leftRow(batchNames[0]).click({button:'right'});
 await expect(page.getByRole('menuitem',{name:'重命名',exact:true})).toBeDisabled();
 await page.getByRole('menuitem',{name:'复制',exact:true}).click();
 await fileMenu(right.locator('thead'),'粘贴');
 for(const name of batchNames){
  await expect(rightRow(name)).toBeVisible();
  expect(server.files.get('/'+name)?.toString()).toBe('contents of '+name);
 }
 await deleteBatch(leftRow,false);
 await deleteBatch(leftRow,false,()=>leftRow(batchNames[1]).getByRole('checkbox').press('Delete'));
 await deleteBatch(leftRow,false,()=>left.getByRole('button',{name:/删除.*2/}).click());
 await deleteBatch(leftRow,false,()=>fileMenu(left.locator('thead'),'删除'));
 await deleteBatch(leftRow,true);
 await right.getByRole('button',{name:'筛选当前目录',exact:true}).click();
 await right.getByRole('textbox',{name:'筛选当前目录',exact:true}).fill('multi-');
 await right.getByLabel('选择全部远端文件',{exact:true}).check();
 await rightRow('multi-spacer.bin').getByRole('checkbox').uncheck();
 await right.getByRole('button',{name:'筛选当前目录',exact:true}).click();
 await expect(right.locator('tbody input:checked')).toHaveCount(2);
 await fileMenu(rightRow(batchNames[0]),'权限');
 await expect(page.locator('.modal')).toContainText('2 个条目');
 await page.locator('.modal').getByLabel('八进制权限',{exact:true}).fill('640');
 await page.locator('.modal').getByRole('button',{name:'确认',exact:true}).click();
 for(const name of batchNames)await expect(rightRow(name).locator('.mono')).toHaveText('640');
 await fileMenu(rightRow(batchNames[1]),'下载');
 for(const name of batchNames){
  await expect(leftRow(name)).toBeVisible();
  expect(await readFile(join(local,name),'utf8')).toBe('contents of '+name);
  await rightRow(name).getByRole('checkbox').check();
 }
 await deleteBatch(rightRow,false,()=>page.keyboard.press('Delete'));
 await deleteBatch(rightRow,false,()=>fileMenu(right.locator('thead'),'删除'));
 await deleteBatch(rightRow,false,()=>right.getByRole('button',{name:/删除.*2/}).click());
 await deleteBatch(rightRow,false,async()=>{
  await rightRow(batchNames[0]).locator('.file-more-button').click();
  await page.getByRole('menuitem',{name:'删除',exact:true}).click();
 });
 await deleteBatch(rightRow,false);
 await deleteBatch(rightRow,true,()=>rightRow(batchNames[1]).getByRole('checkbox').press('Delete'));
 for(const name of batchNames)expect(server.files.has('/'+name)).toBe(false);
 expect(server.files.get('/multi-spacer.bin')?.toString()).toBe('keep');
 for(const name of extraNames)await rightRow(name).getByRole('checkbox').check();
 await expect(right.getByRole('button',{name:/删除.*3/})).toBeEnabled();
 page.once('dialog',dialog=>dialog.accept());
 await fileMenu(rightRow(extraNames[1]),'删除');
 for(const name of extraNames){
  await expect(rightRow(name)).toHaveCount(0);
  expect(server.files.has('/'+name)).toBe(false);
 }
 expect(server.files.get('/same.txt').toString()).toBe('REMOTE OLD');
 // A non-empty directory must survive, without preventing the next file's deletion.
 await leftRow('bundle').getByRole('checkbox').check();
 await leftRow(batchNames[0]).getByRole('checkbox').check();
 page.once('dialog',dialog=>dialog.accept());
 await fileMenu(leftRow('bundle'),'删除');
 await expect(leftRow(batchNames[0])).toHaveCount(0);
 await expect(leftRow('bundle').getByRole('checkbox')).toBeChecked();
 expect(await readFile(join(local,'bundle','nested.txt'),'utf8')).toBe('NEW NESTED');
 const failure=page.locator('.error-banner');
 await expect(failure).toContainText('1/2');
 await expect(failure).toContainText('bundle');
 await failure.getByRole('button',{name:'关闭',exact:true}).click();
 await leftRow('bundle').getByRole('checkbox').uncheck();
 const chrome=await page.evaluate(()=>['.local-file-pane','.remote-file-pane'].map(selector=>{const pane=document.querySelector(selector),list=pane.querySelector('.table-scroll');return {height:list.getBoundingClientRect().top-pane.getBoundingClientRect().top,top:list.getBoundingClientRect().top};}));
 expect(chrome.every(pane=>pane.height<=76)).toBe(true);expect(Math.abs(chrome[0].top-chrome[1].top)).toBeLessThanOrEqual(2);
 for(const [pane,label,query]of [[left,'筛选本地文件','same.txt'],[right,'筛选当前目录','download.txt']]){
  const toggle=pane.getByRole('button',{name:label,exact:true});await expect(pane.getByRole('textbox',{name:label,exact:true})).toHaveCount(0);await toggle.click();const input=pane.getByRole('textbox',{name:label,exact:true});await expect(input).toBeFocused();await input.fill(query);await expect(pane.locator('tbody tr')).toHaveCount(1);await page.keyboard.press('Escape');await expect(input).toHaveCount(0);await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(pane.locator('tbody tr')).not.toHaveCount(1);
 }
 await screenshot('test-results/file-toolbar-compact.png');
 async function choose(action,name){await conflict.getByLabel('操作',{exact:true}).selectOption(action);if(name!==undefined)await conflict.getByLabel('新名称',{exact:true}).fill(name);await conflict.getByRole('button',{name:'确定',exact:true}).click();}
 // With no local selection, the remote Upload control still opens the file picker.
 await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},join(local,'same.txt'));
 await right.getByRole('button',{name:'↑ 上传文件',exact:true}).click();await expect(conflict).toBeVisible();await choose('skip');await expect(conflict).toBeHidden();expect(server.files.get('/same.txt').toString()).toBe('REMOTE OLD');
 await left.getByLabel('选择本地文件 same.txt',{exact:true}).check();await left.getByRole('button',{name:/上传所选/}).click();await expect(conflict).toContainText('same.txt');await expect(conflict.getByLabel('操作',{exact:true})).toHaveValue('replace');await expect(conflict.getByLabel('操作',{exact:true}).locator('option')).toHaveCount(3);await expect(conflict.locator('.conflict-detail').first()).toHaveAttribute('aria-label','目标');await expect(conflict.locator('.conflict-detail').last()).toHaveAttribute('aria-label','源');await screenshot('test-results/file-transfer-conflict.png');expect(server.files.get('/same.txt').toString()).toBe('REMOTE OLD');
 await choose('rename','../escape.txt');await expect(conflict.getByRole('alert')).toContainText('请输入有效的文件名');await choose('rename','same.txt');await expect(conflict.getByRole('alert')).toContainText('该名称已存在');await expect(conflict).toBeVisible();await choose('rename','same-custom.txt');await expect.poll(()=>server.files.get('/same-custom.txt')?.toString()).toBe('LOCAL NEW');expect(server.files.get('/same.txt').toString()).toBe('REMOTE OLD');expect(await readFile(join(local,'same.txt'),'utf8')).toBe('LOCAL NEW');
 await expect(tasks.getByRole('table',{name:'文件传输列表'})).toBeVisible();await expect(tasks.getByRole('columnheader',{name:'速度',exact:true})).toBeVisible();await expect(tasks.getByRole('columnheader',{name:'预计剩余时间',exact:true})).toBeVisible();
 await leftRow('same.txt').dragTo(right);await expect(conflict).toBeVisible();await choose('replace');await expect.poll(()=>server.files.get('/same.txt')?.toString()).toBe('LOCAL NEW');
 expect(server.readBytes.get('/same.txt')??0).toBe(0); // Overwrite must not download the old target before queueing.
 async function download(){await rightRow('download.txt').locator('.file-more-button').click();await page.getByRole('menuitem',{name:'下载',exact:true}).click();await expect(conflict).toBeVisible();}
 await download();await choose('skip');expect(await readFile(join(local,'download.txt'),'utf8')).toBe('LOCAL OLD');
 await download();await choose('replace');await expect.poll(()=>readFile(join(local,'download.txt'),'utf8')).toBe('REMOTE NEW');
 await rightRow('download.txt').dragTo(left);await expect(conflict).toBeVisible();await choose('rename');await expect.poll(async()=>{try{return await readFile(join(local,'download (1).txt'),'utf8');}catch{return '';}}).toBe('REMOTE NEW');
 for(const name of ['a.txt','b.txt'])await left.getByLabel('选择本地文件 '+name,{exact:true}).check();await left.getByRole('button',{name:/上传所选/}).click();await expect(conflict).toBeVisible();await conflict.getByRole('checkbox',{name:'全部应用'}).check();await choose('skip');await expect(conflict).toBeHidden();await expect(tasks.getByText('正在准备传输…',{exact:true})).toBeHidden();expect(server.files.get('/a.txt').toString()).toBe('REMOTE A');expect(server.files.get('/b.txt').toString()).toBe('REMOTE B');
 await expect(left.getByRole('button',{name:'选择本地目录',exact:true})).toBeEnabled();for(const name of ['a.txt','b.txt'])await left.getByLabel('选择本地文件 '+name,{exact:true}).check();await left.getByRole('button',{name:/上传所选/}).click();await expect(conflict).toBeVisible();await conflict.getByRole('button',{name:'取消',exact:true}).click();await expect(conflict).toBeHidden();await expect(left.getByRole('button',{name:'选择本地目录',exact:true})).toBeEnabled();expect(server.files.get('/a.txt').toString()).toBe('REMOTE A');expect(server.files.get('/b.txt').toString()).toBe('REMOTE B');
 for(const name of ['a.txt','b.txt'])await right.getByLabel('选择远端文件 '+name,{exact:true}).check();await right.getByRole('button',{name:/下载所选/}).click();await expect(conflict).toBeVisible();await conflict.getByRole('checkbox',{name:'全部应用'}).check();await choose('skip');await expect(conflict).toBeHidden();await expect(tasks.getByText('正在准备传输…',{exact:true})).toBeHidden();expect(await readFile(join(local,'a.txt'),'utf8')).toBe('LOCAL A');expect(await readFile(join(local,'b.txt'),'utf8')).toBe('LOCAL B');
 await expect(left.getByRole('button',{name:'选择本地目录',exact:true})).toBeEnabled();for(const name of ['a.txt','b.txt'])await left.getByLabel('选择本地文件 '+name,{exact:true}).check();await left.getByRole('button',{name:/上传所选/}).click();await expect(conflict).toBeVisible();await conflict.getByRole('checkbox',{name:'全部应用',exact:true}).check();await choose('rename','all-a.txt');await expect.poll(()=>server.files.get('/all-a.txt')?.toString()).toBe('LOCAL A');await expect.poll(()=>server.files.get('/b (1).txt')?.toString()).toBe('LOCAL B');expect(server.files.get('/a.txt').toString()).toBe('REMOTE A');expect(server.files.get('/b.txt').toString()).toBe('REMOTE B');
 await expect(left.getByRole('button',{name:'选择本地目录',exact:true})).toBeEnabled();await left.getByLabel('选择本地文件 a.txt',{exact:true}).check();await left.getByRole('button',{name:/上传所选/}).click();await expect(conflict).toBeVisible();await page.keyboard.press('Escape');await expect(conflict).toBeHidden();await expect(left.getByRole('button',{name:'选择本地目录',exact:true})).toBeEnabled();
 await leftRow('bundle').dragTo(right);const preview=page.getByRole('dialog',{name:'目录传输预览',exact:true});await expect(preview).toBeVisible();await preview.getByLabel('同名文件策略').selectOption('local');await expect(preview).toContainText('覆盖文件');await preview.getByRole('button',{name:'执行同步',exact:true}).click();await expect.poll(()=>server.files.get('/bundle/nested.txt')?.toString()).toBe('NEW NESTED');
 const divider=page.getByRole('separator',{name:'调整文件面板宽度'});await divider.focus();await page.keyboard.press('ArrowRight');await expect(divider).toHaveAttribute('aria-valuenow','52');await page.keyboard.press('Home');await expect(divider).toHaveAttribute('aria-valuenow','50');
 await tasks.getByRole('tab',{name:'日志',exact:true}).click();await expect(tasks.getByRole('log')).toContainText('已完成');await tasks.getByRole('tab',{name:/传输/}).click();await screenshot('test-results/file-transfer-workspace.png');await expect(page.locator('.error-banner')).toHaveCount(0);expect(errors).toEqual([]);
 await expect.poll(()=>page.evaluate(async()=>(await window.hornet.task.list()).every(task=>['succeeded','failed','cancelled'].includes(task.state)))).toBe(true);
 await tasks.locator('.task-heading').click({button:'right'});await page.keyboard.press('Escape');await expect(page.getByRole('menu',{name:'任务中心',exact:true})).toHaveCount(0);
 await tasks.focus();await page.keyboard.press('Shift+F10');await expect(page.getByRole('menuitem',{name:'清除传输历史',exact:true})).toBeFocused();await page.keyboard.press('Enter');
 await expect(tasks.locator('.task')).toHaveCount(0);await tasks.getByRole('button',{name:'刷新任务',exact:true}).click();expect(await page.evaluate(()=>window.hornet.task.list())).toEqual([]);
 await tasks.locator('.task-body').click({button:'right'});await expect(page.getByRole('menuitem',{name:'清除传输历史',exact:true})).toBeDisabled();await page.keyboard.press('Escape');
 await tasks.getByRole('tab',{name:'日志',exact:true}).click();await expect(transferLog).toContainText('已完成');await transferLog.click({button:'right'});await screenshot('test-results/task-log-context-menu.png');await page.getByRole('menuitem',{name:'清空日志',exact:true}).click();await expect(transferLog).toBeEmpty();
 await tasks.getByRole('button',{name:'刷新任务',exact:true}).click();await tasks.getByRole('tab',{name:/传输/}).click();await tasks.getByRole('tab',{name:'日志',exact:true}).click();await expect(transferLog).toBeEmpty();
 await tasks.focus();await page.keyboard.press('Shift+F10');await expect(page.getByRole('menuitem',{name:'清空日志',exact:true})).toBeDisabled();await page.keyboard.press('Escape');
 const stoppedFile=join(data,'stop-menu.bin');await writeFile(stoppedFile,Buffer.alloc(8*1024*1024,0x5a));await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},stoppedFile);
 const stopping=await page.evaluate(async()=>{const profile=(await window.hornet.profiles.list())[0],lease=await window.hornet.connection.open(profile.profileId,'files'),grant=await window.hornet.file.choose('upload'),task=await window.hornet.transfer.start(lease.connectionId,'upload',grant.pathGrantId,'/stop-menu.bin',crypto.randomUUID());return {taskId:task.taskId,leaseId:lease.leaseId};});
 await expect.poll(()=>page.evaluate(async id=>(await window.hornet.task.list()).find(task=>task.taskId===id)?.transferredBytes??0,stopping.taskId),{timeout:30000}).toBeGreaterThan(0);
 await tasks.locator('[data-task-id="'+stopping.taskId+'"]').click({button:'right'});await page.getByRole('menuitem',{name:'终止传输',exact:true}).click();await expect.poll(()=>page.evaluate(async id=>(await window.hornet.task.list()).find(task=>task.taskId===id)?.state,stopping.taskId)).toBe('cancelled');expect(server.files.has('/stop-menu.bin')).toBe(false);await page.evaluate(id=>window.hornet.connection.release(id),stopping.leaseId);
 await right.getByLabel('选择远端文件 clip-down.txt',{exact:true}).check();
 await right.getByLabel('选择远端文件 clip-up.txt',{exact:true}).check();
 await fileMenu(rightRow('clip-up.txt'),'复制');
 await page.getByLabel('快速连接地址',{exact:true}).fill('tester@127.0.0.1:'+peer.port);
 await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();
 await page.getByRole('textbox',{name:'名称',exact:true}).fill('Clipboard peer');
 await page.getByRole('button',{name:'保存并连接',exact:true}).click();
 await page.getByLabel('认证信息',{exact:true}).fill('test-password');
 await page.getByRole('button',{name:'继续连接',exact:true}).click();
 await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();
 const peerPane=sidebar.locator('.files-compact:visible');
 await fileMenu(peerPane.getByRole('row').filter({hasText:'tmp'}),'粘贴');
 await expect.poll(()=>peer.files.get('/tmp/clip-up.txt')?.toString()).toBe('clipboard upload');
 await expect.poll(()=>peer.files.get('/tmp/clip-down.txt')?.toString()).toBe('clipboard download');
 await expect(page.locator('.error-banner')).toHaveCount(0);
 await page.reload();await expect(nameHeader).toBeVisible({timeout:30000});
 await expect.poll(()=>columnWidth(nameHeader)).toBeCloseTo(originalWidth+64,0);await expect.poll(()=>columnWidth(endHeader)).toBeCloseTo(endWidth+60,0);
 console.log('Transfer UI passed: column resizing, keyboard, cancellation, restored widths after dock changes/reload, task controls, dates, destination conflicts, directory policies, history and logs.');
}catch(error){if(app)await (await app.firstWindow()).screenshot({path:'test-results/file-transfer-ui-failure.png'}).catch(()=>{});throw error;}
finally{if(app)await closeTestApplication(app);await Promise.all([server.close(),peer.close()]);await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
