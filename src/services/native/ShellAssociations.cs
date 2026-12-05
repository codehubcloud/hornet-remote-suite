using System;
using System.IO;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Diagnostics;
using Microsoft.Win32;
public static class ShellAssociations {
 static string ExistingEditor(string path,string filename){try{if(String.IsNullOrWhiteSpace(path))return null;path=Environment.ExpandEnvironmentVariables(path.Trim().Trim('"'));return String.Equals(Path.GetFileName(path),filename,StringComparison.OrdinalIgnoreCase)&&File.Exists(path)?Path.GetFullPath(path):null;}catch{return null;}}
 static string NotepadPlusPlus(){
  foreach(RegistryHive hive in new[]{RegistryHive.CurrentUser,RegistryHive.LocalMachine})foreach(RegistryView view in new[]{RegistryView.Registry64,RegistryView.Registry32})try{
   using(var root=RegistryKey.OpenBaseKey(hive,view)){
    using(var key=root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\notepad++.exe")){var found=ExistingEditor(key==null?null:key.GetValue(null) as string,"notepad++.exe");if(found!=null)return found;}
    using(var key=root.OpenSubKey(@"SOFTWARE\Notepad++")){var directory=key==null?null:key.GetValue(null) as string;if(!String.IsNullOrWhiteSpace(directory)){var found=ExistingEditor(Path.Combine(directory,"notepad++.exe"),"notepad++.exe");if(found!=null)return found;}}
   }
  }catch{}
  foreach(string directory in new[]{Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs")}){if(String.IsNullOrEmpty(directory))continue;var found=ExistingEditor(Path.Combine(directory,"Notepad++","notepad++.exe"),"notepad++.exe");if(found!=null)return found;}
  return null;
 }
 static Dictionary<string,string> Editors(){
  var result=new Dictionary<string,string>();var notepad=ExistingEditor(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System),"notepad.exe"),"notepad.exe");
  if(notepad!=null)result.Add("hornet.editor.notepad",notepad);var plus=NotepadPlusPlus();if(plus!=null)result.Add("hornet.editor.notepadpp",plus);return result;
 }
 [ComImport,Guid("F04061AC-1659-4A3F-A954-775AA57FC083"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IAssocHandler {
  void GetName([MarshalAs(UnmanagedType.LPWStr)]out string name);
  void GetUIName([MarshalAs(UnmanagedType.LPWStr)]out string name);
  void GetIconLocation([MarshalAs(UnmanagedType.LPWStr)]out string path,out int index);
  [PreserveSig]int IsRecommended();void MakeDefault([MarshalAs(UnmanagedType.LPWStr)]string description);
  void Invoke([MarshalAs(UnmanagedType.Interface)]object data);
 }
 [ComImport,Guid("973810AE-9599-4B88-9E4D-6EE98C9552DA"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IEnumAssocHandlers {[PreserveSig]int Next(uint count,out IAssocHandler handler,out uint fetched);}
 [ComImport,Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface IShellItem {void BindToHandler(IntPtr context,ref Guid handler,ref Guid iid,[MarshalAs(UnmanagedType.Interface)]out object result);}
 [DllImport("shell32.dll",CharSet=CharSet.Unicode,PreserveSig=false)]static extern void SHAssocEnumHandlers(string extension,uint filter,out IEnumAssocHandlers handlers);
 [DllImport("shell32.dll",CharSet=CharSet.Unicode,PreserveSig=false)]static extern void SHCreateItemFromParsingName(string name,IntPtr context,ref Guid iid,out IShellItem item);
 public static object Run(string path,string selected) {
  var list=new List<object>();IEnumAssocHandlers handlers=null;
  var editors=Editors();
  foreach(var editor in editors){
   if(selected==null)list.Add(new{id=editor.Key,name=editor.Key=="hornet.editor.notepadpp"?"Notepad++":System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName=="zh"?"记事本 (Notepad)":"Notepad"});
   else if(selected==editor.Key){if(!File.Exists(path)||Directory.Exists(path))throw new InvalidOperationException("A regular file is required.");using(var child=Process.Start(new ProcessStartInfo(editor.Value,"\""+Path.GetFullPath(path)+"\""){UseShellExecute=true})){}return new{completed=true};}
  }
  try{
   string extension=Path.GetExtension(path);if(String.IsNullOrEmpty(extension)){if(selected!=null)throw new InvalidOperationException("The selected application is no longer installed.");return new {apps=list};}
   try{SHAssocEnumHandlers(extension,1,out handlers);}catch(COMException){if(selected!=null)throw;return new{apps=list};}IAssocHandler handler;uint fetched;
   while(handlers.Next(1,out handler,out fetched)==0&&fetched==1){try{
    string id,name;handler.GetName(out id);handler.GetUIName(out name);if(String.IsNullOrEmpty(id)||String.IsNullOrEmpty(name))continue;
    if(selected==null){bool duplicate=false;foreach(var editor in editors){var filename=Path.GetFileName(editor.Value);if(String.Equals(id,editor.Value,StringComparison.OrdinalIgnoreCase)||id.EndsWith("\\"+filename,StringComparison.OrdinalIgnoreCase)||String.Equals(name,editor.Key=="hornet.editor.notepadpp"?"Notepad++":"Notepad",StringComparison.OrdinalIgnoreCase)){duplicate=true;break;}}if(!duplicate)list.Add(new {id=id,name=name});continue;}
    if(!String.Equals(id,selected,StringComparison.OrdinalIgnoreCase))continue;
    IShellItem item=null;object data=null;try{Guid itemId=typeof(IShellItem).GUID,bhid=new Guid("b8c0bd9f-ed24-455c-83e6-d5390c4fe8c4"),dataId=new Guid("0000010e-0000-0000-C000-000000000046");SHCreateItemFromParsingName(Path.GetFullPath(path),IntPtr.Zero,ref itemId,out item);item.BindToHandler(IntPtr.Zero,ref bhid,ref dataId,out data);handler.Invoke(data);return new {completed=true};}finally{if(data!=null)Marshal.ReleaseComObject(data);if(item!=null)Marshal.ReleaseComObject(item);}
   }finally{Marshal.ReleaseComObject(handler);}}
   if(selected!=null)throw new InvalidOperationException("The selected file association is no longer available.");return new {apps=list};
  }finally{if(handlers!=null)Marshal.ReleaseComObject(handlers);}
 }
}
