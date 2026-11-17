import { _electron as electron,expect } from '@playwright/test';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtemp,mkdir,rm } from 'node:fs/promises';
import { join,resolve,sep } from 'node:path';
import { tmpdir } from 'node:os';
import { dismissStartupSessions } from './session-dialog-helper.mjs';

await mkdir('test-results',{recursive:true});
await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/tab-reorder-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/tab-reorder-fixture.cjs')).sshFixture();
const directory=await mkdtemp(join(tmpdir(),'hornet-tab-reorder-'));
const env={...process.env,HORNET_USER_DATA:directory,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
let executable=process.env.HORNET_PACKAGED_EXECUTABLE;
if(!executable&&process.argv.includes('--packaged'))executable=process.platform==='win32'?resolve('release/win-unpacked/Hornet Remote Suite.exe'):process.platform==='darwin'?resolve('release',process.arch==='arm64'?'mac-arm64':'mac','Hornet Remote Suite.app/Contents/MacOS/Hornet Remote Suite'):resolve('release',process.arch==='arm64'?'linux-arm64-unpacked':'linux-unpacked','hornet-remote-suite');
let app;
try{
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});
 const page=await app.firstWindow();page.setDefaultTimeout(20000);await dismissStartupSessions(page);
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);window.showInactive();}});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.evaluate(()=>{window.__tabDragEvents=[];for(const type of ['dragstart','dragover','drop','dragend'])document.addEventListener(type,event=>{window.__tabDragEvents.push({type,id:event.target.closest?.('[data-tab-view-id]')?.dataset.tabViewId,x:event.clientX,y:event.clientY,accepted:event.defaultPrevented});window.__tabDragEvents=window.__tabDragEvents.slice(-40);});});
 const quick=async text=>{await page.getByLabel('快速连接地址',{exact:true}).fill(text);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();};
 await quick('tester@127.0.0.1:'+server.port);await page.getByLabel('名称',{exact:true}).fill('Drag fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();
 await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();
 await expect(page.locator('.terminal-cell')).toContainText('fixture ready');await quick('Drag fixture');await expect(page.locator('.terminal-cell')).toHaveCount(2);
 await page.locator('.terminal-cell.selected').getByRole('button',{name:'打开文件',exact:true}).click();await expect(page.locator('.file-workspace')).toBeVisible();
 const tab=id=>page.locator('[data-tab-view-id="'+id+'"]'),title=id=>tab(id).locator('button').first();
 const order=()=>page.locator('.workspace>.tabs [data-tab-view-id]').evaluateAll(tabs=>tabs.map(tab=>tab.dataset.tabViewId));
 const initial=await order();expect(initial).toHaveLength(3);const [first,second,files]=initial;
 await page.evaluate(()=>{window.__originalViews=Array.from(document.querySelectorAll('.terminal-cell,.view[data-view-id]')).map(element=>({element,id:element.dataset.terminalId??element.dataset.viewId,xterm:element.querySelector('.xterm')}));});
 const identity=async()=>{
  expect(await page.evaluate(()=>window.__originalViews.every(({element,id,xterm})=>element.isConnected&&(element.dataset.terminalId??element.dataset.viewId)===id&&element.querySelector('.xterm')===xterm))).toBe(true);
  expect(server.shellCount).toBe(2);expect(server.authCount).toBe(1);
 };
 const drag=async(source,target,after=false)=>{const box=await tab(target).boundingBox();await title(source).dragTo(tab(target),{targetPosition:{x:box.width*(after?.8:.2),y:box.height/2}});};
 await drag(files,first);await expect.poll(order).toEqual([files,first,second]);await expect(tab(files)).toHaveClass(/active/);await identity();
 await drag(first,second,true);await expect.poll(order).toEqual([files,second,first]);await expect(tab(files)).toHaveClass(/active/);await identity();
 await drag(second,files);await expect.poll(order).toEqual([second,files,first]);await identity();
 // A cancelled drag and unrelated file drops must leave the order intact.
 const cancelled=await order(),sourceBox=await title(files).boundingBox(),targetBox=await tab(first).boundingBox();
 await page.mouse.move(sourceBox.x+sourceBox.width/2,sourceBox.y+sourceBox.height/2);await page.mouse.down();await page.mouse.move(targetBox.x+targetBox.width*.75,targetBox.y+targetBox.height/2,{steps:12});await page.keyboard.press('Escape');await page.mouse.up();
 await expect.poll(order).toEqual(cancelled);await expect(page.locator('.tab-drop-marker')).toHaveCount(0);
 const strip=page.locator('.workspace>.tabs');await strip.evaluate(element=>{element.style.maxWidth='380px';element.scrollLeft=0;});
 const start=await title(second).boundingBox(),edge=await strip.boundingBox();
 await page.mouse.move(start.x+start.width/2,start.y+start.height/2);await page.mouse.down();await page.mouse.move(start.x+start.width/2+10,start.y+start.height/2,{steps:3});await page.mouse.move(edge.x+edge.width-5,edge.y+edge.height/2,{steps:12});
 await expect.poll(()=>strip.evaluate(element=>element.scrollLeft)).toBeGreaterThan(0);await page.keyboard.press('Escape');await page.mouse.up();
 await expect(page.locator('.tabs-dragging')).toHaveCount(0);await expect.poll(order).toEqual(cancelled);await strip.evaluate(element=>{element.style.maxWidth='';element.scrollLeft=0;});
 await tab(first).evaluate(element=>{const transfer=new DataTransfer();transfer.setData('text/plain','unrelated file');element.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer}));element.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));});
 await expect.poll(order).toEqual(cancelled);await identity();
 await title(first).click();await page.locator('.terminal-cell.selected .xterm-helper-textarea').focus();await page.keyboard.type('after-reorder');await expect.poll(()=>server.shellInputs.find(([pid])=>pid===1001)?.[1]).toContain('after-reorder');
 await page.screenshot({path:'test-results/tab-reorder-mixed.png'});
 // Three terminals leave two peer tabs in one pane after creating a group.
 await quick('Drag fixture');await expect.poll(()=>server.shellCount).toBe(3);const third=(await order()).at(-1);
 await expect(page.locator('.terminal-cell.selected .terminal-host')).toContainText('fixture ready');
 await title(third).click({button:'right'});
 // Live output scrolls the terminal without moving its title or context menu.
 server.writeShell(1003,'\r\n'+Array.from({length:80},(_,i)=>'background-menu-'+i).join('\r\n')+'\r\n');
 await expect(page.locator('.terminal-cell.selected .terminal-host')).toContainText('background-menu-79');
 await page.locator('.terminal-cell.selected .terminal-host').evaluate(element=>element.dispatchEvent(new Event('scroll')));
 await expect(page.getByRole('menu',{name:'终端标题菜单',exact:true})).toBeVisible();await page.getByRole('menu',{name:'终端标题菜单',exact:true}).getByRole('menuitem',{name:'新选项卡组',exact:true}).hover();
 await page.getByRole('menu',{name:'新选项卡组',exact:true}).getByRole('menuitem',{name:'垂直分割',exact:true}).click();await expect(page.locator('.terminal-cell:visible')).toHaveCount(2);
 const peers=tab(first).locator('..'),peerOrder=()=>peers.locator('[data-tab-view-id]').evaluateAll(tabs=>tabs.map(tab=>tab.dataset.tabViewId));
 const before=await peerOrder();expect(before).toEqual([second,first]);await drag(first,second);await expect.poll(peerOrder).toEqual([first,second]);await expect(tab(third)).toHaveClass(/active/);
 // Dragging across panes cannot silently merge groups or alter the split.
 await drag(first,third);await expect.poll(peerOrder).toEqual([first,second]);await expect(page.locator('.terminal-cell:visible')).toHaveCount(2);expect(server.shellCount).toBe(3);
 await title(first).click();await title(first).click({button:'right'});await page.getByRole('menu',{name:'终端标题菜单',exact:true}).getByRole('menuitem',{name:'锁',exact:true}).click();
 await expect(tab(first).locator('button').last()).toBeDisabled();await drag(first,second,true);await expect.poll(peerOrder).toEqual([second,first]);
 await title(second).click();await page.getByRole('navigation',{name:'应用菜单'}).getByRole('button',{name:'窗口',exact:true}).click();await page.getByRole('menuitem',{name:'取消分屏',exact:true}).click();
 await title(files).click();await tab(files).locator('button').last().click();await expect(tab(files)).toHaveCount(0);await expect(page.locator('.terminal-cell')).toHaveCount(3);
 expect(errors).toEqual([]);await expect(page.locator('.error-banner')).toHaveCount(0);
 console.log('Tab drag ordering passed: mixed files/terminals, both directions, cancellation, edge scrolling, unrelated drops, active view and live sessions preserved, pane-local sorting, cross-pane isolation, locked tabs and close buttons.');
}catch(error){if(app){const page=await app.firstWindow();console.log(await page.evaluate(()=>window.__tabDragEvents).catch(()=>[]));await page.screenshot({path:'test-results/tab-reorder-failure.png',timeout:5000}).catch(()=>{});}throw error;}
finally{
 if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await server.close();
 if(!resolve(directory).startsWith(resolve(tmpdir())+sep))throw new Error('Unexpected test directory');
 await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
