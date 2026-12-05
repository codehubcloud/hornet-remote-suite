import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,readFile,mkdir,rm,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
const root=process.platform==='darwin'?resolve('test-results'):tmpdir();await mkdir(root,{recursive:true});
const data=await realpath(await mkdtemp(join(root,'hornet-app-assoc-test-'))),file=join(data,'space 中文.txt'),marker=join(data,'opened.txt');
let env={...process.env,HORNET_ASSOCIATION_MARKER:marker},registration,macBundle;
const lsregister='/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister';
const run=(exe,args,input)=>{const result=spawnSync(exe,args,{input,env,encoding:'utf8',windowsHide:true,timeout:30000});if(result.error)throw result.error;assert.equal(result.status,0,result.stderr||result.stdout);return result.stdout.replace(/^\uFEFF/,'');};
const native=(op,path,application)=>JSON.parse(process.platform==='win32'?run(resolve('dist/NativeHost.exe'),[],JSON.stringify({op:op==='list'?'associatedApps':'associatedOpen',path,application})+'\n'):run(resolve('dist/AssociatedApps'),[op,path,...(application?[application]:[])]));
try{
 await writeFile(file,'association fixture');
 if(process.platform==='linux'){
  const applications=join(data,'data','applications');await mkdir(applications,{recursive:true});await mkdir(join(data,'config'));
  env={...env,XDG_DATA_HOME:join(data,'data'),XDG_CONFIG_HOME:join(data,'config')};
  const script=join(data,'viewer.cjs');await writeFile(script,'require("fs").writeFileSync(process.env.HORNET_ASSOCIATION_MARKER,process.argv[2]);console.log("Editor console output");setTimeout(()=>{},6000);');
  const quote=value=>'"'+value.replace(/[\\"`$]/g,'\\$&')+'"';
  await writeFile(join(applications,'hornet-fixture.desktop'),'[Desktop Entry]\nType=Application\nName=Hornet Association Fixture\nExec='+quote(process.execPath)+' '+quote(script)+' %f\nMimeType=text/plain;\n');
  await writeFile(join(data,'config','mimeapps.list'),'[Added Associations]\ntext/plain=hornet-fixture.desktop;\n');
 }else if(process.platform==='darwin'){
  macBundle=join(data,'Hornet Association Fixture.app');const contents=join(macBundle,'Contents'),bin=join(contents,'MacOS');await mkdir(bin,{recursive:true});
  const source=join(data,'viewer.m');await writeFile(source,'#import <AppKit/AppKit.h>\n@interface Delegate:NSObject<NSApplicationDelegate>@end\n@implementation Delegate\n-(void)application:(NSApplication*)app openFiles:(NSArray<NSString*>*)files{[[files firstObject] writeToFile:@'+JSON.stringify(marker)+' atomically:YES encoding:NSUTF8StringEncoding error:nil];[app terminate:nil];}\n@end\nint main(){@autoreleasepool{NSApplication*app=[NSApplication sharedApplication];Delegate*d=[Delegate new];[app setDelegate:d];[app run];}return 0;}');
  run('clang',[source,'-framework','AppKit','-o',join(bin,'Viewer')]);
  await writeFile(join(contents,'Info.plist'),'<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>Viewer</string><key>CFBundleIdentifier</key><string>com.hornet.association-fixture.'+basename(data)+'</string><key>CFBundleName</key><string>Hornet Association Fixture</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleDocumentTypes</key><array><dict><key>CFBundleTypeExtensions</key><array><string>txt</string></array><key>CFBundleTypeRole</key><string>Editor</string><key>LSHandlerRank</key><string>Alternate</string></dict></array></dict></plist>');
  const plist=join(contents,'Info.plist');await writeFile(plist,(await readFile(plist,'utf8')).replace('<key>CFBundleDocumentTypes</key>','<key>CFBundleVersion</key><string>1</string><key>NSPrincipalClass</key><string>NSApplication</string><key>CFBundleDocumentTypes</key>').replace('<key>CFBundleTypeExtensions</key>','<key>LSItemContentTypes</key><array><string>public.plain-text</string><string>public.text</string></array><key>CFBundleTypeExtensions</key>'));
  console.log('Private application registration: '+run(lsregister,['-f',macBundle]).trim());
 }else if(process.platform==='win32'){
  const suffix=basename(data).replaceAll('-',''),extension='.'+suffix,progId='Hornet.AssociationFixture.'+suffix,exe=join(data,'FixtureViewer.exe'),source=join(data,'viewer.cs');
  await writeFile(source,'using System;using System.IO;[assembly:System.Reflection.AssemblyTitle("Hornet Association Fixture")]public class Viewer{[STAThread]public static void Main(string[] args){File.WriteAllText(Environment.GetEnvironmentVariable("HORNET_ASSOCIATION_MARKER"),args[0]);}}');
  run(join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319','csc.exe'),['/nologo','/target:winexe','/out:'+exe,source]);
  registration={extension,progId};
  run('reg.exe',['add','HKCU\\Software\\Classes\\'+progId+'\\shell\\open\\command','/ve','/t','REG_SZ','/d','"'+exe+'" "%1"','/f']);
  run('reg.exe',['add','HKCU\\Software\\Classes\\'+extension+'\\OpenWithProgids','/v',progId,'/t','REG_SZ','/d','','/f']);
  // Query a real common type too; do not change its associations or launch it.
  const common=native('list',file);assert.ok(Array.isArray(common.apps));assert.ok(common.apps.length>0,'No system text-file associations returned');
  const custom=join(data,'space 中文'+extension);await writeFile(custom,'fixture');registration.file=custom;
 }
 const target=registration?.file??file;let apps=native('list',target).apps;
 if(macBundle){const deadline=Date.now()+5000;while(!apps.some(app=>app.id===macBundle)&&Date.now()<deadline){await new Promise(r=>setTimeout(r,250));apps=native('list',target).apps;}}
 assert.ok(Array.isArray(apps));assert.ok(apps.length>0,'No native file associations returned');
 for(const app of apps){assert.equal(typeof app.id,'string');assert.equal(typeof app.name,'string');assert.ok(app.name.length);}
 {
  const app=process.platform==='linux'?apps.find(app=>app.id==='hornet-fixture.desktop'):process.platform==='darwin'?apps.find(app=>app.id===macBundle):apps.find(app=>/FixtureViewer\.exe$/i.test(app.id)||app.name.includes('Fixture'));assert.ok(app,'Private association missing: '+JSON.stringify({macBundle,apps}));
  const started=Date.now();assert.equal(native('open',target,app.id).completed,true);
  if(process.platform==='linux')assert.ok(Date.now()-started<5000,'Opening waited for the editor to exit');
  const deadline=Date.now()+15000;let opened;while(Date.now()<deadline){try{opened=await readFile(marker,'utf8');break;}catch{await new Promise(r=>setTimeout(r,100));}}
  assert.equal(await realpath(opened),await realpath(target));
 }
 console.log('Native associated applications passed: real enumeration, private association launch and intact Unicode file path.');
 if(process.platform==='win32')await import('./windows-editors-smoke.mjs');
}finally{
 if(macBundle)run(lsregister,['-u',macBundle]);
 if(registration)for(const name of [registration.extension,registration.progId])run('reg.exe',['delete','HKCU\\Software\\Classes\\'+name,'/f']);
 if(dirname(resolve(data))===await realpath(root)&&basename(data).startsWith('hornet-app-assoc-test-'))await rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
