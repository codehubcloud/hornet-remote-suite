param([string]$FileName='menu test.txt',[int]$AttachProcessId=0)
$ErrorActionPreference='Stop'
Add-Type @'
using System;
using System.Text;
using System.Runtime.InteropServices;
public static class FileMenuProbe {
 public delegate bool Callback(IntPtr window,IntPtr data);
 [DllImport("user32.dll")] public static extern bool EnumWindows(Callback callback,IntPtr data);
 [DllImport("user32.dll")] public static extern int GetClassName(IntPtr window,StringBuilder name,int count);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window,out uint process);
 [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr window,uint message,IntPtr wparam,IntPtr lparam);
 [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window,uint message,IntPtr wparam,IntPtr lparam);
 [DllImport("user32.dll")] public static extern int GetMenuItemCount(IntPtr menu);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetMenuString(IntPtr menu,uint item,StringBuilder text,int count,uint flags);
 public static IntPtr Find(int processId) {
  IntPtr found=IntPtr.Zero;
  EnumWindows((window,data)=>{uint process;GetWindowThreadProcessId(window,out process);var name=new StringBuilder(100);GetClassName(window,name,100);if(process==processId&&name.ToString()=="#32768")found=window;return true;},IntPtr.Zero);
  return found;
 }
}
'@
$probeRoot=Join-Path ([IO.Path]::GetTempPath()) ('hornet-shell-menu-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $probeRoot | Out-Null
if([IO.Path]::GetFileName($FileName) -ne $FileName){throw 'Use a basename for the menu fixture'}
$file=Join-Path $probeRoot $FileName;$inputFile=Join-Path $probeRoot 'input.json';$outputFile=Join-Path $probeRoot 'output.json'
[IO.File]::WriteAllText($file,'UNCHANGED')
[IO.File]::WriteAllText($inputFile,((@{op='fileMenu';path=$file}|ConvertTo-Json -Compress)+"`n"),[Text.UTF8Encoding]::new($false))
$probe=$null
try {
 $nativeHost=if($env:HORNET_NATIVE_HOST_EXECUTABLE){$env:HORNET_NATIVE_HOST_EXECUTABLE}else{Join-Path $PSScriptRoot '../dist/NativeHost.exe'}
 $probe=if($AttachProcessId){Get-Process -Id $AttachProcessId}else{Start-Process -FilePath $nativeHost -WindowStyle Hidden -RedirectStandardInput $inputFile -RedirectStandardOutput $outputFile -PassThru}
 $deadline=[DateTime]::UtcNow.AddSeconds(30);$popup=[IntPtr]::Zero
 while($popup -eq [IntPtr]::Zero -and [DateTime]::UtcNow -lt $deadline){$popup=[FileMenuProbe]::Find($probe.Id);if($probe.HasExited){throw ('Native helper exited: '+[IO.File]::ReadAllText($outputFile))};Start-Sleep -Milliseconds 150}
 if($popup -eq [IntPtr]::Zero){throw 'Native Shell menu did not appear'}
 $menu=[FileMenuProbe]::SendMessage($popup,0x1e1,[IntPtr]::Zero,[IntPtr]::Zero)
 $count=[FileMenuProbe]::GetMenuItemCount($menu);if($count -lt 5){throw 'Expected actual system file actions'}
 $labels=@();for($i=0;$i -lt $count;$i++){$text=[Text.StringBuilder]::new(1024);[void][FileMenuProbe]::GetMenuString($menu,$i,$text,1024,0x400);if($text.Length){$labels+=$text.ToString()}}
 Write-Output ('Windows Shell menu items: '+($labels -join ' | '))
 [void][FileMenuProbe]::PostMessage($popup,0x100,[IntPtr]27,[IntPtr]::Zero)
 if(!$probe.WaitForExit(10000)){throw 'Escape did not dismiss the native menu'}
 if($AttachProcessId){Write-Output 'Actual application-owned native menu opened and cancelled.';return}
 $response=Get-Content -LiteralPath $outputFile -Raw
 if(($null -ne $probe.ExitCode -and $probe.ExitCode -ne 0) -or $response -notmatch '"completed":true'){throw ('Native menu failed: exit='+$probe.ExitCode+' response='+$response)}
 if([IO.File]::ReadAllText($file) -ne 'UNCHANGED'){throw 'Cancelling changed the file'}
 Write-Output 'Actual Windows Shell menu passed: native popup, system actions and Escape cancellation with unchanged file.'
} finally {
 if($probe -and !$probe.HasExited){Stop-Process -Id $probe.Id -Force}
 $resolved=[IO.Path]::GetFullPath($probeRoot);$temp=[IO.Path]::GetFullPath([IO.Path]::GetTempPath())
 if(!$resolved.StartsWith($temp,[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($resolved) -notmatch '^hornet-shell-menu-[a-f0-9]{32}$'){throw 'Invalid cleanup directory'}
 Remove-Item -LiteralPath $resolved -Recurse -Force
}
