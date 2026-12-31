@echo off
rem Cria o atalho "Saldo Verde", com icone, na pasta principal e na area de trabalho.
setlocal
set "SV_SISTEMA=%~dp0"
powershell.exe -NoProfile -Command "$s=$env:SV_SISTEMA.TrimEnd('\'); $w=New-Object -ComObject WScript.Shell; foreach($d in @((Split-Path $s -Parent),[Environment]::GetFolderPath('Desktop'))){ $a=$w.CreateShortcut((Join-Path $d 'Saldo Verde.lnk')); $a.TargetPath=(Join-Path $s 'iniciar.bat'); $a.WorkingDirectory=$s; $a.IconLocation=(Join-Path $s 'saldo-verde.ico'); $a.WindowStyle=7; $a.Description='Abrir o Saldo Verde'; $a.Save() }"
if errorlevel 1 (
  echo.
  echo   Nao consegui criar o atalho. Voce pode abrir pelo arquivo iniciar.bat.
) else (
  echo.
  echo   Pronto! O atalho "Saldo Verde" esta na pasta do programa e na area de trabalho.
)
echo.
pause
