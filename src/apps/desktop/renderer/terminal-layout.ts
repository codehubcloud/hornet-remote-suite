export type GridLayout={kind:'grid';columns:number;cells:(string|null)[];columnSizes?:number[];rowSizes?:number[]};
export type SplitTree={kind:'leaf';id:string}|{kind:'split';id:string;axis:'horizontal'|'vertical';ratio:number;first:SplitTree;second:SplitTree}|GridLayout;
export type Rect={x:number;y:number;width:number;height:number};
export function replaceLeaf(tree:SplitTree,id:string,nextId:string):SplitTree{if(tree.kind==='grid')return {...tree,cells:tree.cells.map(value=>value===id?nextId:value)};return tree.kind==='leaf'?(tree.id===id?{kind:'leaf',id:nextId}:tree):{...tree,first:replaceLeaf(tree.first,id,nextId),second:replaceLeaf(tree.second,id,nextId)};}
export function splitLeaf(tree:SplitTree,id:string,newId:string,axis:'horizontal'|'vertical'):SplitTree {
 if(tree.kind==='grid')return tileTerminals([...tree.cells.filter((value):value is string=>value!==null),newId],axis)!;
 if(tree.kind==='leaf')return tree.id===id?{kind:'split',id:crypto.randomUUID(),axis,ratio:0.5,first:tree,second:{kind:'leaf',id:newId}}:tree;
 return {...tree,first:splitLeaf(tree.first,id,newId,axis),second:splitLeaf(tree.second,id,newId,axis)};
}
export function removeLeaf(tree:SplitTree,id:string):SplitTree|null {
 if(tree.kind==='grid')return tree.cells.includes(id)?gridTerminals(tree.cells.filter((value):value is string=>value!==null&&value!==id),tree):tree;
 if(tree.kind==='leaf')return tree.id===id?null:tree;
 const first=removeLeaf(tree.first,id),second=removeLeaf(tree.second,id);
 return first&&second?{...tree,first,second}:first??second;
}
export function setRatio(tree:SplitTree,id:string,ratio:number):SplitTree {
 if(tree.kind==='grid')return tree;
 if(tree.kind==='leaf')return tree;
 if(tree.id===id)return {...tree,ratio:Math.max(0.2,Math.min(0.8,ratio))};
 return {...tree,first:setRatio(tree.first,id,ratio),second:setRatio(tree.second,id,ratio)};
}
export function layoutRects(tree:SplitTree,rect:Rect={x:0,y:0,width:100,height:100},panes=new Map<string,Rect>(),dividers:{node:Extract<SplitTree,{kind:'split'}>;rect:Rect}[]=[]){
 if(tree.kind==='grid'){
  tree.cells.forEach((id,index)=>{if(id)panes.set(id,gridCellRect(tree,index,rect));});
 }else if(tree.kind==='leaf')panes.set(tree.id,rect);
 else{
  dividers.push({node:tree,rect});
  const vertical=tree.axis==='vertical',size=vertical?'width':'height',position=vertical?'x':'y';
  layoutRects(tree.first,{...rect,[size]:rect[size]*tree.ratio},panes,dividers);
  layoutRects(tree.second,{...rect,[position]:rect[position]+rect[size]*tree.ratio,[size]:rect[size]*(1-tree.ratio)},panes,dividers);
 }
 return {panes,dividers};
}

export function tileTerminals(ids:string[],axis:'horizontal'|'vertical'):SplitTree|null {
 if(!ids.length)return null;if(ids.length===1)return {kind:'leaf',id:ids[0]};
 const middle=Math.ceil(ids.length/2);return {kind:'split',id:crypto.randomUUID(),axis,ratio:middle/ids.length,first:tileTerminals(ids.slice(0,middle),axis)!,second:tileTerminals(ids.slice(middle),axis)!};
}

export function gridTerminals(ids:string[],previous?:GridLayout):GridLayout|null{
 const unique=[...new Set(ids)];if(!unique.length)return null;
 const columns=Math.ceil(Math.sqrt(unique.length)),count=columns*Math.ceil(unique.length/columns);
 return {kind:'grid',columns,cells:[...unique,...Array<null>(count-unique.length).fill(null)],...(previous?.columns===columns?{columnSizes:previous.columnSizes}:{}),...(previous&&Math.ceil(previous.cells.length/previous.columns)===count/columns?{rowSizes:previous.rowSizes}:{})};
}
export function gridCellRect(tree:GridLayout,index:number,rect:Rect={x:0,y:0,width:100,height:100}):Rect{
 const rows=Math.ceil(tree.cells.length/tree.columns);
 const columns=tree.columnSizes??Array<number>(tree.columns).fill(100/tree.columns),heights=tree.rowSizes??Array<number>(rows).fill(100/rows),column=index%tree.columns,row=Math.floor(index/tree.columns),sum=(values:number[],end:number)=>values.slice(0,end).reduce((a,b)=>a+b,0);
 return {x:rect.x+sum(columns,column)*rect.width/100,y:rect.y+sum(heights,row)*rect.height/100,width:columns[column]*rect.width/100,height:heights[row]*rect.height/100};
}
export function resizeGridBoundary(tree:SplitTree|null,axis:'column'|'row',index:number,position:number):SplitTree|null{
 if(tree?.kind!=='grid'||!Number.isFinite(position))return tree;
 const count=axis==='column'?tree.columns:Math.ceil(tree.cells.length/tree.columns),key=axis==='column'?'columnSizes':'rowSizes';
 if(!Number.isInteger(index)||index<0||index>=count-1)return tree;
 const sizes=[...(tree[key]??Array<number>(count).fill(100/count))],before=sizes.slice(0,index).reduce((a,b)=>a+b,0),total=sizes[index]+sizes[index+1],minimum=Math.min(10,50/count),first=Math.max(minimum,Math.min(total-minimum,position-before));
 sizes[index]=first;sizes[index+1]=total-first;return {...tree,[key]:sizes};
}
export function placeGridTerminal(tree:SplitTree|null,id:string,index:number):SplitTree|null{
 if(tree?.kind!=='grid'||!Number.isInteger(index)||index<0||index>=tree.cells.length)return tree;
 const from=tree.cells.indexOf(id);if(from<0||from===index)return tree;
 const cells=[...tree.cells];[cells[from],cells[index]]=[cells[index],cells[from]];return {...tree,cells};
}
