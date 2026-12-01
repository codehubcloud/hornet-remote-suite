// Run a bounded batch. On failure, stop assigning work, let owned operations
// settle, and only then propagate the first error to the caller.
export async function mapConcurrent<T,R>(values:readonly T[],limit:number,work:(value:T,index:number)=>Promise<R>):Promise<R[]>{
 if(!Number.isInteger(limit)||limit<1)throw new RangeError('Invalid concurrency');
 const results=new Array<R>(values.length);let next=0,failed=false,error:unknown;
 await Promise.all(Array.from({length:Math.min(limit,values.length)},async()=>{while(!failed){const index=next++;if(index>=values.length)return;try{results[index]=await work(values[index],index);}catch(failure){if(!failed){failed=true;error=failure;}return;}}}));
 if(failed)throw error;return results;
}
