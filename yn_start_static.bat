@echo off
chcp 65001 >nul
title Alipay AI Demo - Offline Static Site (Port 8532)
cd /d "%~dp0"
echo Starting offline static server: http://localhost:8532
echo (No backend / no database needed. Data areas will show placeholders.)
node yn_static_server.js
pause
