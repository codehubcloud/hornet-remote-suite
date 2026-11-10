import { afterEach,it,expect,vi } from 'vitest';
import { useStore,closeTerminalView,addDeviceView,duplicateTerminal,newTerminalGroup,type View } from '../../apps/desktop/renderer/store';
import { tabGroup } from '../../apps/desktop/renderer/terminal-tabs';
import { layoutRects } from '../../apps/desktop/renderer/terminal-layout';
import { reorderTabs } from '../../apps/desktop/renderer/terminal-tabs';
const view=(id:string):View=>({id,kind:'terminal',connectionId:'shared',terminalId:id,generation:1,profile:{profileId:'fixture',name:id,host:'localhost',port:22,username:'test',group:'',authType:'password',revision:1}});
afterEach(()=>{useStore.setState(useStore.getInitialState(),true);vi.unstubAllGlobals();});
it('creates tab groups from existing terminals, switches within a group and merges without replacing sessions',()=>{
 const s=useStore.getState();['a','b','c'].forEach(id=>s.addView(view(id)));s.setActive('a');s.createTabGroup('a','vertical');
 let state=useStore.getState();expect([...layoutRects(state.terminalLayout!).panes.keys()]).toEqual(['b','a']);expect(tabGroup(state.views[0])).not.toBe(tabGroup(state.views[1]));
 s.setActive('c');state=useStore.getState();expect([...layoutRects(state.terminalLayout!).panes.keys()]).toEqual(['c','a']);
 s.moveTab('a',tabGroup(state.views[1]));state=useStore.getState();expect(layoutRects(state.terminalLayout!).panes.size).toBe(1);expect(new Set(state.views.map(tabGroup)).size).toBe(1);expect(state.views.map(v=>v.terminalId)).toEqual(['a','b','c']);
 s.tileTerminals('horizontal');s.removeView('a');expect(layoutRects(useStore.getState().terminalLayout!).panes.size).toBe(2);
 s.setTerminalLayout(null);expect(new Set(useStore.getState().views.map(tabGroup)).size).toBe(1);
});
it('protects locked tabs from close requests, including batch callers',async()=>{
 const close=vi.fn();vi.stubGlobal('window',{hornet:{terminal:{close}}});const s=useStore.getState();s.addView({...view('locked'),locked:true});
 await closeTerminalView('locked');expect(close).not.toHaveBeenCalled();expect(useStore.getState().views).toHaveLength(1);
});
it('opens independent blank tabs and replaces the active one in its original group when connecting',()=>{
 const s=useStore.getState();s.addView(view('a'));s.addView(view('b'));s.tileTerminals('vertical');s.setActive('b');s.newTab();const blank=useStore.getState().active;s.newTab();
 expect(useStore.getState().blankTabs).toHaveLength(2);s.addView(view('c'));const state=useStore.getState();expect(state.blankTabs).toEqual([blank]);expect(tabGroup(state.views[2])).toBe('b');expect([...layoutRects(state.terminalLayout!).panes.keys()]).toEqual(['a','c']);
});
it('preserves Unix and WSL local shell configuration when duplicating a tab',async()=>{
 for(const config of [{shell:'bash' as const,cwd:'/work_with_underscores',cols:100,rows:30},{shell:'wsl' as const,distribution:'Ubuntu',cwd:'~/project',cols:80,rows:24}]){
  const session={terminalId:config.shell,connectionId:config.shell,generation:1,name:config.shell,address:config.cwd,source:'local' as const,localConfig:config};
  const open=vi.fn(async()=>({...session,terminalId:config.shell+'-copy'}));vi.stubGlobal('window',{hornet:{localTerminal:{open}}});
  addDeviceView(session);await duplicateTerminal(useStore.getState().active);expect(open).toHaveBeenCalledWith(config);
 }
});
it('selects an installed shell when opening a local terminal for a new split',async()=>{
 const open=vi.fn(async()=>({terminalId:'local',connectionId:'local',generation:1,name:'Bash',address:'/home/user',source:'local' as const}));
 vi.stubGlobal('window',{hornet:{localTerminal:{shells:async()=>[{id:'bash',name:'Bash',path:'/bin/bash'}],open}}});
 useStore.getState().addView(view('remote'));await newTerminalGroup('remote','vertical');
 expect(open).toHaveBeenCalledWith({shell:'bash',cols:120,rows:36});expect(layoutRects(useStore.getState().terminalLayout!).panes.size).toBe(2);
});
it('reorders mixed terminal and file tabs in both directions without changing active sessions or pane geometry',()=>{
 const first=view('first'),second={...view('second'),locked:true},files={...view('files'),kind:'files' as const};
 const s=useStore.getState();[first,second,files].forEach(s.addView);s.tileTerminals('vertical');
 const before=useStore.getState(),original=before.views,layout=before.terminalLayout;
 s.reorderView('files','first','before');let state=useStore.getState();
 expect(state.views.map(v=>v.id)).toEqual(['files','first','second']);expect(state.active).toBe('files');expect(state.terminalLayout).toBe(layout);
 s.reorderView('first','second','after');state=useStore.getState();expect(state.views.map(v=>v.id)).toEqual(['files','second','first']);
 for(const entry of original)expect(state.views.find(v=>v.id===entry.id)).toBe(entry);
 expect(state.views.find(v=>v.id==='second')?.locked).toBe(true);expect(state.terminalLayout).toBe(layout);
 expect(original.map(v=>v.id)).toEqual(['first','second','files']);
});
it('ignores drops on missing, closed, identical or already-adjacent targets',()=>{
 const views=[view('a'),view('b'),view('c')];
 for(const [id,target,placement] of [['a','missing','before'],['missing','b','after'],['a','a','after'],['a','b','before'],['b','a','after']] as const)expect(reorderTabs(views,id,target,placement)).toBe(views);
 expect(reorderTabs(views,'a','c','after').map(v=>v.id)).toEqual(['b','c','a']);
 expect(reorderTabs(views,'c','a','before').map(v=>v.id)).toEqual(['c','a','b']);
});
