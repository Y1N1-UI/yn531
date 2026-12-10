#!/usr/bin/env bash
# 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-05
cd "$(dirname "$0")/backend" || exit 1
if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm install
fi
echo "Starting backend API: http://127.0.0.1:8540"
echo "Reminder: open pages at http://localhost:8531 (run yn_start_server.sh first)"
node app.js
