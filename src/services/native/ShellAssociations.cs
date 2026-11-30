using System;
using System.IO;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public static class ShellAssociations {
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
  try{
   string extension=Path.GetExtension(path);if(String.IsNullOrEmpty(extension))return new {apps=list};
   SHAssocEnumHandlers(extension,1,out handlers);IAssocHandler handler;uint fetched;
   while(handlers.Next(1,out handler,out fetched)==0&&fetched==1){try{
    string id,name;handler.GetName(out id);handler.GetUIName(out name);if(String.IsNullOrEmpty(id)||String.IsNullOrEmpty(name))continue;
    if(selected==null){list.Add(new {id=id,name=name});continue;}
    if(!String.Equals(id,selected,StringComparison.OrdinalIgnoreCase))continue;
    IShellItem item=null;object data=null;try{Guid itemId=typeof(IShellItem).GUID,bhid=new Guid("b8c0bd9f-ed24-455c-83e6-d5390c4fe8c4"),dataId=new Guid("0000010e-0000-0000-C000-000000000046");SHCreateItemFromParsingName(Path.GetFullPath(path),IntPtr.Zero,ref itemId,out item);item.BindToHandler(IntPtr.Zero,ref bhid,ref dataId,out data);handler.Invoke(data);return new {completed=true};}finally{if(data!=null)Marshal.ReleaseComObject(data);if(item!=null)Marshal.ReleaseComObject(item);}
   }finally{Marshal.ReleaseComObject(handler);}}
   if(selected!=null)throw new InvalidOperationException("The selected file association is no longer available.");return new {apps=list};
  }finally{if(handlers!=null)Marshal.ReleaseComObject(handlers);}
 }
}
