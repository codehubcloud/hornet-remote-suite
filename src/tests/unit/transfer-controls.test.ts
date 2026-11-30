import { it,expect } from 'vitest';
import { transferControls } from '../../packages/core/transfer-progress';
it('offers only legal controls for active, stopped and committing transfers',()=>{
 for(const state of ['queued','running','verifying'])expect(transferControls(state)).toEqual({pause:true,resume:false,cancel:true});
 for(const state of ['paused','failed'])expect(transferControls(state)).toEqual({pause:false,resume:true,cancel:true});
 for(const state of ['committing','cancelling','succeeded','cancelled','unknown'])expect(transferControls(state)).toEqual({pause:false,resume:false,cancel:false});
 expect(transferControls('pausing')).toEqual({pause:false,resume:false,cancel:true});
 expect(transferControls('conflict')).toEqual({pause:false,resume:false,cancel:true});
});
