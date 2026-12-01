import { _electron as electron,expect } from '@playwright/test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp,mkdir,writeFile,rm } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { tmpdir } from 'node:os';
import {dismissStartupSessions,closeTestApplication} from './session-dialog-helper.mjs';

if(process.platform!=='linux')throw new Error('Run this native picker check on Linux with Xvfb and xdotool.');
const run=promisify(execFile);
const xdo=(...args)=>run('xdotool',args,{timeout:10000});
const data=await mkdtemp(join(tmpdir(),'hornet-native-picker-')),directory=join(data,'local');
await mkdir(directory);await writeFile(join(directory,'picker-fixture.txt'),'native directory chooser');
const env={...process.env,HORNET_USER_DATA:join(data,'settings'),HORNET_SMOKE:'1'};
delete env.ELECTRON_RUN_AS_NODE;
let executable=process.env.HORNET_PACKAGED_EXECUTABLE;
if(!executable&&process.argv.includes('--packaged'))executable=resolve('release',process.arch==='arm64'?'linux-arm64-unpacked':'linux-unpacked','hornet-remote-suite');
let app;
try{
 await mkdir('test-results',{recursive:true});
 await xdo('--version');
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:executable?['--no-sandbox']:['--no-sandbox','.'],env,timeout:60000});
 app.process().stdout.on('data',chunk=>process.stdout.write(chunk));
 const page=await app.firstWindow();page.setDefaultTimeout(15000);
 await app.evaluate(({dialog})=>{const show=dialog.showOpenDialog.bind(dialog);dialog.showOpenDialog=async(...args)=>{const result=await show(...args);console.log('Native chooser response:',JSON.stringify(result));return result;};});
 await app.evaluate(({BrowserWindow,app})=>{BrowserWindow.getAllWindows()[0].show();if(app.commandLine.getSwitchValue('xdg-portal-required-version')!=='999')throw new Error('Local native picker was not configured before startup.');});
 await dismissStartupSessions(page,app);
 async function open(){
  // Exercise real IPC and the OS dialog without fabricating picker results.
  await page.evaluate(()=>{
   window.__nativePickerState='pending';window.__nativePickerResult=null;
   void window.hornet.localFiles.choose().then(value=>{window.__nativePickerResult=value;window.__nativePickerState='complete';},error=>{window.__nativePickerState=error.message;});
  });
  let id='';
  await expect.poll(async()=>{try{id=(await xdo('search','--onlyvisible','--name','^选择本地文件工作目录$')).stdout.trim().split(/\s+/)[0];return !!id;}catch{return false;}},{timeout:15000}).toBe(true);
  await xdo('windowfocus','--sync',id);
  console.log('Native directory chooser visible:',id);
  return id;
 }
 await open();await xdo('key','--clearmodifiers','Escape');
 await expect.poll(()=>page.evaluate(()=>window.__nativePickerState)).toBe('complete');
 expect(await page.evaluate(()=>window.__nativePickerResult)).toBeNull();
 const picker=await open();await xdo('key','--window',picker,'--clearmodifiers','ctrl+l');
 await xdo('type','--window',picker,'--clearmodifiers','--delay','1',directory+'/');
 await run('scrot',[resolve('test-results/native-picker-location.png')],{timeout:10000}).catch(()=>{});
 const geometry=(await xdo('getwindowgeometry','--shell',picker)).stdout;
 const width=Number(/^WIDTH=(\d+)$/m.exec(geometry)?.[1]),height=Number(/^HEIGHT=(\d+)$/m.exec(geometry)?.[1]);
 expect(width).toBeGreaterThan(200);expect(height).toBeGreaterThan(200);
 // In bare Xvfb, Enter can activate Cancel rather than the affirmative action.
 // Click GTK's bottom-right Open button; the first click may navigate before
 // the next accepts the folder. Check the returned directory, not just closing.
 for(let attempt=0;attempt<3;attempt++){
  await xdo('mousemove','--window',picker,String(width-48),String(height-24),'click','--clearmodifiers','1');
  try{await expect.poll(()=>page.evaluate(()=>window.__nativePickerState),{timeout:1500}).toBe('complete');break;}catch{if(attempt===2)throw new Error('Native directory chooser did not accept the selected folder.');}
 }
 const selected=await page.evaluate(()=>window.__nativePickerResult);
 expect(selected,'The real native chooser must return the selected directory.').not.toBeNull();
 expect(selected.rootPath).toBe(directory);expect(selected.entries.map(entry=>entry.name)).toEqual(['picker-fixture.txt']);
 expect(await page.evaluate(async rootId=>{const result=await window.hornet.localFiles.list(rootId,'');await window.hornet.localFiles.release(rootId);return result.entries[0].name;},selected.rootId)).toBe('picker-fixture.txt');
 console.log('Linux native file dialogs passed: visible OS picker, cancellation, reopening, directory selection and local file listing.');
}catch(error){
 await run('scrot',[resolve('test-results/native-picker-failure.png')],{timeout:10000}).catch(()=>{});
 throw error;
}finally{
 if(app)await closeTestApplication(app);
 await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
