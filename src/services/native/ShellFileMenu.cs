using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

// Host the actual Explorer menu, including installed shell extensions and Open With.
public class ShellFileMenu : Form {
    [ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IShellItem {
        void BindToHandler(IntPtr context, ref Guid handler, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out object result);
        void GetParent(out IShellItem parent); void GetDisplayName(uint flags, out IntPtr name);
        void GetAttributes(uint mask, out uint attributes); void Compare(IShellItem other, uint flags, out int order);
    }
    [ComImport, Guid("000214e4-0000-0000-c000-000000000046"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IContextMenu {
        [PreserveSig] int QueryContextMenu(IntPtr menu, uint index, uint first, uint last, uint flags);
        void InvokeCommand(ref Command command);
        void GetCommandString(UIntPtr id, uint type, IntPtr reserved, IntPtr text, uint count);
    }
    [ComImport, Guid("bcdcd851-929a-11d1-967e-00c04fc29d45"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IContextMenu3 {
        [PreserveSig] int QueryContextMenu(IntPtr menu, uint index, uint first, uint last, uint flags);
        void InvokeCommand(ref Command command);
        void GetCommandString(UIntPtr id, uint type, IntPtr reserved, IntPtr text, uint count);
        [PreserveSig] int HandleMenuMsg(uint message, IntPtr wparam, IntPtr lparam);
        [PreserveSig] int HandleMenuMsg2(uint message, IntPtr wparam, IntPtr lparam, out IntPtr result);
    }
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    struct Command {
        public int size; public uint mask; public IntPtr window, verb, parameters, directory;
        public int show, hotkey; public IntPtr icon, title, verbW, parametersW, directoryW, titleW;
        public System.Drawing.Point point;
    }
    [DllImport("shell32.dll", CharSet=CharSet.Unicode, PreserveSig=false)]
    static extern void SHCreateItemFromParsingName(string name, IntPtr context, ref Guid iid, out IShellItem item);
    [DllImport("user32.dll")] static extern IntPtr CreatePopupMenu();
    [DllImport("user32.dll")] static extern bool DestroyMenu(IntPtr menu);
    [DllImport("user32.dll")] static extern uint TrackPopupMenuEx(IntPtr menu, uint flags, int x, int y, IntPtr owner, IntPtr parameters);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr wparam, IntPtr lparam);
    IContextMenu3 messages;
    protected override void WndProc(ref Message message) {
        if(messages!=null && (message.Msg==0x117 || message.Msg==0x2b || message.Msg==0x2c || message.Msg==0x120)) {
            IntPtr result;
            if(messages.HandleMenuMsg2((uint)message.Msg,message.WParam,message.LParam,out result)==0) { message.Result=result; return; }
        }
        base.WndProc(ref message);
    }
    public static void ShowFile(string path) {
        if(!File.Exists(path))throw new FileNotFoundException();
        Application.EnableVisualStyles();
        using(var owner=new ShellFileMenu()) {
            owner.ShowInTaskbar=false; owner.Opacity=0; owner.Width=1; owner.Height=1;
            IShellItem item=null; object menuObject=null; IntPtr menu=IntPtr.Zero;
            try {
                Guid itemId=typeof(IShellItem).GUID, handler=new Guid("3981e225-f559-11d3-8e3a-00c04f6837d5"), menuId=typeof(IContextMenu).GUID;
                SHCreateItemFromParsingName(Path.GetFullPath(path),IntPtr.Zero,ref itemId,out item);
                item.BindToHandler(IntPtr.Zero,ref handler,ref menuId,out menuObject);
                var context=(IContextMenu)menuObject; owner.messages=menuObject as IContextMenu3;
                menu=CreatePopupMenu(); if(menu==IntPtr.Zero)throw new InvalidOperationException();
                Marshal.ThrowExceptionForHR(context.QueryContextMenu(menu,0,1,0x7fff,0));
                owner.Show(); SetForegroundWindow(owner.Handle);
                var point=Cursor.Position;
                uint command=TrackPopupMenuEx(menu,0x102,point.X,point.Y,owner.Handle,IntPtr.Zero);
                if(command!=0) {
                    var invoke=new Command {size=Marshal.SizeOf(typeof(Command)),mask=0x4000,window=owner.Handle,verb=new IntPtr(command-1),verbW=new IntPtr(command-1),show=1};
                    context.InvokeCommand(ref invoke);
                }
                PostMessage(owner.Handle,0,IntPtr.Zero,IntPtr.Zero);
            } finally {
                owner.messages=null;
                if(menu!=IntPtr.Zero)DestroyMenu(menu);
                if(menuObject!=null)Marshal.ReleaseComObject(menuObject);
                if(item!=null)Marshal.ReleaseComObject(item);
            }
        }
    }
}
