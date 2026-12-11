@echo off
chcp 65001 >nul
rem =====================================================================
rem 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
rem 说明：启动站点服务（静态页面 + /api 反向代理，浏览器入口 8531）
rem =====================================================================
title Alipay AI Demo - Site (Port 8531)
cd /d "%~dp0"
echo Starting site server: http://localhost:8531
echo This window serves the pages. Keep it open. Backend is optional.
node yn_server.js
pause
