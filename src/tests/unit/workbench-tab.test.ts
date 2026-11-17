import { afterEach,it,expect } from 'vitest';
import { useStore,type View } from '../../apps/desktop/renderer/store';
import { layoutRects } from '../../apps/desktop/renderer/terminal-layout';

const view=(id:string):View=>({id,kind:'terminal',connectionId:id,terminalId:id,generation:1,profile:{profileId:id,name:id,host:'localhost',port:22,username:'test',group:'',authType:'password',revision:1}});
afterEach(()=>useStore.setState(useStore.getInitialState(),true));

it('closes the only welcome tab to an empty workspace and explicitly reopens it',()=>{
 const s=useStore.getState();expect(s.workbenchOpen).toBe(true);s.closeWorkbench();
 expect(useStore.getState()).toMatchObject({workbenchOpen:false,active:''});
 s.setActive('home');expect(useStore.getState()).toMatchObject({workbenchOpen:true,active:'home'});
});
it('closing an inactive welcome tab preserves the active session and layout',()=>{
 const s=useStore.getState();s.addView(view('a'));s.addView(view('b'));s.tileTerminals('grid');
 const before=useStore.getState();s.closeWorkbench();const after=useStore.getState();
 expect(after.active).toBe('b');expect(after.views).toBe(before.views);expect(after.terminalLayout).toBe(before.terminalLayout);
 expect([...layoutRects(after.terminalLayout!).panes.keys()]).toEqual(['a','b']);
});
it('closing an active welcome tab selects a session in the existing split group',()=>{
 const s=useStore.getState();s.addView(view('a'));s.addView(view('b'));s.tileTerminals('vertical');
 s.addView(view('c'));s.setActive('a');s.setActive('home');s.closeWorkbench();
 const state=useStore.getState();expect(state.active).toBe('c');expect(layoutRects(state.terminalLayout!).panes.has('c')).toBe(true);
 expect(state.views.map(v=>v.terminalId)).toEqual(['a','b','c']);
});
it('does not resurrect a closed welcome tab when the last session closes',()=>{
 const s=useStore.getState();s.addView(view('a'));s.closeWorkbench();s.removeView('a');
 expect(useStore.getState()).toMatchObject({workbenchOpen:false,active:'',views:[]});
 s.setActive('home');s.addView(view('b'));s.removeView('b');expect(useStore.getState().active).toBe('home');
});
it('selects remaining file or blank tabs without reopening welcome',()=>{
 const s=useStore.getState();s.addView({...view('files'),kind:'localFiles'});s.addView(view('a'));s.closeWorkbench();s.removeView('a');
 expect(useStore.getState().active).toBe('files');s.newTab();const blank=useStore.getState().active;s.closeBlankTab(blank);
 expect(useStore.getState().active).toBe('files');s.removeView('files');s.newTab();s.closeBlankTab(useStore.getState().active);
 expect(useStore.getState()).toMatchObject({workbenchOpen:false,active:''});
});
it('can return to a tool when no session tabs remain',()=>{
 useStore.getState().closeWorkbench('tool:tunnels');expect(useStore.getState()).toMatchObject({workbenchOpen:false,active:'tool:tunnels'});
});
