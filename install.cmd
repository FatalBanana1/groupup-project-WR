@echo off
setlocal
cd /d "%~dp0" || exit /b 1
call npm.cmd ci --include=dev --no-fund || exit /b 1
echo GroupUp dependencies installed.
