import { afterEach,it,expect } from 'vitest';
import { gridTerminals,layoutRects,placeGridTerminal,resizeGridBoundary } from '../../apps/desktop/renderer/terminal-layout';
import { useStore,type View } from '../../apps/desktop/renderer/store';
const view=(id:string):View=>({id,kind:'terminal',connectionId:id,terminalId:id,generation:1,profile:{profileId:id,name:id,host:'localhost',port:22,username:'test',group:'',authType:'password',revision:1}});
afterEach(()=>useStore.setState(useStore.getInitialState(),true));
it('sizes grids for every terminal, leaving equal empty cells without overlap',()=>{
 expect(gridTerminals([])).toBeNull();
 for(let n=1;n<=30;n++){const ids=Array.from({length:n},(_,i)=>String(i)),grid=gridTerminals(ids)!;expect(grid.columns).toBe(Math.ceil(Math.sqrt(n)));expect(grid.cells.length%grid.columns).toBe(0);const rects=[...layoutRects(grid).panes.values()];expect(rects).toHaveLength(n);for(const rect of rects){expect(rect.width).toBeCloseTo(100/grid.columns);expect(rect.x+rect.width).toBeLessThanOrEqual(100.00001);expect(rect.y+rect.height).toBeLessThanOrEqual(100.00001);}}
 expect(gridTerminals(['a','b','c','d','e'])!.cells).toEqual(['a','b','c','d','e',null]);
 for(const n of [7,8,9]){const grid=gridTerminals(Array.from({length:n},(_,i)=>String(i)))!;expect(grid.columns).toBe(3);expect(grid.cells).toHaveLength(9);}
});
it('counts remote/local terminals and file windows and reflows when any kind opens or closes',()=>{
 const s=useStore.getState();s.addView(view('ssh'));s.addView({...view('local'),source:'local'});s.addView({...view('files'),kind:'files'});s.addView({...view('localFiles'),kind:'localFiles'});s.tileTerminals('grid');
 expect(layoutRects(useStore.getState().terminalLayout!).panes.size).toBe(4);s.addView({...view('another-file'),kind:'files'});expect(useStore.getState().terminalLayout?.kind==='grid'&&useStore.getState().terminalLayout!.kind).toBe('grid');
 s.placeGridTerminal('files',5);expect(useStore.getState().active).toBe('files');s.placeGridTerminal('invalid',0);expect(useStore.getState().active).toBe('files');
 s.removeView('files');expect(layoutRects(useStore.getState().terminalLayout!).panes.size).toBe(4);
 s.removeView('ssh');s.removeView('local');expect(useStore.getState().views).toHaveLength(2);expect(layoutRects(useStore.getState().terminalLayout!).panes.size).toBe(2);
});
it('resizes adjacent grid tracks with minimum sizes and keeps a complete rectangular grid',()=>{
 let grid=gridTerminals(['a','b','c','d','e'])!;
 grid=resizeGridBoundary(grid,'column',0,45) as typeof grid;grid=resizeGridBoundary(grid,'row',0,65) as typeof grid;
 const rects=layoutRects(grid).panes;expect(rects.get('a')).toEqual({x:0,y:0,width:45,height:65});expect(rects.get('d')?.y).toBe(65);expect(rects.get('b')?.x).toBe(45);
 expect(grid.columnSizes!.reduce((a,b)=>a+b,0)).toBeCloseTo(100);grid=resizeGridBoundary(grid,'column',0,1000) as typeof grid;expect(grid.columnSizes![1]).toBeGreaterThanOrEqual(10);
 expect(resizeGridBoundary(grid,'row',99,50)).toBe(grid);expect(resizeGridBoundary(grid,'row',0,NaN)).toBe(grid);
});
it('moves to empty cells and swaps occupied cells without duplicates or invalid drops',()=>{
 const grid=gridTerminals(['a','b','c','d','e'])!;
 const moved=placeGridTerminal(grid,'a',5)!;expect(moved.kind==='grid'&&moved.cells).toEqual([null,'b','c','d','e','a']);
 const swapped=placeGridTerminal(moved,'b',5)!;expect(swapped.kind==='grid'&&swapped.cells).toEqual([null,'a','c','d','e','b']);
 expect(placeGridTerminal(grid,'missing',0)).toBe(grid);expect(placeGridTerminal(grid,'a',-1)).toBe(grid);expect(placeGridTerminal(grid,'a',99)).toBe(grid);
});
it('automatically fills and resizes grids as terminals open and close, keeping session identities',()=>{
 const s=useStore.getState();['a','b','c','d','e'].forEach(id=>s.addView(view(id)));s.tileTerminals('grid');s.placeGridTerminal('a',5);s.addView(view('f'));
 let state=useStore.getState();expect(state.terminalLayout?.kind).toBe('grid');expect(layoutRects(state.terminalLayout!).panes.size).toBe(6);expect(new Set(state.views.map(v=>v.tabGroupId)).size).toBe(6);
 s.removeView('b');state=useStore.getState();expect(layoutRects(state.terminalLayout!).panes.size).toBe(5);expect(state.views.map(v=>v.terminalId)).toEqual(['a','c','d','e','f']);
 s.tileTerminals('horizontal');expect(state.views.map(v=>v.terminalId)).toEqual(useStore.getState().views.map(v=>v.terminalId));s.setTerminalLayout(null);expect(useStore.getState().terminalLayout).toBeNull();
});
