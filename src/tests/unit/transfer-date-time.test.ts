import {it,expect} from 'vitest';
import {transferDateTime} from '../../apps/desktop/renderer/transfer-date-time';
it('uses the local calendar with fixed date and second precision',()=>{
 expect(transferDateTime(new Date(2026,10,30,9,8,7).getTime())).toBe('2026-11-30 09:08:07');
 expect(transferDateTime(new Date(2027,0,1,0,0,0).getTime())).toBe('2027-01-01 00:00:00');
});
it('keeps unknown and invalid times empty',()=>{
 for(const value of [undefined,NaN,Infinity,1e20])expect(transferDateTime(value)).toBe('—');
});
