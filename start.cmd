@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "node_modules\.bin\vite.cmd" call install.cmd || exit /b 1
call npm.cmd run build || exit /b 1
call npm.cmd start
