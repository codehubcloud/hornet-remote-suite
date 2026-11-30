import { it,expect,vi,afterEach } from 'vitest';
import { terminalLogFilename } from '../../packages/core/log-filename';
afterEach(()=>vi.useRealTimers());
it('uses the system local clock and terminal title with padded fields',()=>{
 const date=new Date(2026,10,19,10,1,8,613);
 expect(terminalLogFilename('研发服务器','text',date)).toBe('hornet-研发服务器-2026-11-19-10-01-08-613.log');
 expect(terminalLogFilename('Bash','recording',new Date(2026,0,2,3,4,5,6))).toBe('hornet-Bash-2026-01-02-03-04-05-006.hrec');
 vi.useFakeTimers();vi.setSystemTime(date);
 expect(terminalLogFilename('SSH','raw')).toBe('hornet-SSH-2026-11-19-10-01-08-613.log');
});
it('keeps remote titles inside a filename and bounds their length',()=>{
 const date=new Date(2026,10,19,10,1,8,613);
 expect(terminalLogFilename('user@host:/a\\b\n*?"<>|. ','text',date)).toBe('hornet-user@host__a_b_______-2026-11-19-10-01-08-613.log');
 expect(terminalLogFilename('','text',date)).toContain('hornet-terminal-');
 expect(terminalLogFilename('x'.repeat(500),'text',date)).toHaveLength(7+100+1+23+4);
 expect(Buffer.byteLength(terminalLogFilename('远程终端😀'.repeat(80),'text',date),'utf8')).toBeLessThan(256);
});
