import { useEffect,useRef,useState } from 'react';
import { finishCredentialAccess,useCredentialAccess } from './credential-access';
import { t as tr } from './i18n';

export function CredentialAccessDialog(){
 const mode=useCredentialAccess(state=>state.mode),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{setPassword('');setConfirm('');setError('');if(mode)input.current?.focus();},[mode]);
 if(!mode)return null;
 const cancel=()=>{if(!busy){setPassword('');setConfirm('');finishCredentialAccess(new Error(tr('已取消解锁凭据库。')));}};
 async function submit(){
  if(mode==='setup'&&password!==confirm){setError(tr('两次输入的主密码不一致。'));return;}
  setBusy(true);setError('');
  try{if(mode==='setup')await window.hornet.credentialStore.setup(password);else await window.hornet.credentialStore.unlock(password);setPassword('');setConfirm('');finishCredentialAccess();}
  catch(error){setError(error instanceof Error?error.message:String(error));}
  finally{setBusy(false);}
 }
 return <div className="modal-backdrop credential-access-backdrop"><form className="modal" role="dialog" aria-modal="true" aria-label={tr(mode==='setup'?'设置主密码':'解锁凭据库')} onSubmit={event=>{event.preventDefault();void submit();}} onKeyDown={event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel();}
  if(event.key==='Tab'){
   const controls=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('input:not([disabled]),button:not([disabled])')),first=controls[0],last=controls.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
 }}>
  <h2>{tr(mode==='setup'?'设置主密码':'解锁凭据库')}</h2>
  <p className="muted">{tr(mode==='setup'?'系统密钥环不可用，可用主密码加密保存凭据。每次启动后解锁一次即可。':'输入主密码以使用已保存的凭据。')}</p>
  {mode==='setup'&&<p className="muted">{tr('主密码至少 10 个字符。主密码不会保存，遗失后无法找回已保存的凭据。')}</p>}
  <label>{tr('主密码')}<input ref={input} type="password" autoComplete={mode==='setup'?'new-password':'current-password'} required minLength={mode==='setup'?10:1} maxLength={1024} disabled={busy} value={password} onChange={event=>setPassword(event.target.value)}/></label>
  {mode==='setup'&&<label>{tr('确认主密码')}<input type="password" autoComplete="new-password" required minLength={10} maxLength={1024} disabled={busy} value={confirm} onChange={event=>setConfirm(event.target.value)}/></label>}
  {error&&<p role="alert" className="form-error">{error}</p>}
  <div className="modal-actions"><button type="button" disabled={busy} onClick={cancel}>{tr('取消')}</button><button className="primary" disabled={busy}>{tr(busy?'正在解锁…':mode==='setup'?'设置并继续':'解锁')}</button></div>
 </form></div>;
}
