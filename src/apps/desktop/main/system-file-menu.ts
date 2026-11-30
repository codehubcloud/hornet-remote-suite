import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { app,shell } from 'electron';
import { AppError } from '../../../packages/core/errors';
export async function systemFileMenu(path:string){
 if(process.platform!=='win32'){shell.showItemInFolder(path);return;}
 const directory=__dirname.replace(/app\.asar(?=[\\/])/,'app.asar.unpacked');
 await new Promise<void>((resolve,reject)=>{
  const child=spawn(join(directory,'NativeHost.exe'),[],{stdio:['pipe','pipe','ignore'],windowsHide:true,shell:false});
  const stop=()=>child.kill();app.once('will-quit',stop);
  let output='';child.stdout.on('data',data=>{if(output.length<65536)output+=data;});
  child.once('error',()=>{app.removeListener('will-quit',stop);reject(new AppError('FILE_MENU','无法打开系统文件菜单。'));});
  child.once('close',code=>{app.removeListener('will-quit',stop);code===0&&output.includes('"completed":true')?resolve():reject(new AppError('FILE_MENU','无法打开系统文件菜单。'));});
  child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify({op:'fileMenu',path})+'\n');
 });
}
