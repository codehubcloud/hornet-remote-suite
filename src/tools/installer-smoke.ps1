# Exercise the real electron-builder NSIS lifecycle with a disposable app and
# a unique app ID. Never install over the user's Hornet or use its user data.
param([string]$StartupProbeInstaller,[string]$StartupProbeDirectory,[switch]$DirectoryOnly,[ValidateSet('all','current')][string]$InstallScope='all')
$ErrorActionPreference = 'Stop'
$projectDirectory = Split-Path $PSScriptRoot -Parent
$fixtureRoot = Join-Path ([IO.Path]::GetTempPath()) ('hornet-installer-' + [guid]::NewGuid().ToString('N'))
$fixtureName = 'Hornet Installer Check'
$installDirectory = Join-Path $fixtureRoot ("install\User's " + $fixtureName)
$unrelatedDirectory = $installDirectory + '-other'
$unpackedDirectory = Join-Path $fixtureRoot 'unpacked'
$outputDirectory = Join-Path $fixtureRoot 'output'
$fixtureProcesses = New-Object System.Collections.Generic.List[System.Diagnostics.Process]
$fixtureGuid = [guid]::NewGuid().ToString()
$startupPath = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$startupName = 'HornetSetup-' + $fixtureGuid
$oldRunOncePath = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce'
$oldRunOnceName = '!HornetSetup-' + $fixtureGuid
$fixtureCache = Join-Path $env:LOCALAPPDATA ($fixtureName + '\Installer\' + $fixtureGuid)
$previousDiagnostics = $env:HORNET_INSTALLER_DIAGNOSTICS
$env:HORNET_INSTALLER_DIAGNOSTICS = $fixtureRoot + '.probe.log'
Add-Type -ReferencedAssemblies System.Drawing,Accessibility @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class InstallerUI {
  [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr LoadLibraryEx(string path,IntPtr file,uint flags);
  [DllImport("kernel32.dll")] static extern IntPtr FindResource(IntPtr module,IntPtr name,IntPtr type);
  [DllImport("kernel32.dll")] static extern IntPtr LoadResource(IntPtr module,IntPtr resource);
  [DllImport("kernel32.dll")] static extern IntPtr LockResource(IntPtr resource);
  [DllImport("kernel32.dll")] static extern uint SizeofResource(IntPtr module,IntPtr resource);
  [DllImport("kernel32.dll")] static extern bool FreeLibrary(IntPtr module);
  [DllImport("advapi32.dll",SetLastError=true)] static extern bool OpenProcessToken(IntPtr process,uint access,out IntPtr token);
  [DllImport("advapi32.dll",SetLastError=true)] static extern bool GetTokenInformation(IntPtr token,int kind,out int value,int length,out int returned);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
  public static bool Elevated(int processId) {
    IntPtr token;if(!OpenProcessToken(System.Diagnostics.Process.GetProcessById(processId).Handle,8,out token))throw new InvalidOperationException("Cannot inspect test process token");
    try{int value,length;if(!GetTokenInformation(token,20,out value,4,out length))throw new InvalidOperationException("Cannot read test elevation");return value!=0;}finally{CloseHandle(token);}
  }
  public static string Manifest(string path) {
    var module=LoadLibraryEx(path,IntPtr.Zero,2);if(module==IntPtr.Zero)throw new InvalidOperationException("Cannot load test executable resources");
    try{var resource=FindResource(module,(IntPtr)1,(IntPtr)24);if(resource==IntPtr.Zero)throw new InvalidOperationException("Test executable manifest missing");
      var data=new byte[SizeofResource(module,resource)];Marshal.Copy(LockResource(LoadResource(module,resource)),data,0,data.Length);return Encoding.UTF8.GetString(data).TrimEnd('\0');
    }finally{FreeLibrary(module);}
  }
  public delegate bool EnumProc(IntPtr window, IntPtr parameter);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc callback, IntPtr parameter);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr window, EnumProc callback, IntPtr parameter);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint processId);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr window, int id);
  [DllImport("user32.dll")] public static extern bool IsWindowEnabled(IntPtr window);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window,int command);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr window, uint message, IntPtr wparam, IntPtr lparam);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr wparam, IntPtr lparam);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr window,StringBuilder text,int count);
  [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left,Top,Right,Bottom; }
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window,out Rect rect);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr window,IntPtr hdc,uint flags);
  [DllImport("oleacc.dll")] static extern int AccessibleObjectFromWindow(IntPtr window,uint id,ref Guid iid,[MarshalAs(UnmanagedType.Interface)] out object value);
  public static bool IsRadioChecked(IntPtr window) {
    var iid=new Guid("618736e0-3c3d-11cf-810c-00aa00389b71");object value;
    if(AccessibleObjectFromWindow(window,0xfffffffc,ref iid,out value)!=0)throw new InvalidOperationException("Radio accessibility unavailable");
    return (Convert.ToInt32(((Accessibility.IAccessible)value).get_accState(0))&0x10)!=0;
  }
  public static string Text(IntPtr window) {var text=new StringBuilder(4096);GetWindowText(window,text,text.Capacity);return text.ToString();}
  public static string ClassName(IntPtr window) {var text=new StringBuilder(256);GetClassName(window,text,text.Capacity);return text.ToString();}
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr window,uint message,IntPtr wparam,StringBuilder text);
  public static string EditText(IntPtr window) {var text=new StringBuilder(4096);SendMessage(window,0xD,(IntPtr)text.Capacity,text);return text.ToString();}
  [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr OpenProcess(uint access,bool inherit,uint processId);
  [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr VirtualAllocEx(IntPtr process,IntPtr address,UIntPtr size,uint allocation,uint protection);
  [DllImport("kernel32.dll",SetLastError=true)] static extern bool WriteProcessMemory(IntPtr process,IntPtr address,byte[] bytes,UIntPtr size,out UIntPtr written);
  [DllImport("kernel32.dll")] static extern bool VirtualFreeEx(IntPtr process,IntPtr address,UIntPtr size,uint operation);
  public static void SelectDirectory(IntPtr window,string path,uint expectedProcessId) {
    // WM_USER messages do not marshal pointers across processes. Keep the
    // selection string inside this owned fixture's address space until return.
    uint owner;GetWindowThreadProcessId(window,out owner);if(owner!=expectedProcessId)throw new InvalidOperationException("Folder dialog is not owned by the fixture");
    var bytes=Encoding.Unicode.GetBytes(path+"\0");var process=OpenProcess(0x28,false,owner);if(process==IntPtr.Zero)throw new InvalidOperationException("Cannot access fixture dialog");
    IntPtr buffer=IntPtr.Zero;
    try{buffer=VirtualAllocEx(process,IntPtr.Zero,(UIntPtr)bytes.Length,0x3000,4);UIntPtr written;if(buffer==IntPtr.Zero||!WriteProcessMemory(process,buffer,bytes,(UIntPtr)bytes.Length,out written)||written.ToUInt64()!=(ulong)bytes.Length)throw new InvalidOperationException("Cannot marshal fixture folder selection");SendMessage(window,0x467,(IntPtr)1,buffer);}
    finally{if(buffer!=IntPtr.Zero)VirtualFreeEx(process,buffer,UIntPtr.Zero,0x8000);CloseHandle(process);}
  }
  public static IntPtr[] Windows(string title) {var found=new List<IntPtr>();EnumWindows((w,p)=>{if(IsWindowVisible(w)&&Text(w).Contains(title))found.Add(w);return true;},IntPtr.Zero);return found.ToArray();}
  public static IntPtr[] ProcessWindows(uint processId) {var found=new List<IntPtr>();EnumWindows((w,p)=>{uint owner;GetWindowThreadProcessId(w,out owner);if(owner==processId)found.Add(w);return true;},IntPtr.Zero);return found.ToArray();}
  public static IntPtr[] Children(IntPtr window) {var found=new List<IntPtr>();EnumChildWindows(window,(w,p)=>{if(IsWindowVisible(w))found.Add(w);return true;},IntPtr.Zero);return found.ToArray();}
  public static void CloseFixtureDialogs(string title) {EnumWindows((w,p)=>{if(Text(w).Contains(title))PostMessage(w,0x10,IntPtr.Zero,IntPtr.Zero);return true;},IntPtr.Zero);}
  public static void ClickControl(IntPtr window) {PostMessage(window,0xF5,IntPtr.Zero,IntPtr.Zero);}
  public static void SaveWindow(IntPtr window,string path) {
    Rect rect;GetWindowRect(window,out rect);
    using(var bitmap=new System.Drawing.Bitmap(rect.Right-rect.Left,rect.Bottom-rect.Top))using(var graphics=System.Drawing.Graphics.FromImage(bitmap)){
      var hdc=graphics.GetHdc();try{PrintWindow(window,hdc,2);}finally{graphics.ReleaseHdc(hdc);}
      bitmap.Save(path,System.Drawing.Imaging.ImageFormat.Png);
    }
  }
  public static void Click(IntPtr window,int id) {
    var control=GetDlgItem(window,id);
    if(control==IntPtr.Zero)foreach(var child in Children(window)){
      var name=Text(child).Replace("&","").Trim();
      var kind=new StringBuilder(256);GetClassName(child,kind,kind.Capacity);
      if(kind.ToString().ToUpperInvariant().Contains("BUTTON")&&((id==1&&(name=="OK"||name=="\u786e\u5b9a"||name=="\u78ba\u5b9a"))||(id==2&&(name=="Cancel"||name=="\u53d6\u6d88")))){control=child;break;}
    }
    if(control!=IntPtr.Zero)ClickControl(control);
  }
}
'@

function Wait-Condition([scriptblock]$Condition, [string]$Description, [int]$Seconds = 25) {
    $deadline = [DateTime]::UtcNow.AddSeconds($Seconds)
    while ([DateTime]::UtcNow -lt $deadline) {
        if (& $Condition) { return }
        Start-Sleep -Milliseconds 250
    }
    throw "Timed out: $Description"
}

function Start-FixtureInstaller([string]$InstallerPath=$script:installer,[switch]$Resume) {
    $scopeArgument=if($InstallScope -eq 'all'){'/allusers'}else{'/currentuser'}
    $arguments = if ($Resume) { '--hornet-restart-after-install' } elseif($DirectoryOnly){"/D=$installDirectory"} else { "$scopeArgument /D=$installDirectory" }
    # A manually resumed wizard needs a visible first page for UI automation.
    $windowStyle = if ($Resume) { 'Normal' } else { 'Hidden' }
    if($DirectoryOnly -and !$Resume){$process = Start-Process -FilePath $InstallerPath -WindowStyle $windowStyle -PassThru}
    else{$process = Start-Process -FilePath $InstallerPath -ArgumentList $arguments -WindowStyle $windowStyle -PassThru}
    $fixtureProcesses.Add($process)
    $script:installerProcess = $process
}

function Assert-ExecutionManifest([string]$Path,[string]$Level='requireAdministrator') {
    $manifest=[xml][InstallerUI]::Manifest($Path)
    $execution=$manifest.SelectSingleNode("//*[local-name()='requestedExecutionLevel']")
    if(!$execution -or $execution.level -ne $Level -or $execution.uiAccess -eq 'true'){throw "Unexpected execution manifest: $Path"}
}

function Is-RadioChecked([IntPtr]$Handle) {
    return [InstallerUI]::IsRadioChecked($Handle)
}

function Wait-InstallerPage([string]$Expected, [switch]$NoAdvance) {
    $deadline = [DateTime]::UtcNow.AddSeconds(65)
    $lastText = ''
    while ([DateTime]::UtcNow -lt $deadline) {
        foreach ($window in [InstallerUI]::Windows($fixtureName)) {
            $children = [InstallerUI]::Children($window)
            $text = ($children | ForEach-Object { [InstallerUI]::Text($_) }) -join "`n"
            $lastText = $text
            if ($text -match 'is running|Files in Use') {
                if ($Expected -eq 'confirm') { return $window }
                throw 'Unexpected running-app confirmation in a cold install.'
            }
            if ($text -match 'has been installed|Completing .+ Setup') {
                if ($Expected -eq 'finish') { return $window }
                throw "Expected a running-app confirmation, but installation completed. Controls: $text"
            }
            $next = [InstallerUI]::GetDlgItem($window, 1)
            if (!$NoAdvance -and [InstallerUI]::IsWindowEnabled($next) -and ([InstallerUI]::Text($next) -match 'Next|Install')) {
                [InstallerUI]::Click($window, 1)
            }
        }
        Start-Sleep -Milliseconds 350
    }
    throw "Installer did not reach $Expected. Last controls: $lastText"
}

function Complete-RunningInstall([string]$MarkerPath,[int]$ExpectedStarts) {
    $script:completionText=''
    try {
    Wait-Condition {
        foreach ($window in [InstallerUI]::Windows($fixtureName)) {
            $text = ([InstallerUI]::Children($window) | ForEach-Object { [InstallerUI]::Text($_) }) -join "`n"
            $script:completionText=$text
            if ($text -match 'is running|Files in Use') { throw 'Unexpected second confirmation without an app restart.' }
            $next = [InstallerUI]::GetDlgItem($window,1)
            if ([InstallerUI]::IsWindowEnabled($next) -and ([InstallerUI]::Text($next) -match 'Next|Install')) { [InstallerUI]::Click($window,1) }
        }
        (Test-Path -LiteralPath $MarkerPath) -and @(Get-Content -LiteralPath $MarkerPath).Count -eq $ExpectedStarts -and ([InstallerUI]::Windows($fixtureName)).Count -eq 0
    } 'successful installation, automatic reopen and installer exit' 65
    Wait-Condition { $script:installerProcess.Refresh();$script:installerProcess.HasExited } 'completed installer process exit'
    } catch {
        $script:installerProcess.Refresh()
        Write-Host ('Completion state: exit='+$script:installerProcess.ExitCode+'; starts='+@(Get-Content -LiteralPath $MarkerPath -ErrorAction SilentlyContinue).Count+'; controls='+$script:completionText)
        throw
    }
}

if ($StartupProbeInstaller) {
    # Real application probe: only cancel the startup confirmation. Never click
    # Next/Install/OK or close a real running Hornet during this test.
    if (!$StartupProbeDirectory) { throw 'An isolated startup probe directory is required.' }
    Assert-ExecutionManifest $StartupProbeInstaller 'asInvoker'
    $probe = Start-Process -FilePath $StartupProbeInstaller -ArgumentList "/D=$StartupProbeDirectory" -WindowStyle Hidden -PassThru
    try {
        $script:probeConfirmation = [IntPtr]::Zero
        Wait-Condition {
            foreach ($window in [InstallerUI]::Windows('Hornet Remote Suite')) {
                $text = ([InstallerUI]::Children($window) | ForEach-Object { [InstallerUI]::Text($_) }) -join "`n"
                # ASCII escapes keep the regex correct when Windows PowerShell
                # 5.1 reads an UTF-8 script without a BOM on a Chinese system.
                if ($text -match 'Files in Use|\u6b63\u5728\u4f7f\u7528\u7684\u6587\u4ef6') { $script:probeConfirmation = $window; return $true }
            }
            $false
        # Cold PowerShell/CIM and WinForms initialization share this startup
        # budget. CI observed Detect completing after 16 seconds, leaving less
        # than 14 seconds for the separate Prompt process and its first paint.
        } 'real installer startup confirmation without navigating any setup page' 90
        $snapshot=Join-Path $projectDirectory 'test-results\installer-files-in-use.png'
        New-Item -ItemType Directory -Path (Split-Path $snapshot -Parent) -Force | Out-Null
        [InstallerUI]::SaveWindow($script:probeConfirmation,$snapshot)
        if([InstallerUI]::Elevated($probe.Id) -ne [InstallerUI]::Elevated($PID)){throw 'Actual installer changed the calling user elevation level.'}
        [InstallerUI]::Click($script:probeConfirmation,2)
        if (!$probe.WaitForExit(15000) -or $probe.ExitCode -ne 2) { throw 'Real installer did not cancel without installation.' }
        Write-Output 'Real installer startup confirmation passed: running genuine app in a different directory; Cancel only, no Next/Install click.'
    } catch {
        $probe.Refresh()
        Write-Host ('Startup installer state: pid='+$probe.Id+'; exited='+$probe.HasExited+'; exitCode='+$(if($probe.HasExited){$probe.ExitCode}else{'running'}))
        $probeProcessIds=New-Object 'System.Collections.Generic.HashSet[uint32]'
        [void]$probeProcessIds.Add([uint32]$probe.Id)
        # Observe only this disposable installer's process tree, including
        # hidden NSIS error dialogs which a title-based wait cannot discover.
        for($level=0;$level -lt 4;$level++) {
            $ownedProcesses=@(Get-CimInstance Win32_Process -Filter (($probeProcessIds | ForEach-Object { 'ProcessId = '+$_+' OR ParentProcessId = '+$_ }) -join ' OR ') -ErrorAction SilentlyContinue)
            foreach($ownedProcess in $ownedProcesses){[void]$probeProcessIds.Add([uint32]$ownedProcess.ProcessId)}
        }
        foreach($ownedProcess in $ownedProcesses) {
            Write-Host ('Startup process: pid='+$ownedProcess.ProcessId+'; parent='+$ownedProcess.ParentProcessId+'; name='+$ownedProcess.Name)
            foreach($window in [InstallerUI]::ProcessWindows([uint32]$ownedProcess.ProcessId)) {
                $controls=([InstallerUI]::Children($window) | ForEach-Object { [InstallerUI]::Text($_) }) -join ' | '
                Write-Host ('Startup window: visible='+[InstallerUI]::IsWindowVisible($window)+'; title='+[InstallerUI]::Text($window)+'; controls='+$controls)
            }
        }
        if (Test-Path -LiteralPath $env:HORNET_INSTALLER_DIAGNOSTICS) { Get-Content -LiteralPath $env:HORNET_INSTALLER_DIAGNOSTICS | Write-Host }
        throw
    } finally {
        $probe.Refresh();if (!$probe.HasExited) {
            # NSIS launches PowerShell for its prompt. Stop the owned probe's
            # whole tree on failure so an orphan dialog cannot retain CI pipes.
            & (Join-Path $env:WINDIR 'System32\taskkill.exe') /PID $probe.Id /T /F | Out-Null
        }
        Remove-Item -LiteralPath ($fixtureRoot + '.probe.log') -ErrorAction SilentlyContinue
        $env:HORNET_INSTALLER_DIAGNOSTICS = $previousDiagnostics
    }
    exit 0
}

try {
    [InstallerUI]::CloseFixtureDialogs($fixtureName)
    New-Item -ItemType Directory -Path $unpackedDirectory,$unrelatedDirectory -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $unpackedDirectory 'resources') -Force | Out-Null
    $fixtureSource = @'
using System;
using System.IO;
using System.Threading;
[assembly:System.Reflection.AssemblyProduct("Hornet Installer Check")]
[assembly:System.Reflection.AssemblyCompany("codehubcloud")]
public class FixtureApp {
  public static void Main() {
    var directory=AppDomain.CurrentDomain.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar);
    File.AppendAllText(Path.Combine(Directory.GetParent(directory).FullName,Path.GetFileName(directory)+".started.txt"),System.Diagnostics.Process.GetCurrentProcess().Id+Environment.NewLine);
    Thread.Sleep(Timeout.Infinite);
  }
}
'@
    $sourcePath = Join-Path $fixtureRoot 'fixture.cs'
    [IO.File]::WriteAllText($sourcePath, $fixtureSource)
    $fixtureExecutable = Join-Path $unpackedDirectory ($fixtureName + '.exe')
    & (Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe') /nologo /target:winexe ("/out:" + $fixtureExecutable) $sourcePath
    if ($LASTEXITCODE -ne 0) { throw 'Fixture compilation failed.' }
    # Use production installer hooks with a unique registry identity and no shortcuts.
    $originalConfig = (Join-Path $projectDirectory 'electron-builder.cjs') | ConvertTo-Json -Compress
    $fixtureOutput = $outputDirectory | ConvertTo-Json -Compress
    $fixtureAppId = ('com.codehubcloud.hornet.installertest.' + [guid]::NewGuid().ToString('N')) | ConvertTo-Json -Compress
    $configPath = Join-Path $fixtureRoot 'fixture.cjs'
    # The directory-only fixture never installs. Run its genuine NSIS picker
    # without elevation so ordinary developer accounts can verify the UI.
    $directoryOptions = ''
    $config = "const base=require($originalConfig);module.exports={...base,appId:$fixtureAppId,productName:'$fixtureName',directories:{...base.directories,output:$fixtureOutput},beforePack:undefined,afterPack:undefined,nsis:{...base.nsis,$directoryOptions guid:'$fixtureGuid',installerLanguages:['en_US'],createDesktopShortcut:false,createStartMenuShortcut:false,artifactName:'installer.exe'}};"
    [IO.File]::WriteAllText($configPath, $config)
    Push-Location $projectDirectory
    try {
        & npx.cmd --no-install electron-builder --config $configPath --win nsis --x64 --prepackaged $unpackedDirectory --publish never
        if ($LASTEXITCODE -ne 0) { throw 'Fixture installer build failed.' }
    } finally { Pop-Location }
    $script:installer = Join-Path $outputDirectory 'installer.exe'
    if($DirectoryOnly){
        Assert-ExecutionManifest $script:installer 'asInvoker'
        Start-FixtureInstaller
        $script:modeWindow=[IntPtr]::Zero;$script:allUsers=[IntPtr]::Zero;$script:currentUser=[IntPtr]::Zero
        Wait-Condition {
            foreach($window in [InstallerUI]::ProcessWindows([uint32]$script:installerProcess.Id)){
                [void][InstallerUI]::ShowWindow($window,8)
                $all=[InstallerUI]::Children($window) | Where-Object { [InstallerUI]::Text($_).Replace('&','') -like 'Anyone*' } | Select-Object -First 1
                $current=[InstallerUI]::Children($window) | Where-Object { [InstallerUI]::Text($_).Replace('&','') -like 'Only for me*' } | Select-Object -First 1
                if($all -and $current){$script:modeWindow=$window;$script:allUsers=$all;$script:currentUser=$current;return $true}
            };$false
        } 'both installation scope choices'
        if(![InstallerUI]::IsWindowEnabled($script:allUsers) -or ![InstallerUI]::IsWindowEnabled($script:currentUser)){throw 'An installation scope is unexpectedly disabled.'}
        [InstallerUI]::ClickControl($script:allUsers)
        Wait-Condition { Is-RadioChecked $script:allUsers } 'all-users selection'
        [InstallerUI]::ClickControl($script:currentUser)
        Wait-Condition { Is-RadioChecked $script:currentUser } 'current-user selection'
        [InstallerUI]::Click($script:modeWindow,1)
        $script:directoryWindow=[IntPtr]::Zero;$script:directoryEdit=[IntPtr]::Zero;$script:browseButton=[IntPtr]::Zero
        Wait-Condition {
            foreach($window in [InstallerUI]::ProcessWindows([uint32]$script:installerProcess.Id)){
                $edit=[InstallerUI]::Children($window) | Where-Object { [InstallerUI]::ClassName($_) -eq 'Edit' } | Select-Object -First 1
                $browse=[InstallerUI]::Children($window) | Where-Object { [InstallerUI]::Text($_).Replace('&','') -like 'Browse*' } | Select-Object -First 1
                if($edit -and $browse){$script:directoryWindow=$window;$script:directoryEdit=$edit;$script:browseButton=$browse;return $true}
            };$false
        } 'directory selection page'
        if([InstallerUI]::Elevated($script:installerProcess.Id) -ne [InstallerUI]::Elevated($PID)){throw 'Current-user selection changed the calling token.'}
        Wait-Condition { [InstallerUI]::EditText($script:directoryEdit).EndsWith('\'+$fixtureName,[StringComparison]::OrdinalIgnoreCase) } 'application subfolder in default current-user directory'
        $parent=Join-Path $fixtureRoot 'Parent with spaces';$named=Join-Path $parent $fixtureName
        New-Item -ItemType Directory -Path $named -Force | Out-Null
        function Select-FixtureDirectory([string]$Path,[string]$Expected,[switch]$Cancel){
            Write-Output ('Browsing to: '+$Path+'; expected: '+$Expected+'; cancel: '+$Cancel)
            $before=[InstallerUI]::EditText($script:directoryEdit)
            [InstallerUI]::ClickControl($script:browseButton)
            $script:folderWindow=[IntPtr]::Zero
            Wait-Condition {
                foreach($window in [InstallerUI]::ProcessWindows([uint32]$script:installerProcess.Id)){
                    if($window -ne $script:directoryWindow -and ([InstallerUI]::Children($window) | Where-Object { [InstallerUI]::ClassName($_) -eq 'SysTreeView32' })){$script:folderWindow=$window;return $true}
                };$false
            } 'native folder picker'
            Write-Output ('Folder dialog: '+[InstallerUI]::Text($script:folderWindow)+'; main='+$script:directoryWindow+'; folder='+$script:folderWindow)
            [InstallerUI]::SelectDirectory($script:folderWindow,$Path,[uint32]$script:installerProcess.Id)
            Start-Sleep -Milliseconds 200
            [InstallerUI]::Click($script:folderWindow,$(if($Cancel){2}else{1}))
            Wait-Condition { $script:installerProcess.Refresh();if($script:installerProcess.HasExited){throw ('Installer exited unexpectedly during folder selection: '+$script:installerProcess.ExitCode)};[InstallerUI]::EditText($script:directoryEdit) -eq $(if($Cancel){$before}else{$Expected}) } 'automatic application folder in directory field'
            Write-Output ('Resulting directory: '+[InstallerUI]::EditText($script:directoryEdit))
        }
        Select-FixtureDirectory $parent $named
        Select-FixtureDirectory $named $named
        Select-FixtureDirectory ($parent+'\') $named
        $drive=[IO.Path]::GetPathRoot($fixtureRoot)
        Select-FixtureDirectory $drive (Join-Path $drive $fixtureName)
        Select-FixtureDirectory $parent '' -Cancel
        [InstallerUI]::Click($script:directoryWindow,2)
        Wait-Condition { $script:installerProcess.Refresh();$script:installerProcess.HasExited } 'directory-only cancellation'
        if(Test-Path -LiteralPath (Join-Path $named ($fixtureName+'.exe'))){throw 'Directory-only check installed an executable.'}
        Write-Output 'Scope choices and directory picker passed: both scopes enabled; current-user selection does not elevate; parent folder and drive root append the application name immediately; existing app folder and trailing separator do not duplicate it; cancelling preserves the path. No installation performed.'
        return
    }
    Assert-ExecutionManifest $script:installer 'asInvoker'
    if ($InstallScope -eq 'all' -and ![InstallerUI]::Elevated($PID)) { Write-Output 'SKIP all-users lifecycle runtime: run under an elevated host; asInvoker entry manifest verified. Current-user mode is tested separately without elevation.'; return }
    $appPath = Join-Path $installDirectory ($fixtureName + '.exe')
    # The old-version uninstaller removes its app directory. Keep the observer
    # outside that directory so a successful upgrade cannot erase the evidence.
    $marker = Join-Path (Split-Path $installDirectory -Parent) ([IO.Path]::GetFileName($installDirectory) + '.started.txt')
    # A stopped app must retain the standard Finish page and launch checkbox.
    Start-FixtureInstaller
    $finish = Wait-InstallerPage 'finish'
    if([InstallerUI]::Elevated($script:installerProcess.Id) -ne [InstallerUI]::Elevated($PID)){throw 'Installer changed the calling user elevation level.'}
    Assert-ExecutionManifest (Join-Path $installDirectory ('Uninstall '+$fixtureName+'.exe')) 'asInvoker'
    $scopeRegistry=if($InstallScope -eq 'all'){'HKLM:\Software\'}else{'HKCU:\Software\'}
    $registered=(Get-ItemProperty -LiteralPath ($scopeRegistry+$fixtureGuid) -ErrorAction Stop).InstallLocation
    if($registered -ne $installDirectory){throw 'Installer did not register for the selected scope.'}
    Write-Output ('Selected-scope installer passed: asInvoker entry, inherited host token, '+$InstallScope+' scope and '+$scopeRegistry+' registration.')
    if (!(Test-Path -LiteralPath $appPath) -or (Test-Path -LiteralPath $marker)) { throw 'Cold install launched early or did not install.' }
    $run = [InstallerUI]::Children($finish) | Where-Object { [InstallerUI]::Text($_) -match '^&?Run ' } | Select-Object -First 1
    if (!$run) { throw 'Normal run-after-finish checkbox is missing.' }
    if ([InstallerUI]::SendMessage($run, 0xF0, [IntPtr]::Zero, [IntPtr]::Zero) -ne [IntPtr]1) { throw 'Normal launch checkbox is not checked by default.' }
    [void][InstallerUI]::SendMessage($run, 0xF1, [IntPtr]::Zero, [IntPtr]::Zero) # BM_SETCHECK, BST_UNCHECKED
    [InstallerUI]::Click($finish, 1)
    Wait-Condition { ([InstallerUI]::Windows($fixtureName)).Count -eq 0 } 'cold installer exit'
    Wait-Condition { $script:installerProcess.Refresh(); $script:installerProcess.HasExited } 'cold installer process exit'
    if (Test-Path -LiteralPath $marker) { throw 'Cold install ignored the unchecked launch option.' }
    Write-Output 'Cold install passed: standard Finish page and optional launch.'
    # Same executable name in another directory must not be terminated.
    $otherApp = Join-Path $unrelatedDirectory ($fixtureName + '.exe')
    $otherSource = Join-Path $fixtureRoot 'unrelated.cs'
    [IO.File]::WriteAllText($otherSource,$fixtureSource.Replace('AssemblyProduct("Hornet Installer Check")','AssemblyProduct("Other Product")'))
    & (Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe') /nologo /target:winexe ("/out:" + $otherApp) $otherSource
    if ($LASTEXITCODE -ne 0) { throw 'Unrelated fixture compilation failed.' }
    $otherProcess = Start-Process -FilePath $otherApp -WindowStyle Hidden -PassThru
    $fixtureProcesses.Add($otherProcess)
    $runningApp = Start-Process -FilePath $appPath -WindowStyle Hidden -PassThru
    $fixtureProcesses.Add($runningApp)
    Wait-Condition { Test-Path -LiteralPath $marker } 'initial app startup'
    $runningApp.Refresh()
    if ($runningApp.HasExited) { throw 'Fixture exited before upgrade.' }
    $beforeHash = (Get-FileHash -LiteralPath $appPath -Algorithm SHA256).Hash
    Start-FixtureInstaller
    $confirmation = Wait-InstallerPage 'confirm' -NoAdvance
    [InstallerUI]::Click($confirmation, 2)
    Wait-Condition { ([InstallerUI]::Windows($fixtureName)).Count -eq 0 } 'cancelled installer exit'
    Wait-Condition { $script:installerProcess.Refresh(); $script:installerProcess.HasExited } 'cancelled installer process exit'
    $runningApp.Refresh()
    if ($runningApp.HasExited -or (Get-FileHash -LiteralPath $appPath -Algorithm SHA256).Hash -ne $beforeHash) { throw 'Cancel changed the running app.' }
    if ((Get-ItemProperty -LiteralPath $startupPath -Name $startupName -ErrorAction SilentlyContinue).$startupName) { throw 'Cancel scheduled an installation.' }
    Write-Output 'Startup prompt and cancellation passed: no Next/Install click; existing process and executable retained.'
    $scopeArgument=if($InstallScope -eq 'all'){'/allusers'}else{'/currentuser'}
    $silent = Start-Process -FilePath $script:installer -ArgumentList "/S $scopeArgument /D=$installDirectory" -WindowStyle Hidden -PassThru
    $fixtureProcesses.Add($silent)
    if (!$silent.WaitForExit(30000) -or $silent.ExitCode -ne 2) { throw 'Silent install did not refuse to close a running app.' }
    $runningApp.Refresh()
    if ($runningApp.HasExited -or (Get-FileHash -LiteralPath $appPath -Algorithm SHA256).Hash -ne $beforeHash) { throw 'Silent install modified the running app.' }
    Write-Output 'Silent install passed: running app retained without implicit close approval.'
    Start-FixtureInstaller
    $confirmation = Wait-InstallerPage 'confirm' -NoAdvance
    $automatic=[InstallerUI]::Children($confirmation) | Where-Object { [InstallerUI]::Text($_) -like 'Automatically close*' } | Select-Object -First 1
    $deferred=[InstallerUI]::Children($confirmation) | Where-Object { [InstallerUI]::Text($_) -like 'Do not close applications*' } | Select-Object -First 1
    if (!$automatic -or !$deferred) { throw 'Files-in-use choice controls missing.' }
    if (!(Is-RadioChecked $automatic)) { throw 'Automatic close is not the default.' }
    [InstallerUI]::ClickControl($deferred)
    Wait-Condition { Is-RadioChecked $deferred } 'deferred radio selection'
    [InstallerUI]::Click($confirmation,1)
    # No additional informational dialog should require another confirmation.
    Wait-Condition { $script:installerProcess.Refresh();$script:installerProcess.HasExited } 'deferred installer exit'
    $runningApp.Refresh()
    if ($script:installerProcess.ExitCode -ne 0 -or $runningApp.HasExited -or (Get-FileHash -LiteralPath $appPath).Hash -ne $beforeHash) { throw 'Deferred install requested a reboot, closed or modified the existing app.' }
    $cachedInstaller=Join-Path $fixtureCache 'pending.exe'
    $pendingCommand=(Get-ItemProperty -LiteralPath $startupPath -Name $startupName -ErrorAction SilentlyContinue).$startupName
    if ($pendingCommand -or (Get-FileHash -LiteralPath $cachedInstaller).Hash -ne (Get-FileHash -LiteralPath $script:installer).Hash) { throw 'Deferred setup registered a logon command or cached payload mismatch.' }
    if ((Get-ItemProperty -LiteralPath $oldRunOncePath -Name $oldRunOnceName -ErrorAction SilentlyContinue).$oldRunOnceName) { throw 'Deferred setup retained a competing RunOnce registration.' }
    # The user can manually retry the cached installer without signing out or
    # rebooting. The application updater is tested separately across restarts.
    Stop-Process -Id $runningApp.Id -Force
    $expectedMode=if($InstallScope -eq 'all'){'all'}else{'CurrentUser'}
    if((Get-ItemProperty -LiteralPath ('HKCU:\Software\'+$fixtureGuid+'\PendingInstall')).InstallMode -ne $expectedMode){throw 'Deferred setup did not retain its installation scope.'}
    Start-Sleep -Milliseconds 1000 # Allow the old setup mutex to be released.
    Write-Output ('Resuming cached fixture: '+$cachedInstaller)
    Start-FixtureInstaller -InstallerPath $cachedInstaller -Resume
    Complete-RunningInstall $marker 2
    if ((Get-ItemProperty -LiteralPath $startupPath -Name $startupName -ErrorAction SilentlyContinue).$startupName) { throw 'Successful resume retained its logon registration.' }
    $runningApp=Get-Process -Id ([int](@(Get-Content -LiteralPath $marker)[-1]))
    $fixtureProcesses.Add($runningApp)
    Write-Output 'Deferred branch passed: no extra confirmation, app retained, installer cached, no logon registration or reboot request; manually resumed install reopens once and clears pending state.'
    $expectedStarts=@(Get-Content -LiteralPath $marker).Count+1
    Start-FixtureInstaller
    $confirmation = Wait-InstallerPage 'confirm' -NoAdvance
    [InstallerUI]::Click($confirmation, 1)
    Wait-Condition { $runningApp.Refresh(); $runningApp.HasExited } 'confirmed automatic close'
    Complete-RunningInstall $marker $expectedStarts
    $restartedPid = [int](@(Get-Content -LiteralPath $marker)[-1])
    $restarted = Get-Process -Id $restartedPid -ErrorAction Stop
    $fixtureProcesses.Add($restarted)
    $otherProcess.Refresh()
    if ($otherProcess.HasExited) { throw 'Installer closed an unrelated executable.' }
    Start-Sleep -Milliseconds 700
    if (@(Get-Content -LiteralPath $marker).Count -ne $expectedStarts) { throw 'App reopened more than once.' }
    Write-Output 'Running upgrade passed: prompt, confirmed close, successful install, automatic single reopen; unrelated app retained.'
    # Only a genuine portable copy is running. The selected target is new and
    # the registry still names the old folder, so identity discovery is needed.
    Stop-Process -Id $restarted.Id -Force
    $originalInstallDirectory = $installDirectory
    $portableDirectory = Join-Path $fixtureRoot 'portable'
    New-Item -ItemType Directory -Path $portableDirectory -Force | Out-Null
    $portableApp = Join-Path $portableDirectory ($fixtureName + '.exe')
    Copy-Item -LiteralPath $fixtureExecutable -Destination $portableApp
    $portable = Start-Process -FilePath $portableApp -WindowStyle Hidden -PassThru
    $fixtureProcesses.Add($portable)
    Wait-Condition { Test-Path -LiteralPath (Join-Path $fixtureRoot 'portable.started.txt') } 'portable app startup'
    $installDirectory = Join-Path $fixtureRoot ("relocated\User's " + $fixtureName)
    Start-FixtureInstaller
    $confirmation = Wait-InstallerPage 'confirm' -NoAdvance
    [InstallerUI]::Click($confirmation,2)
    Wait-Condition { $script:installerProcess.Refresh();$script:installerProcess.HasExited } 'portable cancellation'
    $portable.Refresh()
    if ($portable.HasExited -or (Test-Path -LiteralPath (Join-Path $installDirectory ($fixtureName + '.exe')))) { throw 'Cancelled portable detection changed an application.' }
    Write-Output 'Portable startup prompt and cancellation passed for a different target directory.'
    Start-FixtureInstaller
    $confirmation = Wait-InstallerPage 'confirm' -NoAdvance
    [InstallerUI]::Click($confirmation,1)
    Wait-Condition { $portable.Refresh();$portable.HasExited } 'portable app confirmed close'
    $relocatedMarker = Join-Path (Split-Path $installDirectory -Parent) ([IO.Path]::GetFileName($installDirectory) + '.started.txt')
    Complete-RunningInstall $relocatedMarker 1
    $portable.Refresh();$otherProcess.Refresh()
    if (!$portable.HasExited -or $otherProcess.HasExited) { throw 'Portable close or unrelated-process protection failed.' }
    Write-Output 'Portable and changed-directory install passed: immediate confirmation, cancel protection, confirmed close and reopen from the new target.'
} catch {
    Write-Host ('Installer lifecycle failure: ' + $_.Exception.Message)
    if($DirectoryOnly -and $script:installerProcess){if($script:directoryEdit){Write-Host ('Directory field: '+[InstallerUI]::EditText($script:directoryEdit))};foreach($window in [InstallerUI]::ProcessWindows([uint32]$script:installerProcess.Id)){Write-Host ('Picker window: '+[InstallerUI]::Text($window)+'; controls='+(([InstallerUI]::Children($window)|ForEach-Object{[InstallerUI]::ClassName($_)+': '+[InstallerUI]::Text($_)}) -join ' | '))}}
    if (Test-Path -LiteralPath $env:HORNET_INSTALLER_DIAGNOSTICS) { Get-Content -LiteralPath $env:HORNET_INSTALLER_DIAGNOSTICS | Write-Host }
    throw
} finally {
    Remove-Item -LiteralPath ($fixtureRoot + '.probe.log') -ErrorAction SilentlyContinue
    $env:HORNET_INSTALLER_DIAGNOSTICS = $previousDiagnostics
    if (Test-Path -LiteralPath $startupPath) { Remove-ItemProperty -LiteralPath $startupPath -Name $startupName -ErrorAction SilentlyContinue }
    if (Test-Path -LiteralPath $oldRunOncePath) { Remove-ItemProperty -LiteralPath $oldRunOncePath -Name $oldRunOnceName -ErrorAction SilentlyContinue }
    $pendingState='HKCU:\Software\'+$fixtureGuid+'\PendingInstall'
    if (Test-Path -LiteralPath $pendingState) { Remove-Item -LiteralPath $pendingState -Force }
    foreach ($window in [InstallerUI]::Windows($fixtureName)) { [InstallerUI]::Click($window,2) }
    $fixturePaths = @((Join-Path $installDirectory ($fixtureName + '.exe')), (Join-Path $unrelatedDirectory ($fixtureName + '.exe')))
    if ($portableApp) { $fixturePaths += $portableApp }
    if ($originalInstallDirectory) { $fixturePaths += Join-Path $originalInstallDirectory ($fixtureName + '.exe') }
    Get-CimInstance Win32_Process -Filter "Name='$fixtureName.exe'" | Where-Object { $_.ExecutablePath -and $fixturePaths -contains $_.ExecutablePath } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    foreach ($process in $fixtureProcesses) {
        $process.Refresh()
        if (!$process.HasExited) { Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue }
    }
    # Remove only this isolated fixture's uninstall registration and files.
    $uninstaller = Join-Path $installDirectory ('Uninstall ' + $fixtureName + '.exe')
    if (Test-Path -LiteralPath $uninstaller) {
        $cleanup = Start-Process -FilePath $uninstaller -ArgumentList '/S' -WindowStyle Hidden -PassThru
        if (!$cleanup.WaitForExit(30000)) { throw "Fixture uninstall timed out; retained $fixtureRoot" }
        if ($cleanup.ExitCode -ne 0) { throw 'Selected-scope uninstaller failed.' }
        Wait-Condition { !(Test-Path -LiteralPath (Join-Path $installDirectory ($fixtureName+'.exe'))) } 'all-users uninstall completion' 30
    }
    # Cache cleanup is limited to this test's unique NSIS GUID directory.
    $cacheBase=[IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA ($fixtureName+'\Installer'))).TrimEnd('\')+'\'
    $cacheAbsolute=[IO.Path]::GetFullPath($fixtureCache)
    if (!$cacheAbsolute.StartsWith($cacheBase,[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($cacheAbsolute) -ne $fixtureGuid) { throw 'Refusing cache cleanup outside the fixture GUID.' }
    $cachedFile=Join-Path $cacheAbsolute 'pending.exe'
    if (Test-Path -LiteralPath $cachedFile) { Remove-Item -LiteralPath $cachedFile -Force }
    if ((Test-Path -LiteralPath $cacheAbsolute) -and @(Get-ChildItem -LiteralPath $cacheAbsolute -Force).Count -eq 0) { Remove-Item -LiteralPath $cacheAbsolute -Force }
    $resolvedFixture = [IO.Path]::GetFullPath($fixtureRoot)
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') + '\'
    if (!$resolvedFixture.StartsWith($tempRoot,[StringComparison]::OrdinalIgnoreCase) -or ([IO.Path]::GetFileName($resolvedFixture) -notmatch '^hornet-installer-[a-f0-9]{32}$')) { throw 'Refusing cleanup outside fixture directory.' }
    for ($attempt=0;$attempt -lt 10;$attempt++) {
        try { Remove-Item -LiteralPath $resolvedFixture -Recurse -Force; break }
        catch { if ($attempt -eq 9) { Write-Warning "Fixture cleanup pending at $resolvedFixture" } else { Start-Sleep -Milliseconds 300 } }
    }
}
