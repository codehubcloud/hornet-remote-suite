import { afterEach,expect,it } from 'vitest';
import { cancelTerminalPaste,finishTerminalPaste,needsPasteReview,reviewTerminalPaste,useTerminalPaste } from '../../apps/desktop/renderer/terminal-paste';
const target={viewId:'view',terminalId:'shell',generation:1,name:'Fixture',text:'one\ntwo'};
afterEach(()=>{const request=useTerminalPaste.getState().request;if(request)finishTerminalPaste(request,null);});
it('reviews LF, CRLF, CR and trailing newlines while preserving ordinary single-line input',()=>{
 for(const text of ['a\nb','a\r\nb','a\rb','a\n'])expect(needsPasteReview(text)).toBe(true);
 for(const text of ['','single command','\t中文 path_with_underscores'])expect(needsPasteReview(text)).toBe(false);
});
it('waits for confirmation and returns edited text without altering it',async()=>{
 const promise=reviewTerminalPaste(target),request=useTerminalPaste.getState().request!;
 expect(request).toMatchObject(target);let settled=false;void promise.then(()=>{settled=true;});await Promise.resolve();expect(settled).toBe(false);
 const edited='\t中文\n\nsecond\n';finishTerminalPaste(request,edited);await expect(promise).resolves.toBe(edited);expect(useTerminalPaste.getState().request).toBeNull();
});
it('cancels without returning any pasted text',async()=>{
 const promise=reviewTerminalPaste(target);finishTerminalPaste(useTerminalPaste.getState().request!,null);await expect(promise).resolves.toBeNull();
});
it('does not replace a pending editor with a repeated paste request',async()=>{
 const promise=reviewTerminalPaste(target),request=useTerminalPaste.getState().request;
 await expect(reviewTerminalPaste({...target,text:'different\ntext'})).resolves.toBeNull();expect(useTerminalPaste.getState().request).toBe(request);
 finishTerminalPaste(request!,target.text);await expect(promise).resolves.toBe(target.text);
});
it('binds cancellation to the exact session and generation',async()=>{
 const promise=reviewTerminalPaste(target),request=useTerminalPaste.getState().request;
 cancelTerminalPaste('other',1);cancelTerminalPaste('shell',2);expect(useTerminalPaste.getState().request).toBe(request);
 cancelTerminalPaste('shell',1);await expect(promise).resolves.toBeNull();
});
it('ignores duplicate or stale confirmation from an older editor',async()=>{
 const first=reviewTerminalPaste(target),old=useTerminalPaste.getState().request!;finishTerminalPaste(old,null);await first;
 const second=reviewTerminalPaste({...target,generation:2}),current=useTerminalPaste.getState().request!;
 finishTerminalPaste(old,'stale');expect(useTerminalPaste.getState().request).toBe(current);
 finishTerminalPaste(current,'edited');finishTerminalPaste(current,'duplicate');await expect(second).resolves.toBe('edited');
});
