import type { CommandLine } from 'electron';

export function configureFileDialogs(commandLine:Pick<CommandLine,'hasSwitch'|'appendSwitch'>,platform:NodeJS.Platform=process.platform){
 // AppImage/DEB builds can use the desktop's GTK/KDE chooser directly. A
 // portal may advertise FileChooser while its backend cannot display it.
 // Configure this before app.ready; Electron >=44.5.0 honors the switch again.
 if(platform==='linux'&&!commandLine.hasSwitch('xdg-portal-required-version')){
  commandLine.appendSwitch('xdg-portal-required-version','999');
 }
}
