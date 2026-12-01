using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Windows.Forms;

internal static class PortableLauncher {
    // Windows CommandLineToArgvW quoting, including quotes and trailing slashes.
    private static string Quote(string value) {
        var result = new StringBuilder("\"");
        int slashes = 0;
        foreach (char item in value) {
            if (item == '\\') { slashes++; continue; }
            result.Append('\\', item == '"' ? slashes * 2 + 1 : slashes);
            result.Append(item);
            slashes = 0;
        }
        return result.Append('\\', slashes * 2).Append('"').ToString();
    }

    [STAThread]
    private static int Main(string[] args) {
        try {
            string root = AppDomain.CurrentDomain.BaseDirectory;
            string executable = Path.Combine(root, "app", "Hornet Remote Suite.exe");
            if (!File.Exists(executable)) throw new IOException("程序文件不完整，请完整解压便携版 ZIP 后再运行。\nPlease extract the complete portable ZIP before launching.");
            string data = Environment.GetEnvironmentVariable("HORNET_USER_DATA");
            if (String.IsNullOrWhiteSpace(data)) data = Path.Combine(root, "data");
            data = Path.GetFullPath(data);
            Directory.CreateDirectory(data);
            string probe = Path.Combine(data, ".hornet-write-" + Guid.NewGuid().ToString("N"));
            using (var stream = new FileStream(probe, FileMode.CreateNew, FileAccess.Write, FileShare.None, 1, FileOptions.DeleteOnClose)) { }
            var quoted = new string[args.Length];
            for (int index = 0; index < args.Length; index++) quoted[index] = Quote(args[index]);
            var start = new ProcessStartInfo(executable, String.Join(" ", quoted));
            start.UseShellExecute = false;
            start.WorkingDirectory = root;
            start.EnvironmentVariables["HORNET_USER_DATA"] = data;
            start.EnvironmentVariables.Remove("ELECTRON_RUN_AS_NODE");
            using (var child = Process.Start(start)) {
                child.WaitForExit();
                return child.ExitCode;
            }
        } catch (Exception error) {
            MessageBox.Show("无法启动 Hornet 便携版。请确认 ZIP 已完整解压，并且所在目录允许当前用户写入。\nUnable to start. Extract the ZIP into a writable folder.\n\n" + error.Message,
                "Hornet Remote Suite Portable", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}
