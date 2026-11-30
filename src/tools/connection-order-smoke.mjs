import {_electron as electron,expect} from '@playwright/test';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {dismissStartupSessions} from './session-dialog-helper.mjs';
const data=await mkdtemp(join(tmpdir(),'hornet-connection-order-'));
const env={...process.env,HORNET_USER_DATA:data,HORNET_SMOKE:'1'};delete env.ELECTRON_RUN_AS_NODE;
let app;
try{
 const executable=process.env.HORNET_PACKAGED_EXECUTABLE;
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});
 let page=await app.firstWindow();await dismissStartupSessions(page);
 await page.evaluate(async()=>{for(const name of ['Order A','Order B','Order C'])await window.hornet.profiles.save({profileId:crypto.randomUUID(),revision:0,name,host:'127.0.0.1',port:22,username:'tester',group:'默认分组',authType:'password'},0);});
 await page.reload();await expect(page.locator('.sidebar')).toBeVisible();
 const rows=()=>page.locator('.host[data-profile-id]');
 const names=()=>rows().locator('strong').allTextContents();
 const row=name=>rows().filter({hasText:name});
 async function drag(source,target,after){const a=await row(source).boundingBox(),b=await row(target).boundingBox();await page.mouse.move(a.x+60,a.y+a.height/2);await page.mouse.down();await page.mouse.move(a.x+65,a.y+a.height/2,{steps:5});await page.mouse.move(b.x+65,b.y+(after?b.height-4:4),{steps:15});await page.mouse.up();}
 await expect.poll(names).toEqual(['Order A','Order B','Order C']);
 await drag('Order C','Order A',false);await expect.poll(names).toEqual(['Order C','Order A','Order B']);
 await drag('Order C','Order B',true);await expect.poll(names).toEqual(['Order A','Order B','Order C']);
 await page.getByRole('textbox',{name:'搜索主机',exact:true}).fill('Order');await drag('Order B','Order A',false);
 await expect.poll(names).toEqual(['Order B','Order A','Order C']);
 await page.reload();await expect.poll(names).toEqual(['Order B','Order A','Order C']);
 await app.evaluate(({app})=>app.exit(0));app=null;
 app=await electron.launch({...(executable?{executablePath:executable}:{}),args:[...(process.platform==='linux'?['--no-sandbox']:[]),...(!executable?['.']:[])],env,timeout:60000});page=await app.firstWindow();await expect(page.locator('.sidebar')).toBeVisible();await expect.poll(names).toEqual(['Order B','Order A','Order C']);
 console.log('Connection ordering passed: real mouse drag in both directions, filtering, reload and application restart.');
}finally{if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
