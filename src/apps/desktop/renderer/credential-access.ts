import { create } from 'zustand';
import type { CredentialStoreStatus } from '../../../packages/contracts/credential-store';
import type { Profile } from '../../../packages/contracts';

export const useCredentialAccess=create<{mode:'setup'|'unlock'|null}>(()=>({mode:null}));
let pending:{promise:Promise<void>;resolve:()=>void;reject:(error:Error)=>void}|undefined;
function request(status:CredentialStoreStatus){
 if(pending)return pending.promise;
 let resolve!:()=>void,reject!:(error:Error)=>void;
 const promise=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});pending={promise,resolve,reject};
 useCredentialAccess.setState({mode:status.mode==='master-password'?'unlock':'setup'});return promise;
}
export function finishCredentialAccess(error?:Error){const current=pending;pending=undefined;useCredentialAccess.setState({mode:null});if(error)current?.reject(error);else current?.resolve();}
export async function ensureCredentialAccess(){
 const status=await window.hornet.credentialStore.status();
 if(status.unlocked)return;
 if(status.mode==='master-password'||status.canSetup)await request(status);
 else throw new Error('VAULT_UNAVAILABLE');
}
export async function unlockSavedCredentials(profile:Profile){
 if(!window.hornet.credentialStore)return;
 if(profile.authType==='agent'||['telnet','rlogin'].includes(profile.protocol??''))return;
 const status=await window.hornet.credentialStore.status();
 if(status.mode==='master-password'&&!status.unlocked){
  if(!profile.session?.identityId&&!profile.session?.keyId&&!(await window.hornet.profiles.credentialStatus(profile.profileId)).saved)return;
  await request(status);
 }
}
export async function withCredentialAccess<T>(action:()=>Promise<T>):Promise<T>{
 try{return await action();}catch(error){
  const message=error instanceof Error?error.message:String(error);
  if(!/^VAULT_(SETUP_REQUIRED|LOCKED|UNAVAILABLE)\b/.test(message)||!window.hornet.credentialStore)throw error;
  const status=await window.hornet.credentialStore.status();
  if(status.unlocked||status.mode!=='master-password'&&!status.canSetup)throw error;
  await request(status);return action();
 }
}
