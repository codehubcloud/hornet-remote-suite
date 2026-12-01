import {it,expect} from 'vitest';
import {mapConcurrent} from '../../packages/core/concurrent';
it('keeps result order and caps work even when replies arrive out of order',async()=>{
 let active=0,maximum=0;const result=await mapConcurrent([4,3,2,1,0],3,async value=>{active++;maximum=Math.max(maximum,active);await new Promise(resolve=>setTimeout(resolve,value));active--;return value*2;});
 expect(result).toEqual([8,6,4,2,0]);expect(maximum).toBe(3);
});
it('stops assigning after failure and waits for other in-flight operations to settle',async()=>{
 const assigned:number[]=[],finished:number[]=[];let release!:()=>void;const waiting=new Promise<void>(resolve=>{release=resolve;});
 const run=mapConcurrent([0,1,2,3],2,async value=>{assigned.push(value);if(value===0)throw Error('failed');await waiting;finished.push(value);return value;});
 const outcome=run.catch(error=>error);await Promise.resolve();expect(assigned).toEqual([0,1]);expect(finished).toEqual([]);release();expect((await outcome).message).toBe('failed');expect(finished).toEqual([1]);expect(assigned).toEqual([0,1]);
});
