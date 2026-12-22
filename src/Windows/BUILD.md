# Windows x64

GameHost.cs targets .NET Framework 4.8 WinForms. The included application uses Microsoft.Web.WebView2 1.0.3537.50. In the full Windows distribution, keep the net462 Core and WinForms assemblies, runtimes/win-x64/native/WebView2Loader.dll, both WebView2 license documents, settings.js and bank.js alongside MathOrDie.exe and MathOrDie.html. Install the Microsoft Edge WebView2 Runtime before running.

For a source-only package, restore these three DLLs from the matching Microsoft.Web.WebView2 NuGet release. From a Visual Studio Developer Command Prompt targeting .NET Framework 4.8 in this directory, run

```bat
csc /target:winexe /platform:x64 /optimize+ /out:MathOrDie.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:Microsoft.Web.WebView2.Core.dll /r:Microsoft.Web.WebView2.WinForms.dll GameHost.cs
```

For a rebuild with build.py place the resulting executable in src and the DLLs in src/Windows. The protected host opens only its own local HTML. A title-bar status reports display affinity, not a guarantee of protection. See https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity .
