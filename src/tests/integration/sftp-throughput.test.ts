import {it,expect} from 'vitest';
import {Client} from 'ssh2';
import {createHash,randomBytes} from 'node:crypto';
import type {Readable} from 'node:stream';
import {sshFixture} from '../fixtures/ssh-server';
import {sftpRead} from '../../services/file/sftp-read';
async function hash(stream:Readable){const result=createHash('sha256');for await(const chunk of stream)result.update(chunk);return result.digest('hex');}
it('improves real SFTP throughput under request latency without changing downloaded bytes',async()=>{
 const server=await sshFixture({readDelayMs:20}),client=new Client(),data=randomBytes(1024*1024);server.files.set('/latency.bin',data);
 try{
  await new Promise<void>((resolve,reject)=>{client.once('error',reject);client.once('ready',()=>{client.setNoDelay(true);resolve();});client.connect({host:'127.0.0.1',port:server.port,username:'tester',password:'test-password',hostVerifier:()=>true});});
  const sftp=await new Promise<import('ssh2').SFTPWrapper>((resolve,reject)=>client.sftp((error,value)=>error?reject(error):resolve(value)));
  const before=performance.now(),baseline=await hash(sftp.createReadStream('/latency.bin')),serialMs=performance.now()-before;
  const started=performance.now(),parallel=await hash(sftpRead(sftp,'/latency.bin',{size:data.length})),parallelMs=performance.now()-started;
  const expected=createHash('sha256').update(data).digest('hex');expect(baseline).toBe(expected);expect(parallel).toBe(expected);expect(server.maxPendingReads).toBeGreaterThan(1);expect(server.maxPendingReads).toBeLessThanOrEqual(16);expect(parallelMs).toBeLessThan(serialMs*0.7);
  console.log(JSON.stringify({benchmark:'1 MiB SFTP, 20 ms server read delay',serialMs:Math.round(serialMs),parallelMs:Math.round(parallelMs),speedup:Number((serialMs/parallelMs).toFixed(2)),maxPendingReads:server.maxPendingReads}));
 }finally{client.destroy();await server.close();}
},20000);
