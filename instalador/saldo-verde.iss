; Instalador do Saldo Verde (Inno Setup 6). Montado por .github/workflows/versao.yml
; Instala só para o usuário atual, sem pedir senha de administrador.
#ifndef Versao
  #define Versao "0.0.0"
#endif

[Setup]
AppId={{6E0C2B7B-5B0E-4C39-9B57-5A1D0E7F4B21}
AppName=Saldo Verde
AppVersion={#Versao}
AppVerName=Saldo Verde {#Versao}
AppPublisher=Kitow2
AppPublisherURL=https://github.com/Kitow2/saldo-verde
VersionInfoVersion={#Versao}
DefaultDirName={autopf}\Saldo Verde
DisableProgramGroupPage=yes
DisableDirPage=no
PrivilegesRequired=lowest
MinVersion=10.0
CloseApplications=no
SetupIconFile=..\sistema\saldo-verde.ico
UninstallDisplayIcon={app}\sistema\saldo-verde.ico
OutputDir=..\saida
OutputBaseFilename=Saldo-Verde-Instalador-v{#Versao}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"

[Files]
Source: "..\LICENSE"; DestDir: "{app}"; DestName: "LICENSE.txt"; Flags: ignoreversion
Source: "..\sistema\servidor.js"; DestDir: "{app}\sistema"; Flags: ignoreversion
Source: "..\sistema\saldo-verde.ico"; DestDir: "{app}\sistema"; Flags: ignoreversion
Source: "..\sistema\publico\*"; DestDir: "{app}\sistema\publico"; Flags: ignoreversion
Source: "..\motor\node.exe"; DestDir: "{app}\sistema\motor"; Flags: ignoreversion
Source: "..\motor\LICENSE"; DestDir: "{app}\sistema\motor"; DestName: "node-LICENSE.txt"; Flags: ignoreversion

[Dirs]
; Nunca apaga os dados da pessoa, nem ao desinstalar.
Name: "{app}\dados"; Flags: uninsneveruninstall

[Icons]
Name: "{autoprograms}\Saldo Verde"; Filename: "{app}\sistema\motor\node.exe"; Parameters: "servidor.js"; WorkingDir: "{app}\sistema"; IconFilename: "{app}\sistema\saldo-verde.ico"; Comment: "Abrir o Saldo Verde"; Flags: runminimized
Name: "{autoprograms}\Saldo Verde - meus dados"; Filename: "{app}\dados"
Name: "{autodesktop}\Saldo Verde"; Filename: "{app}\sistema\motor\node.exe"; Parameters: "servidor.js"; WorkingDir: "{app}\sistema"; IconFilename: "{app}\sistema\saldo-verde.ico"; Comment: "Abrir o Saldo Verde"; Flags: runminimized; Tasks: desktopicon

[Run]
Filename: "{app}\sistema\motor\node.exe"; Parameters: "servidor.js"; WorkingDir: "{app}\sistema"; Description: "Abrir o Saldo Verde agora"; Flags: postinstall nowait skipifsilent runminimized

[Code]
// Desliga só o Saldo Verde desta pasta, para poder trocar ou remover os arquivos.
procedure Desligar;
var
  Alvo: String;
  R: Integer;
begin
  Alvo := ExpandConstant('{app}\sistema\motor\node.exe');
  if not FileExists(Alvo) then exit;
  StringChangeEx(Alvo, '''', '''''', True);
  Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
    '-NoProfile -Command "Get-Process node -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq ''' + Alvo + ''' } | Stop-Process -Force; Start-Sleep -Milliseconds 700"',
    '', SW_HIDE, ewWaitUntilTerminated, R);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Desligar;
  Result := '';
end;

procedure CurUninstallStepChanged(Passo: TUninstallStep);
begin
  if Passo = usUninstall then Desligar;
end;
