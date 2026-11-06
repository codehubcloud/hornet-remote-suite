import { expect,it,vi } from 'vitest';
import { configureFileDialogs } from '../../apps/desktop/main/file-dialogs';

it('uses a local chooser on Linux even when a broken portal advertises FileChooser',()=>{
 const commandLine={hasSwitch:vi.fn(()=>false),appendSwitch:vi.fn()};
 configureFileDialogs(commandLine,'linux');
 expect(commandLine.appendSwitch).toHaveBeenCalledWith('xdg-portal-required-version','999');
});

it('preserves an explicit portal version supplied at startup',()=>{
 const commandLine={hasSwitch:vi.fn(()=>true),appendSwitch:vi.fn()};
 configureFileDialogs(commandLine,'linux');
 expect(commandLine.hasSwitch).toHaveBeenCalledWith('xdg-portal-required-version');
 expect(commandLine.appendSwitch).not.toHaveBeenCalled();
});

it.each(['win32','darwin'] as const)('keeps native file dialogs on %s',platform=>{
 const commandLine={hasSwitch:vi.fn(()=>false),appendSwitch:vi.fn()};
 configureFileDialogs(commandLine,platform);
 expect(commandLine.appendSwitch).not.toHaveBeenCalled();
});
