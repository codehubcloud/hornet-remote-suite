import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { mkdtemp,mkdir,rm } from 'node:fs/promises';
import { join,resolve,sep } from 'node:path';
import { tmpdir } from 'node:os';
import { dismissStartupSessions } from './session-dialog-helper.mjs';
const expect=baseExpect.configure({timeout:30000});

const directory=await mkdtemp(join(tmpdir(),'hornet-local-ui-'));
await mkdir('test-results',{recursive:true});
const env={...process.env,HORNET_USER_DATA:directory,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});const page=await app.firstWindow();await dismissStartupSessions(page);page.setDefaultTimeout(20000);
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
 expect(await files.locator('.filebar strong').getAttribute('title')).toBe(await app.evaluate(({app})=>app.getPath('home')));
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
 await page.screenshot({path:'test-results/local-terminal-cross-platform.png'});
 await expect(page.getByRole('alert')).toHaveCount(0);
 console.log(`Local terminal UI passed on ${process.platform}: shell discovery, saved-choice fallback, directory validation, default file sidebar, hide/show, context actions, keyboard menu and real ${shells[0].name} PTY output.`);
}finally{
 if(app)await app.evaluate(({app})=>app.exit(0));
 if(!resolve(directory).startsWith(resolve(tmpdir())+sep))throw new Error('Unexpected test directory');
 await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
