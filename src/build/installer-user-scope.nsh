; customHeader runs after electron-builder's multiUser.nsh has defined this
; macro, and before either setup or uninstall expands it. Do not inherit a
; machine installation or /allusers flag: neither may request elevation.
!macroundef initMultiUser
!macro initMultiUser
  StrCpy $hasPerMachineInstallation "0"
  StrCpy $hasPerUserInstallation "1"
  !insertmacro setInstallModePerUser
!macroend
