import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { safeStorage } from 'electron';
import { CredentialEncryption } from '../../apps/desktop/main/credential-encryption';
import { Vault } from '../../apps/desktop/main/vault';
import { IdentityStore } from '../../apps/desktop/main/identity-store';
import type { Profile } from '../../packages/contracts';
vi.mock('electron',()=>({safeStorage:{isEncryptionAvailable:vi.fn(()=>false),getSelectedStorageBackend:vi.fn(()=>'basic_text'),encryptString:vi.fn((text:string)=>Buffer.from('os:'+text)),decryptString:vi.fn((value:Buffer)=>value.toString().slice(3))}}));
const directories:string[]=[],platform=Object.getOwnPropertyDescriptor(process,'platform')!;
const master='a sufficiently long master password';
beforeEach(()=>{Object.defineProperty(process,'platform',{...platform,value:'linux'});vi.clearAllMocks();vi.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(false);vi.mocked(safeStorage.getSelectedStorageBackend).mockReturnValue('basic_text');});
afterEach(()=>{Object.defineProperty(process,'platform',platform);for(const directory of directories.splice(0))rmSync(directory,{recursive:true,force:true});});
function fixture(){const root=mkdtempSync(join(tmpdir(),'hornet-encryption-'));directories.push(root);const file=join(root,'credentials','master-key.json');return {root,file,cipher:new CredentialEncryption(file)};}
it('stores only authenticated ciphertext without a system keyring, persists across restart and rejects incorrect passwords',async()=>{
 const {file,cipher}=fixture();expect(cipher.status()).toEqual({mode:'unavailable',unlocked:false,canSetup:true});
 expect(()=>cipher.encrypt('connection password')).toThrow('系统密钥环不可用');await cipher.setup(master);
 const first=cipher.encrypt('connection password'),second=cipher.encrypt('connection password');expect(first).not.toBe(second);expect(first).not.toContain('connection password');expect(cipher.decrypt(first)).toBe('connection password');
 const metadata=readFileSync(file,'utf8');expect(metadata).not.toContain(master);expect(metadata).not.toContain('connection password');
 const restarted=new CredentialEncryption(file);expect(restarted.status()).toEqual({mode:'master-password',unlocked:false,canSetup:false});
 expect(()=>restarted.decrypt(first)).toThrow('解锁');await expect(restarted.unlock('incorrect password')).rejects.toMatchObject({code:'VAULT_PASSWORD'});
 expect(restarted.status().unlocked).toBe(false);await restarted.unlock(master);expect(restarted.decrypt(first)).toBe('connection password');
 const payload=Buffer.from(first.slice('master-v1:'.length),'base64');payload[payload.length-1]^=1;expect(()=>restarted.decrypt('master-v1:'+payload.toString('base64'))).toThrow();
 restarted.lock();expect(()=>restarted.decrypt(first)).toThrow('解锁');expect(safeStorage.encryptString).not.toHaveBeenCalled();
});
it('shares one encrypted store across profile passwords and identity passwords, preserving legacy OS ciphertext',async()=>{
 const {root,cipher}=fixture();await cipher.setup(master);
 const vault=new Vault(join(root,'vault.json'),cipher),identities=new IdentityStore(join(root,'identities.json'),cipher);
 const profile:Profile={profileId:'22222222-2222-4222-8222-222222222222',revision:1,name:'test',host:'localhost',port:22,username:'tester',authType:'password',group:''};
 vault.save(profile,'saved profile secret');const identity=identities.saveIdentity({id:'33333333-3333-4333-8333-333333333333',name:'test identity',username:'tester',authType:'password'},'identity secret');
 expect(vault.get(profile)).toBe('saved profile secret');expect(identities.revealPassword(identity.id)).toBe('identity secret');cipher.lock();expect(vault.get(profile)).toBeUndefined();expect(()=>identities.revealPassword(identity.id)).toThrow('解锁');
 await cipher.unlock(master);expect(vault.get(profile)).toBe('saved profile secret');expect(identities.revealPassword(identity.id)).toBe('identity secret');
 vi.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(true);vi.mocked(safeStorage.getSelectedStorageBackend).mockReturnValue('gnome_libsecret');
 expect(cipher.decrypt(Buffer.from('os:legacy secret').toString('base64'))).toBe('legacy secret');
 expect(readFileSync(join(root,'vault.json'),'utf8')).not.toContain('saved profile secret');expect(readFileSync(join(root,'identities.json'),'utf8')).not.toContain('identity secret');
});
it('keeps native encryption when available and does not fall back silently on other operating systems',()=>{
 const {file}=fixture();vi.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(true);vi.mocked(safeStorage.getSelectedStorageBackend).mockReturnValue('gnome_libsecret');
 const cipher=new CredentialEncryption(file);expect(cipher.status()).toMatchObject({mode:'system',unlocked:true});expect(cipher.encrypt('native secret')).toBe(Buffer.from('os:native secret').toString('base64'));
 vi.mocked(safeStorage.isEncryptionAvailable).mockReturnValue(false);const windows=new CredentialEncryption(file,'win32');expect(windows.status().canSetup).toBe(false);expect(()=>windows.encrypt('secret')).toThrow('系统安全存储不可用');
});
it('validates setup, refuses to replace a master key and rejects malformed key files',async()=>{
 const {file,cipher}=fixture();await expect(cipher.setup('short')).rejects.toMatchObject({code:'VAULT_PASSWORD'});await cipher.setup(master);const metadata=readFileSync(file,'utf8');
 await expect(cipher.setup('another long password')).rejects.toMatchObject({code:'VAULT_INVALID'});expect(readFileSync(file,'utf8')).toBe(metadata);
 expect(readdirSync(join(file,'..')).some(name=>name.endsWith('.tmp'))).toBe(false);
 writeFileSync(file,JSON.stringify({version:1,salt:'invalid',wrappedKey:'invalid'}));expect(()=>new CredentialEncryption(file)).toThrow('凭据文件损坏');
});
it('does not unlock a key derivation that was explicitly locked while in flight',async()=>{
 const {file,cipher}=fixture();await cipher.setup(master);const restarted=new CredentialEncryption(file),unlocking=restarted.unlock(master),queued=restarted.unlock(master);
 const results=Promise.allSettled([unlocking,queued]);await Promise.resolve();restarted.lock();
 expect((await results).map(result=>result.status==='rejected'&&result.reason.code)).toEqual(['VAULT_LOCKED','VAULT_LOCKED']);expect(restarted.status().unlocked).toBe(false);
});
it.skipIf(platform.value==='win32')('creates master key files with owner-only permissions',async()=>{
 const {file,cipher}=fixture();await cipher.setup(master);expect(statSync(file).mode&0o777).toBe(0o600);expect(statSync(join(file,'..')).mode&0o777).toBe(0o700);
});
