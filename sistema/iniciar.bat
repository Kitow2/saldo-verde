@echo off
setlocal
title Saldo Verde
cd /d "%~dp0"
rem Guarda o iniciador antigo, que ficava fora desta pasta.
if exist "..\Abrir Meu Controle Financeiro.bat" move /y "..\Abrir Meu Controle Financeiro.bat" "iniciador-antigo.bat" >nul 2>nul

rem Na primeira vez, ou se a pasta mudou de lugar, acerta o icone e o caminho do atalho.
set "SV_ANTES="
if exist ".atalho" set /p SV_ANTES=<".atalho"
if /i not "%SV_ANTES%"=="%~dp0" call "%~dp0criar-atalho.bat" auto

set "MOTOR=%~dp0motor\node.exe"
if exist "%MOTOR%" goto abrir

rem Usa o Node.js do computador, se ja existir uma versao recente.
where node >nul 2>nul
if errorlevel 1 goto instalar
node -e "process.exit(+process.versions.node.split('.')[0]>=16?0:1)" >nul 2>nul
if errorlevel 1 goto instalar
set "MOTOR=node"
goto abrir

:instalar
echo.
echo   Primeira vez: baixando o motor do programa (Node.js, 34 MB).
echo   Isso acontece uma vez so. Aguarde...
echo.
if not exist motor mkdir motor
cd motor
curl.exe -fL --retry 3 -o node.tgz https://registry.npmjs.org/node-win-x64/-/node-win-x64-22.24.0.tgz
if errorlevel 1 goto falhou
tar.exe -xzf node.tgz
if errorlevel 1 goto falhou
certutil -hashfile package\bin\node.exe SHA256 | findstr /i "f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825" >nul
if errorlevel 1 goto falhou
move /y package\bin\node.exe node.exe >nul
if errorlevel 1 goto falhou
rd /s /q package
del node.tgz
cd ..

:abrir
start "Saldo Verde" /min "%MOTOR%" servidor.js
exit /b 0

:falhou
echo.
echo   Nao consegui baixar o motor. Confira a internet e abra este arquivo de novo.
echo.
pause
exit /b 1
