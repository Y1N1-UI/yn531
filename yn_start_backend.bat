@echo off
chcp 65001 >nul
title Alipay AI Demo - Backend (Port 8540)
cd /d "%~dp0backend"
if not exist node_modules (
  echo Installing dependencies, please wait...
  call npm install
)
echo Starting backend API: http://127.0.0.1:8540
echo Reminder: open pages at http://localhost:8531 (run yn_start_server.bat first)
node app.js
pause
