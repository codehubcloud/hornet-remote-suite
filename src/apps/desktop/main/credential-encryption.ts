import { safeStorage } from 'electron';
import { createCipheriv,createDecipheriv,randomBytes,randomUUID,scrypt } from 'node:crypto';
import { existsSync,linkSync,mkdirSync,readFileSync,unlinkSync,writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';
import { AppError } from '../../../packages/core/errors';
import type { CredentialStoreStatus } from '../../../packages/contracts/credential-store';

export interface SecretCodec {encrypt(value:string):string;decrypt(value:string):string}
const systemAvailable=()=>safeStorage.isEncryptionAvailable()&&(process.platform!=='linux'||safeStorage.getSelectedStorageBackend()!=='basic_text');
export const systemSecretCodec:SecretCodec={
 encrypt(value){if(!systemAvailable())throw new AppError('VAULT_UNAVAILABLE','系统安全存储不可用，无法保存密码。');return safeStorage.encryptString(value).toString('base64');},
 decrypt(value){if(!systemAvailable())throw new AppError('VAULT_UNAVAILABLE','系统安全存储不可用。');return safeStorage.decryptString(Buffer.from(value,'base64'));}
};
const prefix='master-v1:',keyPurpose=Buffer.from('hornet.credentials.master-key.v1'),secretPurpose=Buffer.from('hornet.credentials.secret.v1');
const metadataSchema=z.object({version:z.literal(1),salt:z.string().regex(/^[A-Za-z0-9+/]{22}==$/),wrappedKey:z.string().regex(/^[A-Za-z0-9+/]{80}$/)}).strict();
type Metadata=z.infer<typeof metadataSchema>;
function seal(key:Buffer,value:Buffer,purpose:Buffer){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(purpose);const encrypted=Buffer.concat([cipher.update(value),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),encrypted]);}
function open(key:Buffer,value:Buffer,purpose:Buffer){if(value.length<28)throw new Error('Invalid encrypted credential');const cipher=createDecipheriv('aes-256-gcm',key,value.subarray(0,12));cipher.setAAD(purpose);cipher.setAuthTag(value.subarray(12,28));return Buffer.concat([cipher.update(value.subarray(28)),cipher.final()]);}
function derive(password:string,salt:Buffer){return new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,32,{N:32768,r:8,p:1,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key)));}
export class CredentialEncryption implements SecretCodec {
 private metadata?:Metadata;private key?:Buffer;private pending?:Promise<void>;private generation=0;
 constructor(private file:string,private platform=process.platform){
  if(existsSync(file)){try{this.metadata=metadataSchema.parse(JSON.parse(readFileSync(file,'utf8')));}catch{throw new AppError('VAULT_INVALID','主密码凭据文件损坏，已停止加载。');}}
 }
 status():CredentialStoreStatus{
  if(this.metadata)return {mode:'master-password',unlocked:!!this.key,canSetup:false};
  const available=systemAvailable();return {mode:available?'system':'unavailable',unlocked:available,canSetup:this.platform==='linux'};
 }
 private requireKey(){if(!this.key)throw new AppError(this.metadata?'VAULT_LOCKED':'VAULT_SETUP_REQUIRED',this.metadata?'请先解锁主密码凭据库。':'系统密钥环不可用，请设置主密码后保存。');return this.key;}
 encrypt(value:string){
  if(this.metadata||this.platform==='linux'&&!systemAvailable())return prefix+seal(this.requireKey(),Buffer.from(value),secretPurpose).toString('base64');
  return systemSecretCodec.encrypt(value);
 }
 decrypt(value:string){return value.startsWith(prefix)?open(this.requireKey(),Buffer.from(value.slice(prefix.length),'base64'),secretPurpose).toString('utf8'):systemSecretCodec.decrypt(value);}
 private serialize(operation:()=>Promise<void>){
  const next=(this.pending??Promise.resolve()).then(operation);this.pending=next.catch(()=>{});return next;
 }
 setup(password:string){const generation=this.generation;return this.serialize(async()=>{
  if(this.platform!=='linux'||this.metadata||existsSync(this.file))throw new AppError('VAULT_INVALID','无法重复设置主密码。');
  if([...password].length<10||password.length>1024||!password.trim())throw new AppError('VAULT_PASSWORD','主密码至少需要 10 个字符。');
  const salt=randomBytes(16),derived=await derive(password,salt),key=randomBytes(32),temporary=this.file+'.'+randomUUID()+'.tmp';
  try{
   const metadata:Metadata={version:1,salt:salt.toString('base64'),wrappedKey:seal(derived,key,keyPurpose).toString('base64')};
   if(generation!==this.generation)throw new AppError('VAULT_LOCKED','凭据库已锁定，请重新解锁。');
   mkdirSync(dirname(this.file),{recursive:true,mode:0o700});
   writeFileSync(temporary,JSON.stringify(metadata),{mode:0o600,flag:'wx'});
   // Publish a complete file without replacing another process's master key.
   linkSync(temporary,this.file);this.metadata=metadata;this.key=Buffer.from(key);
  }finally{derived.fill(0);key.fill(0);if(existsSync(temporary))unlinkSync(temporary);}
 });}
 unlock(password:string){const generation=this.generation;return this.serialize(async()=>{
  if(!this.metadata)throw new AppError('VAULT_INVALID','尚未设置主密码。');
  if(!password||password.length>1024)throw new AppError('VAULT_PASSWORD','主密码不正确。');
  if(generation!==this.generation)throw new AppError('VAULT_LOCKED','凭据库已锁定，请重新解锁。');
  const derived=await derive(password,Buffer.from(this.metadata.salt,'base64'));
  try{
   let key:Buffer;try{key=open(derived,Buffer.from(this.metadata.wrappedKey,'base64'),keyPurpose);}catch{throw new AppError('VAULT_PASSWORD','主密码不正确。');}
   if(generation!==this.generation){key.fill(0);throw new AppError('VAULT_LOCKED','凭据库已锁定，请重新解锁。');}
   this.key?.fill(0);this.key=key;
  }finally{derived.fill(0);}
 });}
 lock(){this.generation++;this.key?.fill(0);this.key=undefined;}
}
