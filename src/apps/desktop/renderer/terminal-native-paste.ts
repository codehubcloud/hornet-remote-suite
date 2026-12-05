// Windows clipboard history can insert through beforeinput/input rather than
// ClipboardEvent. Route all three paths through the same reviewed paste flow.
export function installNativePaste(root:HTMLElement,paste:(text:string)=>void,read:()=>Promise<string>,fail:(error:unknown)=>void,windows:boolean){
 let historyUntil=0;
 const isHistory=(event:KeyboardEvent)=>windows&&event.metaKey&&!event.ctrlKey&&!event.altKey&&event.code==='KeyV';
 const key=(event:KeyboardEvent)=>{if(isHistory(event))historyUntil=Date.now()+30000;else if(!['Meta','Control','Shift','Alt'].includes(event.key))historyUntil=0;};
 const deliver=(text:string|undefined)=>{historyUntil=0;if(text!==undefined)paste(text);else void read().then(paste).catch(fail);};
 const clipboard=(event:ClipboardEvent)=>{event.preventDefault();event.stopImmediatePropagation();deliver(event.clipboardData?.getData('text/plain')??undefined);};
 const native=(event:InputEvent)=>{
  const history=historyUntil>Date.now()&&event.inputType==='insertText'&&!event.isComposing;
  if(event.inputType!=='insertFromPaste'&&!history)return;
  // Non-cancellable beforeinput must be handled by its following input event.
  if(event.type==='beforeinput'&&!event.cancelable)return;
  event.preventDefault();event.stopImmediatePropagation();
  const target=event.target as HTMLTextAreaElement;
  const text=event.data??event.dataTransfer?.getData('text/plain')??(event.type==='input'?target.value:undefined);
  if(event.type==='input')target.value='';
  deliver(text);
 };
 const options={capture:true};
 root.addEventListener('keydown',key,options);root.addEventListener('paste',clipboard,options);root.addEventListener('beforeinput',native,options);root.addEventListener('input',native,options);
 return()=>{root.removeEventListener('keydown',key,options);root.removeEventListener('paste',clipboard,options);root.removeEventListener('beforeinput',native,options);root.removeEventListener('input',native,options);};
}
