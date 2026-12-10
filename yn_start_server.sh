#!/usr/bin/env bash
# 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10
# 前端站点（统一入口 8531，同时把 /api 代理给后端 8540）
cd "$(dirname "$0")" || exit 1
echo "Starting site server: http://localhost:8531"
node yn_server.js
