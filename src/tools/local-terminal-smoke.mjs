import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { mkdtemp,mkdir,rm,realpath,writeFile,readFile } from 'node:fs/promises';
import { join,resolve,sep } from 'node:path';
import { tmpdir } from 'node:os';
import {dismissStartupSessions,closeTestApplication} from './session-dialog-helper.mjs';
const expect=baseExpect.configure({timeout:30000});

const directory=await realpath(await mkdtemp(join(tmpdir(),'hornet-local-ui-')));
await mkdir('test-results',{recursive:true});
const env={...process.env,HORNET_USER_DATA:directory,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});const page=await app.firstWindow();await dismissStartupSessions(page,app);page.setDefaultTimeout(20000);
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);window.showInactive();}});
 // Simulate settings retained from another OS. An unavailable saved choice
 // must be replaced by a detected shell so the Open button is usable.
 await page.evaluate(shell=>localStorage.setItem('hornet.localTerminal',JSON.stringify({shell,cols:120,rows:36})),process.platform==='win32'?'bash':'powershell');
 const shells=await page.evaluate(()=>window.hornet.localTerminal.shells());expect(shells.length).toBeGreaterThan(0);
 await page.getByRole('navigation',{name:'应用菜单'}).getByRole('button',{name:'文件',exact:true}).click();await page.getByRole('menuitem',{name:'本地终端',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'本地终端',exact:true});
 await expect(dialog.getByRole('button',{name:'打开终端',exact:true})).toBeEnabled({timeout:20000});await expect(dialog.getByRole('combobox',{name:'本地 Shell',exact:true})).toHaveValue(shells[0].id);
 await dialog.getByLabel('起始目录',{exact:true}).fill(join(directory,'missing'));await dialog.getByRole('button',{name:'打开终端',exact:true}).click();await expect(dialog.getByRole('alert')).toContainText('绝对目录');
 await dialog.getByLabel('起始目录',{exact:true}).fill(directory);await dialog.getByRole('button',{name:'打开终端',exact:true}).click();await expect(dialog).toBeHidden();
 const terminal=page.locator('.terminal-cell.selected');await expect(terminal.locator('.xterm')).toBeVisible();
 const sidebar=page.locator('.terminal-files'),files=sidebar.locator('.local-file-browser:visible');
 await expect(sidebar).toBeVisible();await expect(files.getByRole('button',{name:'选择本地目录',exact:true})).toBeEnabled();
 await expect(files.locator('.filebar strong')).toHaveAttribute('title',await realpath(directory));
 await expect(sidebar.getByRole('checkbox',{name:'跟随终端',exact:true})).not.toBeChecked();
 await sidebar.locator('.terminal-files-heading').getByRole('button',{name:'隐藏文件栏',exact:true}).click();await expect(sidebar).toBeHidden();
 await terminal.getByRole('button',{name:'显示文件栏',exact:true}).click();await expect(files).toBeVisible();
 await app.evaluate(({dialog},path)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path]});},directory);await files.getByRole('button',{name:'选择本地目录',exact:true}).click();
 await files.getByRole('button',{name:'新建目录',exact:true}).click();let fileDialog=page.getByRole('dialog',{name:'新建目录',exact:true});await fileDialog.getByLabel('名称',{exact:true}).fill('sidebar-folder');await fileDialog.getByRole('button',{name:'保存',exact:true}).click();
 await files.getByRole('row').filter({hasText:'sidebar-folder'}).click({button:'right'});await page.getByRole('menuitem',{name:'重命名',exact:true}).click();fileDialog=page.getByRole('dialog',{name:'重命名',exact:true});await fileDialog.getByLabel('名称',{exact:true}).fill('sidebar-renamed');await fileDialog.getByRole('button',{name:'保存',exact:true}).click();
 const folder=files.getByRole('row').filter({hasText:'sidebar-renamed'});await folder.focus();await page.keyboard.press('Shift+F10');await expect(page.getByRole('menuitem',{name:'打开',exact:true})).toBeFocused();await page.keyboard.press('Enter');await expect(files.getByLabel('本地相对路径',{exact:true})).toHaveValue('sidebar-renamed');await files.getByRole('button',{name:'↑ 上级',exact:true}).click();
 await folder.click({button:'right'});page.once('dialog',dialog=>dialog.accept());await page.getByRole('menuitem',{name:'删除',exact:true}).click();await expect(folder).toHaveCount(0);
 const viewId=await page.locator('.tab.active[data-tab-view-id]').getAttribute('data-tab-view-id');
 await page.evaluate(viewId=>window.dispatchEvent(new CustomEvent('hornet:terminal-action',{detail:{viewId,kind:'execute',text:'echo HORNET_LOCAL_中文'}})),viewId);
 await expect(terminal.locator('.xterm-rows')).toContainText('HORNET_LOCAL_中文');
 // Test every installed native shell in the same executable used for release.
 // A directory outside the initial root proves following uses an authenticated
 // terminal location rather than interpreting it as a relative browser path.
 const destination=await realpath(await mkdtemp(join(tmpdir(),'hornet-follow-')));
 try{
  const nested=join(destination,'中文 空格');await mkdir(nested);await writeFile(join(nested,'follow-marker.txt'),'follow');
  for(const shell of shells.filter(shell=>shell.id!=='wsl')){
   await page.getByRole('navigation',{name:'应用菜单'}).getByRole('button',{name:'文件',exact:true}).click();await page.getByRole('menuitem',{name:'本地终端',exact:true}).click();
   const open=page.getByRole('dialog',{name:'本地终端',exact:true});await expect(open.getByRole('button',{name:'打开终端',exact:true})).toBeEnabled();await open.getByRole('combobox',{name:'本地 Shell',exact:true}).selectOption(shell.id);await open.getByLabel('起始目录',{exact:true}).fill(directory);await open.getByRole('button',{name:'打开终端',exact:true}).click();await expect(open).toBeHidden();
   const selected=page.locator('.terminal-cell.selected'),browser=sidebar.locator('.local-file-browser:visible'),toggle=sidebar.getByRole('checkbox',{name:'跟随终端',exact:true});
   if(!await toggle.isChecked())await toggle.check();
   await expect(browser.locator('.filebar strong')).toHaveAttribute('title',await realpath(directory));
   const id=await page.locator('.tab.active[data-tab-view-id]').getAttribute('data-tab-view-id');
   const execute=text=>page.evaluate(({id,text})=>window.dispatchEvent(new CustomEvent('hornet:terminal-action',{detail:{viewId:id,kind:'execute',text}})),{id,text});
   // Match English Windows runners and user-selected legacy console encodings:
   // directory reports must preserve Unicode independently of output code page.
   const cd=path=>shell.id==='powershell'?"[Console]::OutputEncoding=[Text.Encoding]::ASCII; Set-Location -LiteralPath '"+path.replaceAll("'","''")+"'":shell.id==='cmd'?'cd /d "'+path+'"':"cd '"+path.replaceAll("'","'\\''")+"'";
   await execute(cd(nested));await expect(browser.locator('.filebar strong')).toHaveAttribute('title',nested);await expect(browser.getByRole('row').filter({hasText:'follow-marker.txt'})).toBeVisible();
   const terminalId=await selected.getAttribute('data-terminal-id');expect((await page.evaluate(id=>window.hornet.terminal.cwd(id),terminalId)).path).toBe(nested);
   await browser.getByRole('row').filter({hasText:'follow-marker.txt'}).click({button:'right'});await page.getByRole('menuitem',{name:'复制',exact:true}).click();
   await toggle.uncheck();await execute(cd(directory));await execute('echo FOLLOW_OFF_READY');await expect(selected.locator('.xterm-rows')).toContainText('FOLLOW_OFF_READY');await expect.poll(async()=> (await page.evaluate(id=>window.hornet.terminal.cwd(id),terminalId)).path).toBe(await realpath(directory));await expect(browser.locator('.filebar strong')).toHaveAttribute('title',nested);
   await toggle.check();await expect(browser.locator('.filebar strong')).toHaveAttribute('title',await realpath(directory));
   // The center of a populated list can be a folder, which now pastes inside it.
   const filter=browser.getByLabel('筛选本地文件',{exact:true});
   await filter.fill('follow-marker.txt');
   await browser.locator('.table-scroll .empty').click({button:'right'});
   await page.getByRole('menuitem',{name:'粘贴',exact:true}).click();
   await expect(browser.getByRole('row').filter({hasText:'follow-marker.txt'})).toBeVisible();
   expect(await readFile(join(directory,'follow-marker.txt'),'utf8')).toBe('follow');
   await filter.clear();await rm(join(directory,'follow-marker.txt'));
   console.log('Local directory following passed: '+shell.name);
  }
 }finally{await rm(destination,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
 await page.screenshot({path:'test-results/local-terminal-cross-platform.png'});
 await expect(page.getByRole('alert')).toHaveCount(0);
 console.log(`Local terminal UI passed on ${process.platform}: shell discovery, fallback, file sidebar, context actions and directory following in every installed native shell.`);
}catch(error){
 if(app){const page=await app.firstWindow();console.error('Local terminal dialogs:',await page.getByRole('dialog').allTextContents());console.error('Local terminal alerts:',await page.getByRole('alert').allTextContents());console.error('Local terminal output:',await page.locator('.terminal-cell.selected .xterm-rows').allTextContents());await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.show();window.focus();}});await page.screenshot({path:'test-results/local-terminal-failure.png'}).catch(()=>{});}
 throw error;
}finally{
 if(app)await closeTestApplication(app);
 if(!resolve(directory).startsWith(resolve(await realpath(tmpdir()))+sep))throw new Error('Unexpected test directory');
 await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
