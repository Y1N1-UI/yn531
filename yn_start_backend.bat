@echo off
chcp 65001 >nul
title Alipay AI Demo - Backend (Port 8540)
cd /d "%~dp0backend"
if not exist node_modules (
  echo Installing dependencies, please wait...
  call npm install
)
echo Starting server: http://127.0.0.1:8540
node app.js
pause
