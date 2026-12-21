import { it,expect,vi } from 'vitest';
import { createHash } from 'node:crypto';
import { AppError } from '../../packages/core/errors';
import { mkdtemp,writeFile,readFile,rm,mkdir,symlink,realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ExternalEditor } from '../../apps/desktop/main/external-editor';
import { PathGrants } from '../../packages/security/path-grants';
import type { TaskSnapshot } from '../../packages/contracts';
import type { TransferContext } from '../../services/file/tree-transfers';
it('uses an explicit working copy for binary files and grants reviewed uploads',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-external-')),grants=new PathGrants(),launch=vi.fn(),release=vi.fn();
 const cache=join(root,'cache'),alias=join(root,'cache link');await mkdir(cache);await symlink(cache,alias,'junction');
 const content=Buffer.alloc(256*1024,65),remotePath='/space name/large;$(file).txt';
 const call=async<T>(method:string,payload?:unknown,context?:TransferContext):Promise<T>=>{
  if(method==='connection.retain')return {leaseId:'lease'} as T;
  if(method==='connection.release'){release(payload);return undefined as T;}
  if(method==='file.read')throw new AppError('FILE_BINARY','binary');
  expect(method).toBe('transfer.start');expect(payload).toMatchObject({remotePath,direction:'download'});
  const grant=await grants.get('local-user',(payload as {pathGrantId:string}).pathGrantId,'download');expect(grant.path).toBe(context!.localPath);
  await writeFile(grant.path,content);return {taskId:'task',state:'succeeded'} as T;
 };
 const editor=new ExternalEditor(alias,{call},grants,new Map(),async()=>'/chosen/editor',launch);
 try{
  const session=(await editor.open(1,'connection',remotePath))!;
  expect(session.localPath.startsWith(await realpath(cache))).toBe(true);
  expect(await readFile(session.localPath)).toEqual(content);expect(launch).toHaveBeenCalledWith('/chosen/editor',session.localPath);
  expect(await editor.open(1,'connection',remotePath)).toEqual(session);expect(launch).toHaveBeenCalledTimes(2);
  await expect(editor.upload(2,session.id)).rejects.toThrow('expired');await editor.close(2,session.id);expect(release).not.toHaveBeenCalled();
  await writeFile(session.localPath,'edited');const upload=await editor.upload(1,session.id);expect(upload).toMatchObject({connectionId:'connection',remotePath});
  expect(await readFile((await grants.get('local-user',upload.pathGrantId,'upload')).path,'utf8')).toBe('edited');
  await editor.closeOwner(1);expect(release).toHaveBeenCalledOnce();await expect(editor.upload(1,session.id)).rejects.toThrow('expired');
  expect(await readFile(session.localPath,'utf8')).toBe('edited');
 }finally{await rm(root,{recursive:true,force:true});}
});
it('downloads a missing cached copy again without changing the edit session id',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-missing-edit-')),grants=new PathGrants(),launch=vi.fn();let downloads=0,releases=0;
 const backend={async call<T>(method:string,_payload?:unknown,context?:TransferContext):Promise<T>{
  if(method==='connection.retain')return {leaseId:'lease-'+downloads} as T;
  if(method==='connection.release'){releases++;return undefined as T;}
  if(method==='file.read')throw new AppError('FILE_LIMIT','too large');
  downloads++;await writeFile(context!.localPath,'remote copy');return {taskId:'download-'+downloads,state:'succeeded'} as T;
 }};
 const editor=new ExternalEditor(root,backend,grants,new Map(),async()=> 'system',launch);
 try{
  const first=(await editor.open(1,'connection','/el2.bin'))!;await writeFile(first.localPath,'unsaved local edit');
  expect(await editor.open(1,'connection','/el2.bin')).toEqual(first);expect(downloads).toBe(1);expect(await readFile(first.localPath,'utf8')).toBe('unsaved local edit');
  await rm(first.localPath);const second=(await editor.open(1,'connection','/el2.bin'))!;
  expect(second).toEqual(first);expect(downloads).toBe(2);expect(releases).toBe(1);expect(await readFile(second.localPath,'utf8')).toBe('remote copy');expect(launch).toHaveBeenCalledTimes(3);
  await editor.closeOwner(1);expect(releases).toBe(2);
 }finally{await rm(root,{recursive:true,force:true});}
});
it('does not download on picker cancellation and releases connections on download or launch failure',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-external-fail-')),grants=new PathGrants(),launch=vi.fn(),release=vi.fn();
 const call=vi.fn(async<T>(method:string):Promise<T>=>{if(method==='connection.retain')return {leaseId:'lease'} as T;if(method==='connection.release'){release();return undefined as T;}return {taskId:'task',state:'failed',error:'download failed'} as T;});
 const backend={call:<T>(method:string)=>method==='file.read'?Promise.reject(new AppError('FILE_BINARY','binary')):call(method) as Promise<T>};
 try{
  expect(await new ExternalEditor(root,backend,grants,new Map(),async()=>undefined,launch).open(1,'connection','/file')).toBeNull();expect(call).not.toHaveBeenCalled();
  await expect(new ExternalEditor(root,backend,grants,new Map(),async()=>'/editor',launch).open(1,'connection','/file')).rejects.toThrow('download failed');expect(launch).not.toHaveBeenCalled();expect(release).toHaveBeenCalledOnce();
  call.mockImplementation(async<T>(method:string):Promise<T>=>{if(method==='connection.retain')return {leaseId:'lease'} as T;if(method==='connection.release'){release();return undefined as T;}return {content:'text',hash:'hash'} as T;});
  launch.mockRejectedValue(new Error('editor not found'));
  await expect(new ExternalEditor(root,{call:<T>(method:string)=>call(method) as Promise<T>},grants,new Map<string,TaskSnapshot>(),async()=>'/editor',launch).open(1,'connection','/file')).rejects.toThrow('editor not found');expect(release).toHaveBeenCalledTimes(2);
 }finally{await rm(root,{recursive:true,force:true});}
});
it('prompts the owner and writes the original path only against the last saved version, keeping conflicting drafts',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hornet-text-')),changed=vi.fn();
 const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
 let remote='initial';
 const backend={async call<T>(method:string,payload?:unknown):Promise<T>{
  if(method==='connection.retain')return {leaseId:'lease'} as T;
  if(method==='connection.release')return undefined as T;
  if(method==='file.read')return {content:remote,hash:hash(remote)} as T;
  expect(method).toBe('file.save');
  expect(payload).toMatchObject({connectionId:'connection',path:'/original.txt'});
  const {content,expectedHash}=payload as {content:string;expectedHash:string};
  if(hash(remote)!==expectedHash)throw new AppError('FILE_CONFLICT','conflict');
  remote=content;return {hash:hash(remote)} as T;
 }};
 const editor=new ExternalEditor(root,backend,new PathGrants(),new Map(),async()=>'system',vi.fn(),()=>true,changed);
 try{
  const session=(await editor.open(1,'connection','/original.txt'))!;
  expect(session.direct).toBe(true);
  await writeFile(session.localPath,'first edit');
  await vi.waitFor(()=>expect(changed).toHaveBeenCalledWith(1,session.id),{timeout:3000});
  expect(remote).toBe('initial');
  await expect(editor.save(2,session.id)).rejects.toMatchObject({code:'IPC005'});
  await expect(editor.upload(1,session.id)).rejects.toThrow('expired');
  await editor.save(1,session.id);expect(remote).toBe('first edit');
  await writeFile(session.localPath,'second edit');await editor.save(1,session.id);expect(remote).toBe('second edit');
  await writeFile(session.localPath,Buffer.from([0,1]));
  await expect(editor.save(1,session.id)).rejects.toMatchObject({code:'FILE_BINARY'});
  remote='other writer';await writeFile(session.localPath,'unsaved');
  await expect(editor.save(1,session.id)).rejects.toMatchObject({code:'FILE_CONFLICT'});
  await editor.closeOwner(1);expect(remote).toBe('other writer');
  expect(await readFile(session.localPath,'utf8')).toBe('unsaved');
 }finally{await editor.closeOwner(1);await rm(root,{recursive:true,force:true});}
});
