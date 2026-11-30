import {describe,it,expect} from 'vitest';
import {moveConnection,orderedConnections} from '../../apps/desktop/renderer/connection-order';
describe('saved connection ordering',()=>{
 it('moves in both directions while preserving hidden neighbours',()=>{
  expect(moveConnection(['a','b','c','d'],'d','a',false)).toEqual(['d','a','b','c']);
  expect(moveConnection(['a','b','c','d'],'a','c',true)).toEqual(['b','c','a','d']);
  expect(moveConnection(['a','b'],'external','b',false)).toEqual(['a','b']);
 });
 it('keeps new connections at the end and ignores removed saved IDs',()=>{
  const rows=['a','b','new'].map(profileId=>({profileId}));
  expect(orderedConnections(rows,['deleted','b','a']).map(p=>p.profileId)).toEqual(['b','a','new']);
  expect(rows.map(p=>p.profileId)).toEqual(['a','b','new']);
 });
});
