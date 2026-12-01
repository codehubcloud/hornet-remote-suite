import { expect } from '@playwright/test';
const sessionPromptPages=new WeakSet();
export async function presentTestApplication(app){
 await app.evaluate(({BrowserWindow})=>{for(const window of BrowserWindow.getAllWindows()){window.webContents.setBackgroundThrottling(false);if(window.isMinimized())window.restore();window.show();window.focus();}});
}
// Return from the main-process evaluation before exiting it. If the protocol
// stops responding, bound teardown and fail instead of hiding an earlier UI
// timeout behind an indefinitely pending app.exit evaluation.
export async function closeTestApplication(app){
 const child=app.process();if(child.exitCode!==null||child.signalCode!==null)return;
 let timer;const exited=new Promise(resolve=>child.once('exit',()=>resolve(true)));
 void app.evaluate(({app})=>{setImmediate(()=>app.exit(0));}).catch(()=>{});
 const closed=await Promise.race([exited,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),5000);})]);clearTimeout(timer);
 if(!closed){child.kill();console.error('Test application did not exit within 5 seconds.');process.exitCode=1;}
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
