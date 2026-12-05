import {it,expect,vi} from 'vitest';
import {installNativePaste} from '../../apps/desktop/renderer/terminal-native-paste';
function fixture(windows=true){const root=new EventTarget() as HTMLElement,receive=vi.fn(),read=vi.fn(async()=> 'selected history'),fail=vi.fn(),stop=installNativePaste(root,receive,read,fail,windows);const emit=(type:string,values:Record<string,unknown>={},cancelable=true)=>{const event=Object.assign(new Event(type,{cancelable}),values);root.dispatchEvent(event);return event;};return {root,receive,read,fail,stop,emit};}
it('leaves Win+V to the system, then routes its injected text through reviewed paste once',()=>{
 const f=fixture();expect(f.emit('keydown',{metaKey:true,code:'KeyV',key:'v'}).defaultPrevented).toBe(false);
 expect(f.emit('beforeinput',{inputType:'insertText',data:'one\ntwo',isComposing:false}).defaultPrevented).toBe(true);expect(f.receive).toHaveBeenCalledExactlyOnceWith('one\ntwo');
 f.emit('input',{inputType:'insertText',data:'one\ntwo'});expect(f.receive).toHaveBeenCalledTimes(1);f.stop();
});
it('handles paste input even when Windows consumes the shortcut key and emits no ClipboardEvent',async()=>{
 const f=fixture();f.emit('beforeinput',{inputType:'insertFromPaste',data:'history item'});expect(f.receive).toHaveBeenCalledExactlyOnceWith('history item');
 f.emit('beforeinput',{inputType:'insertFromPaste',data:null});await Promise.resolve();expect(f.read).toHaveBeenCalledTimes(1);expect(f.receive).toHaveBeenLastCalledWith('selected history');f.stop();
});
it('waits for input if beforeinput cannot be cancelled and clears inserted textarea content',()=>{
 const f=fixture();f.emit('beforeinput',{inputType:'insertFromPaste',data:'pending'},false);expect(f.receive).not.toHaveBeenCalled();
 Object.assign(f.root,{value:'pending'});f.emit('input',{inputType:'insertFromPaste',data:null});expect(f.receive).toHaveBeenCalledExactlyOnceWith('pending');expect((f.root as HTMLTextAreaElement).value).toBe('');f.stop();
});
it('preserves normal typing, composition and macOS Meta+V; cleans up after disposal',()=>{
 const f=fixture(false);f.emit('keydown',{metaKey:true,code:'KeyV',key:'v'});expect(f.emit('beforeinput',{inputType:'insertText',data:'v'}).defaultPrevented).toBe(false);
 f.emit('paste',{clipboardData:{getData:()=> 'native paste'}});expect(f.receive).toHaveBeenCalledExactlyOnceWith('native paste');f.stop();f.emit('paste',{clipboardData:{getData:()=> 'ignored'}});expect(f.receive).toHaveBeenCalledTimes(1);
 const w=fixture();w.emit('keydown',{metaKey:true,code:'KeyV',key:'v'});w.emit('keydown',{key:'a'});w.emit('input',{inputType:'insertText',data:'a'});expect(w.receive).not.toHaveBeenCalled();w.stop();
});
