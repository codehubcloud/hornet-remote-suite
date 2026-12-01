import { expect } from '@playwright/test';
import {execFile} from 'node:child_process';
const sessionPromptPages=new WeakSet();
export async function presentTestApplication(app){
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);if(window.isMinimized())window.restore();window.show();window.focus();}});
}
// Playwright's close detaches the Node inspector before waiting for exit.
// Direct app.exit can leave Electron waiting indefinitely for that debugger.
// Remove the test window's interactive close prompt only during teardown;
// shutdown-smoke exercises the real production close and cancellation flow.
export async function closeTestApplication(app){
 const child=app.process();if(child.exitCode!==null||child.signalCode!==null)return;
 let timer,resolveExit;const onExit=()=>resolveExit(true),exited=new Promise(resolve=>{resolveExit=resolve;child.once('exit',onExit);});
 const requested=(async()=>{await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows())window.removeAllListeners('close');});await app.close();})().catch(()=>{});
 const closed=await Promise.race([Promise.all([exited,requested]).then(()=>true),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),15000);})]);clearTimeout(timer);child.off('exit',onExit);
 if(!closed){
  console.error('Test application did not close within 15 seconds.');process.exitCode=1;
  if(process.platform==='win32')await new Promise(resolve=>execFile('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,timeout:10000},()=>resolve()));
  else child.kill('SIGKILL');
 }
}
// Unrelated fixtures accept the normal session-close prompt. A test can install
// its own dialog listener to exercise cancellation or inspect the actual message.
function acceptSessionPrompts(page){
 if(sessionPromptPages.has(page))return;sessionPromptPages.add(page);
 page.on('dialog',dialog=>{
  if(page.listeners('dialog').length>1)return;
  const session=/您已连接到 |您已連線至 |You are connected to |接続先: |에 연결되어 있습니다\.|Sie sind mit |Vous êtes connecté à |Está conectado a /.test(dialog.message());
  void(session?dialog.accept():dialog.dismiss());
 });
}
export async function dismissStartupGuide(page){
 const guide=page.getByRole('dialog',{name:'用户使用指引',exact:true});
 await expect(page.getByRole('dialog',{name:/^(用户使用指引|会话)$/})).toBeVisible({timeout:30000});
 if(await guide.isVisible())await guide.getByRole('button',{name:'开始使用',exact:true}).click();
}
// Exercise the normal startup preference so unrelated smoke tests can reach their workspace.
export async function dismissStartupSessions(page,app){
 if(app)await presentTestApplication(app);await page.bringToFront();
 acceptSessionPrompts(page);
 await dismissStartupGuide(page);
 const dialog=page.getByRole('dialog',{name:'会话',exact:true});
 // Assertion timeouts are separate from page.setDefaultTimeout(). Slow CI
 // runners need the same startup allowance as the application launch checks.
 await expect(dialog).toBeVisible({timeout:30000});
 await dialog.getByRole('checkbox').uncheck();
 await dialog.getByRole('button',{name:'关闭',exact:true}).click();
}
