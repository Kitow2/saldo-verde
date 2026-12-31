@echo off
rem Cria o atalho "Saldo Verde", com icone, na pasta principal e na area de trabalho.
rem Com a palavra "auto" (usada pelo iniciar.bat), acerta so o atalho da pasta principal, sem perguntar nada.
setlocal
set "SV_SISTEMA=%~dp0"
set "SV_MODO=%~1"
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $s=$env:SV_SISTEMA.TrimEnd('\'); $pastas=@(Split-Path $s -Parent); if($env:SV_MODO -ne 'auto'){ $pastas+=[Environment]::GetFolderPath('Desktop') }; $w=New-Object -ComObject WScript.Shell; foreach($d in $pastas){ $a=$w.CreateShortcut((Join-Path $d 'Saldo Verde.lnk')); $a.TargetPath=(Join-Path $s 'iniciar.bat'); $a.Arguments=''; $a.WorkingDirectory=$s; $a.IconLocation=(Join-Path $s 'saldo-verde.ico')+',0'; $a.WindowStyle=7; $a.Description='Abrir o Saldo Verde'; $a.Save() }"
if errorlevel 1 goto falhou

rem Anota para qual pasta o atalho foi feito e evita que o Git trate o atalho local como mudanca do projeto.
<nul set /p ="%~dp0" >"%~dp0.atalho"
git -C "%~dp0.." update-index --skip-worktree "Saldo Verde.lnk" >nul 2>nul
if /i "%SV_MODO%"=="auto" exit /b 0
echo.
echo   Pronto! O atalho "Saldo Verde" esta na pasta do programa e na area de trabalho.
echo.
pause
exit /b 0

:falhou
if /i "%SV_MODO%"=="auto" exit /b 1
echo.
echo   Nao consegui criar o atalho. Voce pode abrir pelo arquivo iniciar.bat.
echo.
pause
exit /b 1
