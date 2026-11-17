import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtemp,mkdir,rm } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { dismissStartupSessions } from './session-dialog-helper.mjs';
const expect=baseExpect.configure({timeout:20000});
await mkdir('test-results',{recursive:true});
await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/grid-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/grid-fixture.cjs')).sshFixture();
const data=await mkdtemp(join(tmpdir(),'hornet-grid-')),env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
let executable=process.env.HORNET_PACKAGED_EXECUTABLE;
if(!executable&&process.argv.includes('--packaged'))executable=process.platform==='win32'?resolve('release/win-unpacked/Hornet Remote Suite.exe'):process.platform==='darwin'?resolve('release',process.arch==='arm64'?'mac-arm64':'mac','Hornet Remote Suite.app/Contents/MacOS/Hornet Remote Suite'):resolve('release',process.arch==='arm64'?'linux-arm64-unpacked':'linux-unpacked','hornet-remote-suite');
let app,page;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(20000);await dismissStartupSessions(page);
 await app.evaluate(({BrowserWindow})=>{for(const win of BrowserWindow.getAllWindows()){win.webContents.setBackgroundThrottling(false);win.showInactive();}});
 const menu=async(group,item)=>{await page.getByRole('navigation',{name:'应用菜单'}).getByRole('button',{name:group,exact:true}).click();await page.getByRole('menuitem',{name:item,exact:true}).click();};
 const quick=async text=>{await page.getByLabel('快速连接地址',{exact:true}).fill(text);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();};
 await quick('tester@127.0.0.1:'+server.port);await page.getByLabel('名称',{exact:true}).fill('Grid fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();
 await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();await expect(page.locator('.terminal-cell')).toContainText('fixture ready');
 await expect(page.getByRole('textbox',{name:'搜索主机',exact:true})).toBeVisible();await expect(page.locator('.workspace [data-workbench-tab]').getByRole('button',{name:'◈ 工作台',exact:true})).toBeVisible();await expect(page.locator('.sidebar [data-workbench-tab]')).toHaveCount(0);
 await page.screenshot({path:'test-results/connected-sidebar.png'});
 await quick('Grid fixture');await expect(page.locator('.terminal-cell')).toHaveCount(2);
 await page.getByRole('button',{name:'本地终端',exact:true}).click();const dialog=page.getByRole('dialog',{name:'本地终端',exact:true});await dialog.getByRole('combobox',{name:'本地 Shell',exact:true}).selectOption(process.platform==='win32'?'cmd':'bash');await dialog.getByRole('button',{name:'打开终端',exact:true}).click();await expect(page.locator('.terminal-cell')).toHaveCount(3);
 const globalTabs=page.locator('.workspace>.tabs'),allTabs=page.locator('.workspace [data-tab-view-id]'),ids=()=>allTabs.evaluateAll(tabs=>tabs.map(tab=>tab.dataset.tabViewId));
 let initial=await ids();const [ssh,,local]=initial;
 await globalTabs.locator('[data-tab-view-id="'+ssh+'"] button').first().click();await page.locator('.terminal-cell.selected').getByRole('button',{name:'打开文件',exact:true}).click();await expect(page.locator('.file-workspace')).toBeVisible();
 await menu('文件','新建本地选项卡');await expect(page.locator('.local-file-browser:visible')).toBeVisible();initial=await ids();expect(initial).toHaveLength(5);
 await page.evaluate(()=>{window.__gridOriginals=Array.from(document.querySelectorAll('.terminal-cell,.view[data-view-id]')).map(element=>({element,xterm:element.querySelector('.xterm')}));});
 const identity=async()=>{expect(await page.evaluate(()=>window.__gridOriginals.every(({element,xterm})=>element.isConnected&&element.querySelector('.xterm')===xterm))).toBe(true);expect(server.shellCount).toBe(2);};
 await menu('窗口','网格分割');const cells=page.locator('.terminal-cell:visible,.grid-file-cell:visible'),empty=page.locator('.workspace-grid-controls>.grid-empty-cell');await expect(cells).toHaveCount(5);await expect(empty).toHaveCount(1);
 async function inGrid(){const content=await page.locator('.content').boundingBox();for(const cell of await cells.all()){await expect(cell).toBeInViewport();const box=await cell.boundingBox();expect(box.x).toBeGreaterThanOrEqual(content.x-1);expect(box.y).toBeGreaterThanOrEqual(content.y-1);expect(box.x+box.width).toBeLessThanOrEqual(content.x+content.width+1);expect(box.y+box.height).toBeLessThanOrEqual(content.y+content.height+1);}}
 await inGrid();
 async function paneTitles(){await expect(globalTabs).toHaveCount(0);const expected=await cells.count();await expect(allTabs).toHaveCount(expected);for(const cell of await cells.all())await expect(cell.locator(':scope > .tabs [data-tab-view-id]')).toHaveCount(1);}
 await paneTitles();const workbench=page.locator('.workspace [data-workbench-tab]').getByRole('button',{name:'◈ 工作台',exact:true});await expect(workbench).toBeVisible();await expect(page.locator('.workspace [data-workbench-tab]')).toHaveCount(1);
 await workbench.click();await expect(page.getByRole('region',{name:'快速开始',exact:true})).toBeVisible();await expect(page.locator('[data-workbench-tab]')).toHaveClass(/active/);await globalTabs.locator('[data-tab-view-id="'+initial[3]+'"] button').first().click();await paneTitles();await identity();
 await page.getByRole('button',{name:'关闭 工作台',exact:true}).click();await expect(workbench).toHaveCount(0);await paneTitles();await identity();await menu('查看','工作台');await expect(workbench).toBeVisible();await globalTabs.locator('[data-tab-view-id="'+initial[3]+'"] button').first().click();await paneTitles();await identity();
 const pane=id=>page.locator('.terminal-cell,.grid-file-cell').filter({has:page.locator('[data-tab-view-id="'+id+'"]')});
 const file=initial[3],filePane=pane(file);await expect(filePane).toBeVisible();
 const source=filePane.locator('[data-tab-view-id="'+file+'"] button').first();await source.dragTo(empty.first());await expect(filePane).toHaveAttribute('data-grid-index','5');await identity();
 const target=pane(ssh),targetIndex=await target.getAttribute('data-grid-index');await source.dragTo(target.locator('.terminal-host'),{targetPosition:{x:40,y:60}});await expect(filePane).toHaveAttribute('data-grid-index',targetIndex);await expect(target).toHaveAttribute('data-grid-index','5');await identity();
 const column=page.getByRole('separator',{name:'调整网格列宽',exact:true}).first(),row=page.getByRole('separator',{name:'调整网格行高',exact:true}).first();
 async function resize(divider,dx,dy){const box=await divider.boundingBox(),x=box.x+box.width*(dy?.25:.5),y=box.y+box.height*(dx?.25:.5);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:10});await page.mouse.up();}
 const beforeColumn=Number(await column.getAttribute('aria-valuenow')),beforeRow=Number(await row.getAttribute('aria-valuenow'));await resize(column,60,0);expect(Number(await column.getAttribute('aria-valuenow'))).toBeGreaterThan(beforeColumn);await resize(row,0,40);expect(Number(await row.getAttribute('aria-valuenow'))).toBeGreaterThan(beforeRow);await identity();
 await pane(local).locator('[data-tab-view-id="'+local+'"] button').first().click();await pane(local).locator('.terminal-host').click();await page.keyboard.type('echo GRID_SESSION_ALIVE');await page.keyboard.press('Enter');await expect(pane(local)).toContainText('GRID_SESSION_ALIVE');
 // File tabs participate in count changes just like terminals.
 await source.click();await menu('文件','新建本地选项卡');await expect(cells).toHaveCount(6);await expect(empty).toHaveCount(0);
 await menu('文件','新建本地选项卡');await expect(cells).toHaveCount(7);await expect(empty).toHaveCount(2);await expect(page.getByRole('separator',{name:'调整网格行高',exact:true})).toHaveCount(2);await expect(page.getByRole('separator',{name:'调整网格列宽',exact:true})).toHaveCount(2);await identity();
 await inGrid();await page.screenshot({path:'test-results/workspace-grid.png'});
 for(let n=8;n<=9;n++){await menu('文件','新建本地选项卡');await expect(cells).toHaveCount(n);await expect(empty).toHaveCount(9-n);}
 for(let n=8;n>=5;n--){const last=(await ids()).at(-1);await page.locator('.workspace [data-tab-view-id="'+last+'"] button').last().click();await expect(cells).toHaveCount(n);await expect(empty).toHaveCount((n<=6?6:9)-n);await paneTitles();}
 await identity();
 await menu('窗口','取消分屏');await expect(page.locator('.workspace-grid-controls')).toHaveCount(0);await identity();
 console.log('Mixed workspace grid passed: SSH/local terminals, remote/local files, 5/6/7 views, empty moves, swaps, draggable row/column sizes and live session identity.');
}catch(error){if(page)await page.screenshot({path:'test-results/workspace-grid-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await server.close();await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
