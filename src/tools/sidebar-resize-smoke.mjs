import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { mkdtemp,rm,mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { dismissStartupSessions } from './session-dialog-helper.mjs';
const expect=baseExpect.configure({timeout:15000});
const data=await mkdtemp(join(tmpdir(),'hornet-sidebar-'));
const env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
let executable=process.env.HORNET_PACKAGED_EXECUTABLE;
if(!executable&&process.argv.includes('--packaged'))executable=process.platform==='win32'?resolve('release/win-unpacked/Hornet Remote Suite.exe'):process.platform==='darwin'?resolve('release',process.arch==='arm64'?'mac-arm64':'mac','Hornet Remote Suite.app/Contents/MacOS/Hornet Remote Suite'):resolve('release',process.arch==='arm64'?'linux-arm64-unpacked':'linux-unpacked','hornet-remote-suite');
let app,page;
try{
 await mkdir('test-results',{recursive:true});
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();await dismissStartupSessions(page);
 await app.evaluate(({BrowserWindow})=>{for(const win of BrowserWindow.getAllWindows()){win.webContents.setBackgroundThrottling(false);win.showInactive();}});
 const sidebar=page.locator('.sidebar'),splitter=page.getByRole('separator',{name:'调整连接管理栏宽度',exact:true});
 const width=async()=>Math.round((await sidebar.boundingBox()).width);
 async function drag(delta,button='left'){const box=await splitter.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down({button});await page.mouse.move(box.x+box.width/2+delta,box.y+box.height/2,{steps:12});await page.mouse.up({button});}
 expect(await width()).toBe(248);await drag(140);await expect.poll(width).toBe(388);await drag(-90);await expect.poll(width).toBe(298);
 await drag(80,'right');expect(await width()).toBe(298);
 await drag(-600);await expect.poll(width).toBe(180);await drag(900);await expect.poll(width).toBe(600);
 await splitter.focus();await page.keyboard.press('ArrowLeft');await expect.poll(width).toBe(580);
 await splitter.dblclick();await expect.poll(width).toBe(248);await drag(160);await expect.poll(width).toBe(408);
 await page.getByRole('button',{name:'主机列表',exact:true}).click();await expect(splitter).toHaveCount(0);await expect(sidebar).toBeHidden();
 await page.getByRole('button',{name:'主机列表',exact:true}).click();await expect.poll(width).toBe(408);
 await page.reload();await expect.poll(width).toBe(408);
 const search=page.getByRole('textbox',{name:'搜索主机',exact:true});await search.fill('keep this filter');
 const workspaceWidth=(await page.locator('.workspace').boundingBox()).width;
 await page.getByRole('button',{name:'收起连接管理器',exact:true}).click();await expect.poll(width).toBe(28);await expect(search).toBeHidden();await expect(splitter).toHaveCount(0);
 expect((await page.locator('.workspace').boundingBox()).width).toBeGreaterThan(workspaceWidth);await expect(page.getByRole('button',{name:'展开连接管理器',exact:true})).toHaveAttribute('aria-expanded','false');
 await page.getByRole('button',{name:'展开连接管理器',exact:true}).click();await expect.poll(width).toBe(408);await expect(search).toHaveValue('keep this filter');
 await page.getByRole('button',{name:'收起连接管理器',exact:true}).click();await page.reload();await expect.poll(width).toBe(28);
 await page.getByRole('button',{name:'展开连接管理器',exact:true}).click();await expect.poll(width).toBe(408);await search.clear();
 // A small window constrains the displayed width without losing the preference.
 await splitter.focus();await page.keyboard.press('End');
 await app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];win.setMinimumSize(500,500);win.setSize(800,720);});
 await expect.poll(async()=>Number(await splitter.getAttribute('aria-valuenow'))).toBeLessThan(600);
 expect((await page.locator('.workspace').boundingBox()).width).toBeGreaterThanOrEqual(320);
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1200,800));await expect.poll(width).toBe(600);
 await splitter.dblclick();
 await page.getByRole('button',{name:'收起连接管理器',exact:true}).click();await expect.poll(width).toBe(28);
 await page.getByRole('button',{name:'本地终端',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'本地终端',exact:true});await expect(dialog).toBeVisible();
 await dialog.getByRole('combobox',{name:'本地 Shell',exact:true}).selectOption(process.platform==='win32'?'cmd':'bash');await dialog.getByRole('button',{name:'打开终端',exact:true}).click();
 const terminal=page.locator('.terminal-host:visible');await expect(terminal).toBeVisible();
 await expect(sidebar).toBeVisible();await expect.poll(width).toBe(28);await page.getByRole('button',{name:'展开连接管理器',exact:true}).click();await expect.poll(width).toBe(248);
 await expect(splitter).toBeVisible();await expect(page.locator('.workspace [data-workbench-tab]').getByRole('button',{name:'◈ 工作台',exact:true})).toBeVisible();await expect(search).toBeVisible();
 // Explicit visibility applies to the whole workspace, including the home view.
 await page.getByRole('button',{name:'主机列表',exact:true}).click();await expect(sidebar).toBeHidden();
 await page.getByRole('button',{name:'主机列表',exact:true}).click();await expect(sidebar).toBeVisible();
 await page.locator('.workspace [data-workbench-tab]').getByRole('button',{name:'◈ 工作台',exact:true}).click();await expect(page.getByRole('region',{name:'快速开始',exact:true})).toBeVisible();
 await expect(search).toBeVisible();await page.locator('.workspace [data-tab-view-id] button').first().click();await expect(terminal).toBeVisible();await expect(search).toBeVisible();
 const id=await page.locator('.terminal-cell.selected').getAttribute('data-terminal-id');await drag(120);
 expect(await page.locator('.terminal-cell.selected').getAttribute('data-terminal-id')).toBe(id);
 const expandedWidth=await width();await page.getByRole('button',{name:'收起连接管理器',exact:true}).click();await expect.poll(width).toBe(28);
 await terminal.click();await page.keyboard.type('echo SIDEBAR_SESSION_ALIVE');await page.keyboard.press('Enter');await expect(terminal).toContainText('SIDEBAR_SESSION_ALIVE');
 await page.screenshot({path:'test-results/sidebar-collapsed.png'});
 await page.getByRole('button',{name:'展开连接管理器',exact:true}).click();await expect.poll(width).toBe(expandedWidth);expect(await page.locator('.terminal-cell.selected').getAttribute('data-terminal-id')).toBe(id);
 await page.screenshot({path:'test-results/sidebar-resize.png'});
 console.log('Sidebar resize passed: mouse drag, limits, keyboard, reset, hide/show, reload, window constraints and live terminal continuity.');
}catch(error){if(page)await page.screenshot({path:'test-results/sidebar-resize-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
