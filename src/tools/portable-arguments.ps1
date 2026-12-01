param([Parameter(Mandatory=$true)][string]$Launcher)
$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class PortableArgv {
 [DllImport("shell32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
 public static extern IntPtr CommandLineToArgvW(string commandLine, out int count);
 [DllImport("kernel32.dll")] public static extern IntPtr LocalFree(IntPtr memory);
}
'@
$assembly=[Reflection.Assembly]::LoadFile((Resolve-Path -LiteralPath $Launcher).Path)
$method=$assembly.GetType('PortableLauncher').GetMethod('Quote',[Reflection.BindingFlags]'NonPublic,Static')
$cases=@('', '中文 空格', 'one"two', 'C:\folder with spaces\', '\\server\share\', 'a\"b', 'trailing\\')
foreach($value in $cases){
 $quoted=$method.Invoke($null,@([string]$value))
 $count=0
 $memory=[PortableArgv]::CommandLineToArgvW(('portable.exe '+$quoted),[ref]$count)
 if($memory -eq [IntPtr]::Zero){throw 'CommandLineToArgvW failed.'}
 try{
  $actual=[Runtime.InteropServices.Marshal]::PtrToStringUni([Runtime.InteropServices.Marshal]::ReadIntPtr($memory,[IntPtr]::Size))
  if($count -ne 2 -or $actual -cne $value){throw 'Portable launcher changed a Windows command-line argument.'}
 }finally{[void][PortableArgv]::LocalFree($memory)}
}
Write-Output 'Windows argument quoting passed: empty strings, Unicode, quotes and trailing backslashes.'
