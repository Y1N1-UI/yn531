@echo off
chcp 65001 >nul
title Alipay AI Demo - Site (Port 8531)
cd /d "%~dp0"
echo Starting site server: http://localhost:8531
echo This window serves the pages. Keep it open. Backend is optional.
node yn_server.js
pause
