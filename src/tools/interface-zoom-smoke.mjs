import { _electron as electron,expect as baseExpect } from '@playwright/test';
import { mkdtemp,mkdir,rm } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { dismissStartupSessions,presentTestApplication,closeTestApplication } from './session-dialog-helper.mjs';
const expect=baseExpect.configure({timeout:30000});
await mkdir('test-results',{recursive:true});await build({entryPoints:['tests/fixtures/ssh-server.ts'],outfile:'test-results/interface-zoom-fixture.cjs',bundle:true,platform:'node',format:'cjs',external:['ssh2']});
const server=await createRequire(import.meta.url)(resolve('test-results/interface-zoom-fixture.cjs')).sshFixture();
const data=await mkdtemp(join(tmpdir(),'hornet-zoom-ui-')),env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
let app,page,primaryId;
const launch=async()=>{const launched=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});await launched.firstWindow();await presentTestApplication(launched);return launched;};
const level=()=>app.evaluate(({BrowserWindow},id)=>BrowserWindow.fromId(id).webContents.getZoomLevel(),primaryId);
const press=(key,shift=false)=>app.evaluate(({BrowserWindow},{id,key,shift})=>{const contents=BrowserWindow.fromId(id).webContents;for(const type of ['keyDown','keyUp'])contents.sendInputEvent({type,keyCode:key,modifiers:['control',...(shift?['shift']:[])]});},{id:primaryId,key,shift});
try{
 app=await launch();page=await app.firstWindow();primaryId=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].id);await dismissStartupSessions(page,app);
 const address=page.getByLabel('快速连接地址',{exact:true});await address.fill('unchanged');await address.focus();
 const ratio=await page.evaluate(()=>devicePixelRatio);
 await press('=');await expect.poll(level).toBe(0.5);await expect(address).toHaveValue('unchanged');await expect.poll(()=>page.evaluate(()=>devicePixelRatio)).toBeGreaterThan(ratio);
 await press('+',true);await expect.poll(level).toBe(1);
 await press('-');await expect.poll(level).toBe(0.5);
 await press('0');await expect.poll(level).toBe(0);
 console.log('Whole-interface zoom works with focused input and native keyboard events.');
 await address.fill('tester@127.0.0.1:'+server.port);await page.locator('.quick-connect-bar').getByRole('button',{name:'连接',exact:true}).click();await page.getByLabel('名称',{exact:true}).fill('Zoom fixture');await page.getByRole('button',{name:'保存并连接',exact:true}).click();
 await page.getByLabel('认证信息',{exact:true}).fill('test-password');await page.getByRole('button',{name:'继续连接',exact:true}).click();await page.getByRole('button',{name:'已核对，信任此主机',exact:true}).click();
 const terminal=page.locator('.terminal-cell.selected'),input=terminal.locator('.xterm-helper-textarea');await expect(input).toBeAttached();await input.focus();
 await expect.poll(()=>server.shellSizes.length).toBeGreaterThan(0);
 // The fixture initially records the requested PTY size (120 columns), before
 // xterm has fitted the connected layout. Complete a zoom/restore round trip
 // and wait for both resize messages before taking the comparison baseline.
 await page.evaluate(()=>document.fonts.ready.then(()=>{}));
 const initialColumns=server.shellSizes[0][1].cols;
 await press('=');await expect.poll(level).toBe(0.5);await expect.poll(()=>server.shellSizes[0][1].cols).toBeLessThan(initialColumns);
 const fittedZoomColumns=server.shellSizes[0][1].cols;
 await press('0');await expect.poll(level).toBe(0);await expect.poll(()=>server.shellSizes[0][1].cols).toBeGreaterThan(fittedZoomColumns);
 const columns=server.shellSizes[0][1].cols,wire=JSON.stringify(server.shellInputs),terminalId=await terminal.getAttribute('data-terminal-id');
 await terminal.evaluate(node=>{window.__zoomXterm=node.querySelector('.xterm');});
 await press('=');await expect.poll(level).toBe(0.5);await expect.poll(()=>server.shellSizes[0][1].cols).toBeLessThan(columns);
 await press('0');await expect.poll(level).toBe(0);await expect.poll(()=>server.shellSizes[0][1].cols).toBe(columns);
 expect(await terminal.getAttribute('data-terminal-id')).toBe(terminalId);expect(await page.evaluate(()=>window.__zoomXterm.isConnected)).toBe(true);expect(JSON.stringify(server.shellInputs)).toBe(wire);expect(server.shellCount).toBe(1);
 await page.keyboard.type('echo ZOOM_INPUT_OK');await page.keyboard.press('Enter');await expect.poll(()=>JSON.stringify(server.shellInputs)).toContain('ZOOM_INPUT_OK');
 // Chromium input events also support numpad key codes.
 await press('numadd');
 await expect.poll(level).toBe(0.5);
 await page.evaluate(()=>window.hornet.workbench.create());await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length)).toBe(2);
 await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().map(w=>w.webContents.getZoomLevel()))).toEqual([0.5,0.5]);
 await app.evaluate(({BrowserWindow},id)=>BrowserWindow.getAllWindows().find(w=>w.id!==id).destroy(),primaryId);
 await page.reload();await expect(page.locator('.app-shell')).toBeVisible();await expect.poll(level).toBe(0.5);
 await closeTestApplication(app);app=await launch();page=await app.firstWindow();primaryId=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].id);await expect(page.locator('.app-shell')).toBeVisible();await expect.poll(level).toBe(0.5);
 await press('0');await expect.poll(level).toBe(0);
 console.log('Interface zoom passed: whole-page DPR, input focus, Ctrl +/=/-/0, numpad, unchanged live SSH input/session, terminal resize, new window, reload and restart persistence.');
}catch(error){if(page)await page.screenshot({path:'test-results/interface-zoom-failure.png',timeout:5000}).catch(()=>{});throw error;}
finally{try{if(app)await closeTestApplication(app);}finally{await server.close();await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}}
