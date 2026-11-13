import { execFile } from 'node:child_process';
import { readlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import type { LocalTerminalConfig } from '../../packages/contracts/device-terminal';

// Never send probes into the shell input: an editor or password prompt may own it.
function output(file:string,args:string[]):Promise<string>{
 return new Promise((resolve,reject)=>execFile(file,args,{encoding:'utf8',windowsHide:true,timeout:2000,maxBuffer:32768},(error,stdout)=>error?reject(error):resolve(stdout)));
}
function lsofPath(value:string){
 // Apple's lsof escapes backslashes and, in the C locale, UTF-8 bytes.
 const parts:Buffer[]=[];let start=0;
 for(const match of value.matchAll(/\\(?:x([0-9a-f]{2})|([\\bfnrt]))/gi)){
  parts.push(Buffer.from(value.slice(start,match.index),'utf8'),Buffer.from([match[1]?parseInt(match[1],16):({'\\':92,b:8,f:12,n:10,r:13,t:9}[match[2]]!)]));start=match.index+match[0].length;
 }
 parts.push(Buffer.from(value.slice(start),'utf8'));return Buffer.concat(parts).toString('utf8');
}
export function localDirectory(config:LocalTerminalConfig,initial:string,env:NodeJS.ProcessEnv,wslExecutable:string){
 const token=randomUUID(),prefix='\x1b]777;hornet-cwd;'+token+';';
 let pending='',reported:string|null=initial,wsl:{distribution:string;pid:string}|undefined;
 let cached:{at:number;path:string|null}|undefined;
 const args=config.shell==='cmd'?['/d','/k','chcp 65001>nul']:config.shell==='powershell'?['-NoLogo','-NoProfile']:config.shell==='wsl'?[...(config.distribution?['--distribution',config.distribution]:[]),'--cd',initial]:['-i'];
 if(config.shell==='cmd')env.PROMPT='$E]777;hornet-cwd;'+token+';$P$E\\'+(env.PROMPT||'$P$G');
 if(config.shell==='powershell'){
  // PowerShell's provider location need not match the process working directory.
  const script=`$global:HornetOriginalPrompt=$function:prompt; function global:prompt { [Console]::Write([char]27+']777;hornet-cwd;${token};b64:'+[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($executionContext.SessionState.Path.CurrentFileSystemLocation.Path))+[char]7); & $global:HornetOriginalPrompt }`;
  args.push('-NoExit','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64'));
 }
 if(config.shell==='wsl'){
  reported=null;
  // exec retains this PID regardless of the distribution's default shell.
  args.push('--exec','/bin/sh','-c',`printf '\\033]777;hornet-cwd;${token};%s;%s\\007' "$WSL_DISTRO_NAME" "$$"; exec "\${SHELL:-/bin/sh}" -i`);
 }
 function observe(value:string){
  // ConPTY/PTY chunks can split any part of the sequence; keep a bounded tail.
  pending=(pending+value).slice(-32768);
  let start:number;
  while((start=pending.indexOf(prefix))>=0){
   const rest=pending.slice(start+prefix.length),end=rest.search(/\x07|\x1b\\/);
   if(end<0){pending=pending.slice(start);return;}
   const path=rest.slice(0,end);pending=rest.slice(end+(rest[end]==='\x07'?1:2));
   if(config.shell==='wsl'){
    const match=/^([^;\x00-\x1f\\/]+);([1-9]\d*)$/.exec(path);
    if(match)wsl={distribution:match[1],pid:match[2]};
   }else{
    // Console.Write uses PowerShell's console code page. An ASCII envelope
    // preserves Unicode directories even with legacy or explicitly ASCII output.
    const decoded=config.shell==='powershell'?(path.startsWith('b64:')?Buffer.from(path.slice(4),'base64').toString('utf8'):''):path;
    if(decoded&&!/[\x00-\x1f\x7f]/.test(decoded)){reported=decoded;cached=undefined;}
   }
  }
 }
 async function cwd(pid:number):Promise<{path:string|null;reason?:string}>{
  try{
   if(cached&&Date.now()-cached.at<300)return {path:cached.path};
   let path:string|null=reported;
   if(config.shell==='wsl'){
    if(!wsl)return {path:null};
    const linux=(await output(wslExecutable,['--distribution',wsl.distribution,'--exec','readlink','--',`/proc/${wsl.pid}/cwd`])).replace(/\r?\n$/,'');
    if(!linux.startsWith('/')||/[\x00-\x1f\x7f]/.test(linux))return {path:null};
    path='\\\\wsl.localhost\\'+wsl.distribution+linux.replaceAll('/','\\');
   }else if(process.platform==='linux')path=await readlink(`/proc/${pid}/cwd`);
   else if(process.platform==='darwin'){
    const result=await output('/usr/sbin/lsof',['-a','-p',String(pid),'-d','cwd','-Fn']);
    const name=result.split('\n').find(line=>line.startsWith('n'))?.slice(1);path=name?lsofPath(name):null;
   }
   cached={at:Date.now(),path};return {path};
  }catch{return {path:null,reason:'无法读取本地终端当前目录。'};}
 }
 return {args,observe,cwd};
}
