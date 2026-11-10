import { _electron as electron,expect } from '@playwright/test';
import { build } from 'esbuild';
import { PNG } from 'pngjs';
import { mkdtemp,mkdir,readFile,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve,sep } from 'node:path';

// Exercise actual xterm row clipping at multiple font sizes and display scales.
const directory=await mkdtemp(join(tmpdir(),'hornet-rendering-'));
await mkdir('test-results',{recursive:true});
await build({stdin:{contents:`
 import { Terminal } from '@xterm/xterm';
 import { terminalFonts,terminalLineHeight } from './apps/desktop/renderer/terminal-preferences';
 let term;
 window.render=async(font,fontSize)=>{
  term?.dispose();document.querySelector('#terminal').replaceChildren();
  term=new Terminal({cols:50,rows:5,fontFamily:terminalFonts[font],fontSize,lineHeight:terminalLineHeight,theme:{background:'#000000',foreground:'#ffffff'}});
  term.open(document.querySelector('#terminal'));
  await new Promise(resolve=>term.write('\\x1b[?25lplain \\x1b[31m_\\x1b[32m_\\x1b[34m_\\x1b[0m file_name.txt\\r\\n\\x1b[1mbold  \\x1b[31m_\\x1b[32m_\\x1b[34m_\\x1b[0m user_name@host:~$',resolve));
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 };
 `,resolveDir:process.cwd(),loader:'js'},bundle:true,platform:'browser',format:'iife',outfile:join(directory,'renderer.js')});
const css=await readFile('node_modules/@xterm/xterm/css/xterm.css','utf8');
await writeFile(join(directory,'index.html'),`<!doctype html><meta charset="utf-8"><style>${css}*{box-sizing:border-box}body{margin:0;background:#000;font-synthesis:none}#terminal{padding:10px}</style><div id="terminal"></div><script src="renderer.js"></script>`);
await writeFile(join(directory,'main.cjs'),`const {app,BrowserWindow}=require('electron');app.commandLine.appendSwitch('force-device-scale-factor',process.argv[2]);app.whenReady().then(()=>{const window=new BrowserWindow({width:1800,height:700,show:false,webPreferences:{backgroundThrottling:false}});window.loadFile(${JSON.stringify(join(directory,'index.html'))});});`);
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
let app;
try{
 for(const scale of [1,1.25,1.5]){
  app=await electron.launch({args:[join(directory,'main.cjs'),String(scale),...(process.platform==='linux'?['--no-sandbox']:[])],env,timeout:30000});const page=await app.firstWindow();
  await page.waitForFunction(()=>typeof window.render==='function');
  expect(await page.evaluate(()=>devicePixelRatio)).toBeCloseTo(scale);
  for(const font of ['cascadia','consolas','courier'])for(const size of [8,14,18,32]){
   await page.evaluate(([font,size])=>window.render(font,size),[font,size]);
   const underscores=page.locator('.xterm-rows span').filter({hasText:/^_$/});await expect(underscores).toHaveCount(6);
   // Map CSS cell bounds into screenshot pixels at this device scale.
   const png=PNG.sync.read(await page.screenshot()),viewport=await page.evaluate(()=>({width:innerWidth,height:innerHeight}));
   const scaleX=png.width/viewport.width,scaleY=png.height/viewport.height;
   for(const span of await underscores.all()){
    const box=await span.evaluate(element=>element.getBoundingClientRect().toJSON());let visible=0;
    for(let y=Math.ceil(box.top*scaleY);y<Math.floor(box.bottom*scaleY);y++)for(let x=Math.ceil(box.left*scaleX);x<Math.floor(box.right*scaleX);x++){
     const i=(y*png.width+x)*4;if(Math.max(png.data[i],png.data[i+1],png.data[i+2])>40)visible++;
    }
    if(!visible)await page.screenshot({path:'test-results/terminal-underscores-failure.png'});
    expect(visible,`Underscore clipped: font=${font}, size=${size}, scale=${scale}`).toBeGreaterThan(0);
   }
  }
  await page.screenshot({path:'test-results/terminal-underscores-'+scale+'.png'});
  await app.close();app=undefined;
 }
 console.log('Terminal rendering passed: plain and bold underscore pixels in all three font families, four sizes and three display scales.');
}finally{
 if(app)await app.close();
 if(!resolve(directory).startsWith(resolve(tmpdir())+sep))throw new Error('Unexpected test directory');
 await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
