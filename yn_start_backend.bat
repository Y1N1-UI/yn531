@echo off
chcp 65001 >nul
rem =====================================================================
rem 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
rem 说明：启动后台 API 服务（Express 内网端口 8540）
rem =====================================================================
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
