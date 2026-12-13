[Setup]
AppId=greenpandorik.PKBTool
AppName=PKBTool
AppVersion={#Version}
AppPublisher=greenpandorik
AppPublisherURL=https://github.com/greenpandorik/PKBTool
DefaultDirName={localappdata}\Programs\PKBTool
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
OutputDir=..\dist
OutputBaseFilename=PKBTool-Setup-x64
UninstallDisplayIcon={app}\pkbtool.exe
WizardStyle=modern
Compression=lzma2
[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"
Name: "german"; MessagesFile: "compiler:Languages\German.isl"
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
[Files]
Source: "..\target\release\pkbtool.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"
Source: "..\Inter-OFL.txt"; DestDir: "{app}"
[Icons]
Name: "{userprograms}\PKBTool"; Filename: "{app}\pkbtool.exe"; Parameters: "gui"
[Run]
Filename: "{app}\pkbtool.exe"; Parameters: "gui"; Flags: nowait postinstall skipifsilent
