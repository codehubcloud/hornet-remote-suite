import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,realpath} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const data=await realpath(await mkdtemp(join(tmpdir(),'hornet-editors-'))),key='Software\\HornetEditorTest\\'+randomUUID(),marker=join(data,'opened.txt');
const run=(exe,args,input,env=process.env)=>{const result=spawnSync(exe,args,{input,env,encoding:'utf8',windowsHide:true,timeout:30000});if(result.error)throw result.error;assert.equal(result.status,0,result.stderr||result.stdout);return result.stdout;};
const csc=join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),harness=join(data,'Harness.exe'),editor=join(data,'notepad++.exe');
try{
 await writeFile(join(data,'Editor.cs'),'using System;using System.IO;class Editor{static void Main(string[] args){File.WriteAllText(Environment.GetEnvironmentVariable("HORNET_EDITOR_MARKER"),args[0]);}}');
 run(csc,['/nologo','/target:winexe','/out:'+editor,join(data,'Editor.cs')]);
 await writeFile(join(data,'Harness.cs'),`using System;using Microsoft.Win32;using System.Runtime.InteropServices;using System.Web.Script.Serialization;
class Harness{[DllImport("advapi32.dll")]static extern int RegOverridePredefKey(IntPtr predefined,IntPtr replacement);
static void Main(string[] args){using(var root=Registry.CurrentUser.OpenSubKey(args[0])){var hkcu=new IntPtr(unchecked((int)0x80000001));if(RegOverridePredefKey(hkcu,root.Handle.DangerousGetHandle())!=0)throw new Exception("Override failed");try{Console.WriteLine(new JavaScriptSerializer().Serialize(ShellAssociations.Run(args[1],args.Length>2?args[2]:null)));}finally{RegOverridePredefKey(hkcu,IntPtr.Zero);}}}}`);
 run(csc,['/nologo','/out:'+harness,'/reference:System.Web.Extensions.dll',join(data,'Harness.cs'),resolve('services/native/ShellAssociations.cs')]);
 run('reg.exe',['add','HKCU\\'+key+'\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\notepad++.exe','/ve','/d',editor,'/f']);
 for(const name of ['unknown.anything','no_extension','.bashrc','space 中文.bin']){const file=join(data,name);await writeFile(file,'fixture');const apps=JSON.parse(run(harness,[key,file])).apps;assert.ok(apps.some(app=>app.id==='hornet.editor.notepad'));assert.equal(apps.filter(app=>app.id==='hornet.editor.notepadpp').length,1);}
 const target=join(data,'space 中文.bin');assert.equal(JSON.parse(run(harness,[key,target,'hornet.editor.notepadpp'],undefined,{...process.env,HORNET_EDITOR_MARKER:marker})).completed,true);
 const expected=await realpath(target),end=Date.now()+10000;while(Date.now()<end){try{if(await realpath(await readFile(marker,'utf8'))===expected)break;}catch{}await new Promise(resolve=>setTimeout(resolve,100));}assert.equal(await realpath(await readFile(marker,'utf8')),expected);
 console.log('Windows universal editors passed: every extension, installed Notepad++ via isolated registry view, exact Unicode path launch.');
}finally{
 run('reg.exe',['delete','HKCU\\'+key,'/f']);
 if(dirname(resolve(data))===await realpath(tmpdir()))await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
