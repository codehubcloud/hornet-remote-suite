import {_electron as electron,expect} from '@playwright/test';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {closeTestApplication} from './session-dialog-helper.mjs';
await mkdir(resolve('.cache'),{recursive:true});const root=await mkdtemp(resolve('.cache/network-response-')),assets=join(root,'静态 资源');await mkdir(assets);await mkdir(join(root,'profile'));
await writeFile(join(assets,'index.html'),'<script src="/ready.js"></script><main>network fixture</main>');await writeFile(join(assets,'ready.js'),'window.assetReady=true;');
await writeFile(join(root,'main.ts'),`import {app,BrowserWindow,protocol,net,session} from 'electron';
import {assetResponse} from ${JSON.stringify(resolve('apps/desktop/main/asset-response.ts'))};
import {createUpdateFetch} from ${JSON.stringify(resolve('apps/desktop/main/update-fetch.ts'))};
app.setPath('userData',${JSON.stringify(join(root,'profile'))});protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
globalThis.failures=[];process.on('uncaughtException',error=>globalThis.failures.push(error.message));
globalThis.events=[];globalThis.fetchTest=createUpdateFetch(options=>{const request=net.request(options);request.on('response',response=>{globalThis.events.push(['response',response.statusCode]);response.on('end',()=>globalThis.events.push(['end']));response.on('error',error=>globalThis.events.push(['body-error',error.message]));});for(const name of ['error','abort','close'])request.on(name,error=>globalThis.events.push([name,error?.message]));return request;});
app.whenReady().then(async()=>{await session.defaultSession.setProxy({mode:'direct'});protocol.handle('app',request=>assetResponse(${JSON.stringify(assets)},request));const win=new BrowserWindow({webPreferences:{sandbox:true,contextIsolation:true}});globalThis.window=win;await win.loadURL('app://hornet/');});`);
await build({entryPoints:[join(root,'main.ts')],outfile:join(root,'main.cjs'),platform:'node',format:'cjs',bundle:true,external:['electron']});
const server=createServer((request,response)=>{
 if(request.url==='/bad'){response.writeHead(700);response.end('invalid');return;}
 if(request.url==='/redirect'){response.writeHead(302,{Location:'/ok'});response.end();return;}
 if(request.url==='/slow'){response.writeHead(200);response.flushHeaders();const timer=setTimeout(()=>response.end('late'),2000);response.on('close',()=>clearTimeout(timer));return;}
 if(request.url?.startsWith('http://proxy-check.invalid/')){response.end('proxy-ok');return;}
 response.end('network-ok');
});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port;
let app;const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
try{
 app=await electron.launch({args:[...(process.platform==='linux'?['--no-sandbox']:[]),join(root,'main.cjs')],env,timeout:60000});const page=await app.firstWindow();await expect.poll(()=>page.evaluate(()=>window.assetReady)).toBe(true);
 const fetch=async(path,options)=>app.evaluate(async(_e,{path,options})=>{try{const response=await globalThis.fetchTest(path,{signal:AbortSignal.timeout(3000),...options});return {status:response.status,body:await response.text()};}catch(error){return {error:error.message};}},{path,options});
 expect(await fetch(url+'/ok')).toEqual({status:200,body:'network-ok'});expect((await fetch(url+'/bad')).error).toContain('Invalid network response status');
 expect(await fetch(url+'/redirect',{redirect:'follow'})).toEqual({status:200,body:'network-ok'});expect(await fetch(url+'/redirect',{redirect:'error'})).toHaveProperty('error');
 expect(await app.evaluate(async(_e,url)=>{try{const response=await globalThis.fetchTest(url,{signal:AbortSignal.timeout(30)});await response.text();return false;}catch{return true;}},url+'/slow')).toBe(true);
 expect(await page.evaluate(async()=>{const response=await window.fetch('/missing.js');return response.status;})).toBe(404);
 await app.evaluate(async({session},port)=>session.defaultSession.setProxy({proxyRules:'http=127.0.0.1:'+port}),server.address().port);
 expect(await fetch('http://proxy-check.invalid/ok')).toEqual({status:200,body:'proxy-ok'});
 expect(await app.evaluate(()=>globalThis.failures)).toEqual([]);expect(await page.locator('main').textContent()).toBe('network fixture');
 console.log('Network response smoke passed: invalid HTTP status rejected without uncaught errors, proxy configuration, redirects, timeout, UTF-8 assets and missing-resource 404.');
}catch(error){if(app)console.error(await app.evaluate(()=>globalThis.events));throw error;}finally{if(app)await closeTestApplication(app);server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(root,{recursive:true,force:true});}
