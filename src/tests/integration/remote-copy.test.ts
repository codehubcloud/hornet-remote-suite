import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { expect,it } from 'vitest';
import { FileTransfers } from '../../apps/desktop/main/file-transfers';
import { remoteCopySchema,transferRequestSchema } from '../../packages/contracts/file-transfer';
import { treeRequestSchema } from '../../packages/contracts/file-tree';
import { Challenges } from '../../packages/security/challenges';
import { PathGrants } from '../../packages/security/path-grants';
import { Storage } from '../../packages/storage/database';
import { Files } from '../../services/file/files';
import { LocalFiles } from '../../services/file/local-files';
import { Transfers } from '../../services/file/transfers';
import { TreeTransfers } from '../../services/file/tree-transfers';
import { FtpConnections } from '../../services/ftp/connections';
import { FtpFiles } from '../../services/ftp/files';
import { FtpTransfers } from '../../services/ftp/transfers';
import { Connections } from '../../services/ssh/connections';
import { ftpFixture } from '../fixtures/ftp-server';
import { sshFixture } from '../fixtures/ssh-server';

it('copies files and reviewed trees between independent sessions without local path grants',async()=>{
 const owner='local-user',db=new Storage(':memory:',resolve('packages/storage/schema.sql'));
 const a=await sshFixture({remoteHash:'supported'}),b=await sshFixture({atomicRename:true,remoteHash:'supported'}),c=await ftpFixture();
 const challenges=new Challenges((user,event)=>{
  if(event.type==='challenge')queueMicrotask(()=>challenges.respond(user,event.challengeId,event.kind==='trust'?'accept':'test-password',event.kind==='trust'));
 });
 const ssh=new Connections(db,challenges,()=>{}),ftp=new FtpConnections(db,challenges,()=>{},async()=>'password');
 const files=new Files(ssh),ftpFiles=new FtpFiles(ftp),transfers=new Transfers(db,ssh,()=>{},new FtpTransfers(ftp,()=>{}));
 async function open(name:string,port:number,isFtp=false){
  const profile=db.saveProfile({profileId:randomUUID(),name,host:'127.0.0.1',port,username:'tester',authType:'password',group:'',revision:0,
   ...(isFtp?{protocol:'ftp' as const,ftpSecurity:'none' as const}:{})},0);
  return (await (isFtp?ftp:ssh).acquire(owner,profile.profileId)).connectionId;
 }
 const backend={async call<T>(method:string,p:any):Promise<T>{
  switch(method){
   case 'file.transferInfo':return await (ftp.has(p.connectionId)?ftpFiles:files).transferInfo(owner,p.connectionId,p.path,p.withHash) as T;
   case 'file.tree':return await files.tree(owner,p.connectionId,p.path,p.names) as T;
   case 'file.tree.hash':return await files.treeHash(owner,p.connectionId,p.root,p.path) as T;
   case 'file.tree.mkdir':return await files.treeMkdir(owner,p.connectionId,p.root,p.path) as T;
   case 'transfer.copy':return await transfers.copy(owner,remoteCopySchema.parse(p)) as T;
   default:throw Error(method);
  }
 }};
 const grants=new PathGrants(),review=new FileTransfers(grants,backend),trees=new TreeTransfers(new LocalFiles(grants),grants,backend);
 async function done(taskId:string){
  const current=()=>transfers.list(owner).find(t=>t.taskId===taskId)!;
  await expect.poll(()=>current().state,{timeout:10000}).toMatch(/^(succeeded|conflict|failed)$/);
  expect(current(),current().error).toMatchObject({state:'succeeded'});
  expect(current().localPath).toBeUndefined();
 }
 try{
  const sourceConnectionId=await open('A',a.port),connectionId=await open('B',b.port),ftpId=await open('FTP',c.port,true);
  const bytes=Buffer.from([0,255,13,10,128,64,0]);
  a.files.set('/data.bin',bytes);b.files.set('/data.bin',Buffer.from('existing'));
  const request=transferRequestSchema.parse({sourceConnectionId,sourcePath:'/data.bin',connectionId,remotePath:'/data.bin',direction:'upload'});
  expect(transferRequestSchema.safeParse({...request,pathGrantId:randomUUID()}).success).toBe(false);
  const conflict=await review.prepare(1,request);
  if(conflict.kind!=='conflict')throw Error('Expected conflict');
  await expect(review.resolve(2,conflict.conflict.id,'replace')).rejects.toThrow();
  const renamed=await review.resolve(1,conflict.conflict.id,'rename','copy.bin');
  if(renamed.kind!=='started')throw Error('Expected copy');
  await done(renamed.task.taskId);
  expect(renamed.task.remoteSource).toBe('A:/data.bin');
  expect(b.files.get('/copy.bin')).toEqual(bytes);
  expect(b.files.get('/data.bin')?.toString()).toBe('existing');
  const replace=await review.prepare(1,request);
  if(replace.kind!=='conflict')throw Error('Expected conflict');
  const replaced=await review.resolve(1,replace.conflict.id,'replace');
  if(replaced.kind!=='started')throw Error('Expected replacement');
  await done(replaced.task.taskId);
  expect(b.files.get('/data.bin')).toEqual(bytes);expect(a.files.get('/data.bin')).toEqual(bytes);
  expect(a.remoteHashes).toContain('/data.bin');expect(b.remoteHashes).toContain('/data.bin');

  a.directories.add('/bundle');a.directories.add('/bundle/empty');a.files.set('/bundle/中文.txt',Buffer.from('nested'));
  const tree=treeRequestSchema.parse({sourceConnectionId,sourcePath:'/',connectionId,remotePath:'/',names:['bundle'],direction:'upload'});
  await expect(trees.preview(owner,{...tree,connectionId:sourceConnectionId,remotePath:'/bundle'})).rejects.toThrow('不能复制');
  const preview=await trees.preview(owner,tree);
  expect(preview).toMatchObject({remoteSource:true,directories:2,files:1});
  const result=await trees.execute(owner,preview.planId);
  expect(result.error).toBeUndefined();expect(result.taskIds).toHaveLength(1);await done(result.taskIds[0]);
  expect(b.directories.has('/bundle/empty')).toBe(true);expect(b.files.get('/bundle/中文.txt')?.toString()).toBe('nested');

  for(const [from,to,path] of [[sourceConnectionId,ftpId,'/data.bin'],[ftpId,connectionId,'/return.bin']]){
   const started=await review.prepare(1,{sourceConnectionId:from,sourcePath:'/data.bin',connectionId:to,remotePath:path,direction:'upload'});
   if(started.kind!=='started')throw Error('Expected staged transfer');
   await done(started.task.taskId);
  }
  expect(c.files.get('/data.bin')).toEqual(bytes);expect(b.files.get('/return.bin')).toEqual(bytes);
 }finally{
  await transfers.stop();ftp.stop();await ssh.stop();db.close();await Promise.all([a.close(),b.close(),c.close()]);
 }
},45000);
