#!/usr/bin/env bash
# 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10
# 离线静态站：后端关闭时也能打开 frontend/ 下的页面
cd "$(dirname "$0")" || exit 1
echo "Starting offline static server: http://localhost:8532"
node yn_static_server.js
