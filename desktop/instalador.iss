[Setup]
AppId=com.clubsystems.desktop
AppName=Club Systems
AppVersion=0.1.0.20261210
AppPublisher=Club Systems
DefaultDirName={localappdata}\Programs\Club Systems
DefaultGroupName=Club Systems
PrivilegesRequired=lowest
SetupArchitecture=x64
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\release\instalador-final
OutputBaseFilename=ClubSystems-Setup
SetupIconFile=assets\club-systems.ico
UninstallDisplayIcon={app}\ClubSystems.exe
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
DisableProgramGroupPage=yes
CloseApplications=yes
Uninstallable=not Verificar
CreateUninstallRegKey=not Verificar
InfoBeforeFile=instalacion.txt
[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"
[Files]
Source: "..\release\instalador-actual\win-unpacked\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{autodesktop}\Club Systems"; Filename: "{app}\ClubSystems.exe"; Check: not Verificar
Name: "{group}\Club Systems"; Filename: "{app}\ClubSystems.exe"
[Run]
Filename: "{app}\ClubSystems.exe"; Description: "Abrir Club Systems"; Flags: nowait postinstall skipifsilent unchecked

[Code]
function Verificar: Boolean;
begin
  Result := ExpandConstant('{param:VERIFICAR|0}') = '1';
end;
