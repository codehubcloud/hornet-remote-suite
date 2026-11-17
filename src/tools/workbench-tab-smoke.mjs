import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { mkdtemp,rm,mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { dismissStartupSessions } from './session-dialog-helper.mjs';
const expect=baseExpect.configure({timeout:20000});
const data=await mkdtemp(join(tmpdir(),'hornet-welcome-'));
const env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
let executable=process.env.HORNET_PACKAGED_EXECUTABLE;
if(!executable&&process.argv.includes('--packaged'))executable=process.platform==='win32'?resolve('release/win-unpacked/Hornet Remote Suite.exe'):process.platform==='darwin'?resolve('release',process.arch==='arm64'?'mac-arm64':'mac','Hornet Remote Suite.app/Contents/MacOS/Hornet Remote Suite'):resolve('release',process.arch==='arm64'?'linux-arm64-unpacked':'linux-unpacked','hornet-remote-suite');
let app,page;
try{
 await mkdir('test-results',{recursive:true});
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});
 page=await app.firstWindow();await dismissStartupSessions(page);
 await app.evaluate(({BrowserWindow})=>{for(const win of BrowserWindow.getAllWindows()){win.webContents.setBackgroundThrottling(false);win.showInactive();}});
 const tab=page.locator('.workspace [data-workbench-tab]'),home=page.getByRole('region',{name:'快速开始',exact:true});
 const menu=async(group,item)=>{await page.getByRole('navigation',{name:'应用菜单'}).getByRole('button',{name:group,exact:true}).click();await page.getByRole('menuitem',{name:item,exact:true}).click();};
 await expect(tab).toHaveCount(1);await expect(home).toBeVisible();await expect(page.locator('.sidebar').getByRole('button',{name:'◈ 工作台',exact:true})).toHaveCount(0);
 await tab.getByRole('button',{name:'关闭 工作台',exact:true}).click();await expect(tab).toHaveCount(0);await expect(home).toHaveCount(0);await expect(page.getByRole('textbox',{name:'搜索主机',exact:true})).toBeVisible();
 await menu('查看','工作台');await menu('查看','工作台');await expect(tab).toHaveCount(1);await expect(home).toBeVisible();
 await page.getByRole('button',{name:'本地终端',exact:true}).click();const dialog=page.getByRole('dialog',{name:'本地终端',exact:true});
 await dialog.getByRole('combobox',{name:'本地 Shell',exact:true}).selectOption(process.platform==='win32'?'cmd':'bash');await dialog.getByRole('button',{name:'打开终端',exact:true}).click();
 const terminal=page.locator('.terminal-cell:visible');await expect(terminal).toBeVisible();const id=await terminal.getAttribute('data-terminal-id');
 await terminal.evaluate(element=>{window.__welcomeTerminal=element;window.__welcomeXterm=element.querySelector('.xterm');});
 await tab.getByRole('button',{name:'关闭 工作台',exact:true}).click();await expect(terminal).toBeVisible();await expect(tab).toHaveCount(0);
 await menu('查看','工作台');await expect(home).toBeVisible();await page.screenshot({path:'test-results/workbench-and-terminal-tabs.png'});await page.keyboard.press('Control+Shift+F4');await expect(tab).toHaveCount(0);await expect(terminal).toBeVisible();
 expect(await terminal.getAttribute('data-terminal-id')).toBe(id);expect(await page.evaluate(()=>window.__welcomeTerminal.isConnected&&window.__welcomeTerminal.querySelector('.xterm')===window.__welcomeXterm)).toBe(true);
 await terminal.locator('.xterm-helper-textarea').focus();await page.keyboard.type('echo WELCOME_SESSION_ALIVE');await page.keyboard.press('Enter');await expect(terminal).toContainText('WELCOME_SESSION_ALIVE');
 await page.locator('.workspace [data-tab-view-id] button').last().click();await expect(page.locator('.terminal-cell')).toHaveCount(0);await expect(tab).toHaveCount(0);await expect(home).toHaveCount(0);
 await menu('查看','工作台');await page.getByRole('button',{name:'新选项卡',exact:true}).click();await menu('文件','关闭当前标签');await expect(tab).toHaveClass(/active/);
 await menu('工具','端口转发');await menu('查看','工作台');await menu('文件','关闭当前标签');await expect(tab).toHaveCount(0);await expect(page.locator('.tabs').getByRole('button',{name:'端口转发',exact:true})).toBeVisible();
 await menu('查看','工作台');await menu('窗口','全部关闭');await expect(tab).toHaveCount(0);await expect(home).toHaveCount(0);await expect(page.locator('.workspace .tab')).toHaveCount(0);
 await menu('查看','工作台');await expect(tab).toHaveCount(1);await expect(home).toBeVisible();await page.screenshot({path:'test-results/workbench-closable-tab.png'});
 console.log('Welcome tab passed: right-hand tab, close/reopen, keyboard/menu close, empty workspace, blank/tool tabs, close-all, unchanged live terminal and input.');
}catch(error){if(page)await page.screenshot({path:'test-results/workbench-tab-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
