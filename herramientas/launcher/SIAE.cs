using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

class SIAE {
  [STAThread]
  static void Main() {
    try {
      var baseDir = AppDomain.CurrentDomain.BaseDirectory;
      var node = Path.Combine(baseDir, "runtime", "node.exe");
      var script = Path.Combine(baseDir, "app", "herramientas", "siae-launcher.cjs");
      if (!File.Exists(node)) { MessageBox.Show("No se encontró runtime\\node.exe en:\n" + baseDir, "SIAE", MessageBoxButtons.OK, MessageBoxIcon.Error); return; }
      if (!File.Exists(script)) { MessageBox.Show("No se encontró el lanzador de SIAE en:\n" + script, "SIAE", MessageBoxButtons.OK, MessageBoxIcon.Error); return; }
      var psi = new ProcessStartInfo(node, "\"" + script.Replace("\"", "\\\"") + "\"");
      psi.WorkingDirectory = Path.Combine(baseDir, "app");
      psi.UseShellExecute = false;
      psi.CreateNoWindow = true;
      psi.WindowStyle = ProcessWindowStyle.Hidden;
      Process.Start(psi);
    } catch (Exception ex) {
      MessageBox.Show("No se pudo iniciar SIAE:\n" + ex.Message, "SIAE", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
  }
}
