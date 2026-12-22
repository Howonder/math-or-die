using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class GameHost : Form {
 [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowDisplayAffinity(IntPtr window, uint affinity);
 [DllImport("user32.dll",SetLastError=true)] static extern bool GetWindowDisplayAffinity(IntPtr window, out uint affinity);
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 readonly WebView2 web = new WebView2();
 Rectangle windowedBounds;
 FormWindowState windowedState;
 bool full, english;
 bool enabledGuard=true, connected;
 void Protect(){
  if(!IsHandleCreated||IsDisposed)return;
  uint wanted=enabledGuard?17u:0u, actual;
  bool ok=SetWindowDisplayAffinity(Handle,wanted);
  if(!ok&&enabledGuard){wanted=1;ok=SetWindowDisplayAffinity(Handle,wanted);}
  string state="failed";
  if(ok){
   if(!GetWindowDisplayAffinity(Handle,out actual))state="unknown";
   else if(enabledGuard)state=actual==17?"excluded":actual==1?"monitor":"failed";
   else if(actual==0)state="off";
  }
  string label=state=="excluded"?(english?"Excluded from capture":"排除捕获"):
   state=="monitor"?(english?"Monitor only":"仅显示器可见"):
   state=="off"?(english?"Capture protection off":"防截屏已关闭"):
   state=="unknown"?(english?"Setting accepted, readback unavailable":"设置成功，无法回读"):
   (english?"Capture setting failed":"窗口捕获设置失败");
  Text="Math or Die   •   "+label;
  if(connected&&web.CoreWebView2!=null){
   var core=web.CoreWebView2;
   core.Settings.AreBrowserAcceleratorKeysEnabled=!enabledGuard;
   core.Settings.AreDefaultContextMenusEnabled=!enabledGuard;
   core.Settings.AreDevToolsEnabled=!enabledGuard;
   core.PostWebMessageAsString("capture-state:"+state);
  }
 }
 protected override void OnHandleCreated(EventArgs e){base.OnHandleCreated(e);Protect();}
 protected override void OnActivated(EventArgs e){base.OnActivated(e);Protect();}
 void ScreenMode(bool next){
  if(next==full)return;
  full=next;
  if(full){
   windowedState=WindowState;windowedBounds=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
   Rectangle target=Screen.FromControl(this).Bounds;
   WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=target;
  }else{FormBorderStyle=FormBorderStyle.Sizable;Bounds=windowedBounds;WindowState=windowedState;}
  Protect();
 }
 protected override async void OnShown(EventArgs e){
  base.OnShown(e);
  try{
   Protect();
   var file=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"MathOrDie.html");
   if(!File.Exists(file))throw new FileNotFoundException(file);
   var folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"MathOrDie","WebView15");
   Directory.CreateDirectory(folder);
   var env=await CoreWebView2Environment.CreateAsync(null,folder,new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required"));
   await web.EnsureCoreWebView2Async(env);
   var core=web.CoreWebView2;
   core.Settings.AreDevToolsEnabled=false;
   core.Settings.AreDefaultContextMenusEnabled=false;
   core.Settings.AreBrowserAcceleratorKeysEnabled=false;
   core.Settings.IsStatusBarEnabled=false;
   core.Settings.IsZoomControlEnabled=false;
   core.Settings.AreHostObjectsAllowed=false;
   core.Settings.IsWebMessageEnabled=true;
   core.WebMessageReceived+=(o,a)=>{
    Uri source;
    if(!Uri.TryCreate(a.Source,UriKind.Absolute,out source)||!source.IsFile||source.IsUnc||
       !String.Equals(source.LocalPath,file,StringComparison.OrdinalIgnoreCase))return;
    string command;
    try{command=a.TryGetWebMessageAsString();}catch(ArgumentException){return;}
    if(command!="capture:on"&&command!="capture:off")return;
    connected=true;enabledGuard=command=="capture:on";Protect();
   };
   core.Settings.IsGeneralAutofillEnabled=false;
   core.Settings.IsPasswordAutosaveEnabled=false;
   core.PermissionRequested+=(o,a)=>a.State=CoreWebView2PermissionState.Deny;
   core.NewWindowRequested+=(o,a)=>a.Handled=true;
   core.DownloadStarting+=(o,a)=>{if(!a.DownloadOperation.Uri.StartsWith("blob:",StringComparison.OrdinalIgnoreCase))a.Cancel=true;};
   core.NavigationStarting+=(o,a)=>{
    Uri dest;
    if(!Uri.TryCreate(a.Uri,UriKind.Absolute,out dest)||!dest.IsFile||!String.Equals(dest.LocalPath,file,StringComparison.OrdinalIgnoreCase))a.Cancel=true;
   };
   core.ContainsFullScreenElementChanged+=(o,a)=>ScreenMode(core.ContainsFullScreenElement);
   core.NavigationCompleted+=async(o,a)=>{
    try{english=await core.ExecuteScriptAsync("document.documentElement.lang==='en'")=="true";Protect();web.Focus();}
    catch(InvalidOperationException){}
   };
   core.Navigate(new Uri(file).AbsoluteUri);
  }catch(Exception ex){
   MessageBox.Show("请完整解压，确认已安装 Microsoft Edge WebView2 Runtime 和 .NET Framework 4.8。也可以用浏览器打开 MathOrDie.html，浏览器版不含 Windows 窗口捕获保护。\n\n"+ex.Message,"Math or Die");
   Close();
  }
 }
 GameHost(){
  StartPosition=FormStartPosition.CenterScreen;ClientSize=new Size(1280,800);
  MinimumSize=new Size(640,450);BackColor=Color.Black;
  web.Dock=DockStyle.Fill;Controls.Add(web);
 }
 [STAThread] static void Main(){
  SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  Application.Run(new GameHost());
 }
}
