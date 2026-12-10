/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：前端站点服务器（统一入口 http://localhost:8531，零依赖，不需要 node_modules）。
 *       它做两件事：
 *         1. 托管 frontend/ 下的全部页面与静态资源 —— 只要这个进程开着，8531 就能打开；
 *         2. 把 /api/* 反向代理给后端（127.0.0.1:8540）—— 后端开着就走真实接口，
 *            后端关着就立刻返回 503，前端显示「未登录 / 加载失败」占位，页面照常浏览。
 *       启动：node yn_server.js    或双击 yn_start_server.bat
 *       后端：在 backend 目录 node app.js（8540），开着才有真实数据。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const YN_ROOT = path.join(__dirname, 'frontend');
const YN_PORT = Number(process.env.SITE_PORT || 8531);
const YN_API_PORT = Number(process.env.API_PORT || 8540);

const YN_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8'
};

// 后端没启动时统一返回 503 + JSON，前端各页 fetch 走 catch / code 判断显示占位
function yn_api_offline(res, yn_path) {
  if (res.headersSent) return;
  res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({
    code: 503,
    message: '后端未启动（当前为离线静态模式）：' + yn_path,
    data: null
  }));
}

// 接口反向代理：登录态、上传、SSE 流式回复都用流式转发，不缓冲
function yn_proxy_api(req, res) {
  const yn_proxy_req = http.request({
    host: '127.0.0.1',
    port: YN_API_PORT,
    path: req.url,
    method: req.method,
    headers: Object.assign({}, req.headers, { host: '127.0.0.1:' + YN_API_PORT })
  }, yn_proxy_res => {
    res.writeHead(yn_proxy_res.statusCode, yn_proxy_res.headers);
    yn_proxy_res.pipe(res);
  });

  // SSE / 长请求不设超时
  yn_proxy_req.setTimeout(0);
  yn_proxy_req.on('error', () => yn_api_offline(res, (req.url || '').split('?')[0]));
  req.pipe(yn_proxy_req);
}

function yn_serve_static(req, res) {
  let yn_url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (yn_url === '/' || yn_url === '') yn_url = '/index.html';

  const yn_file = path.normalize(path.join(YN_ROOT, yn_url));
  if (!yn_file.startsWith(YN_ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 路径不合法');
    return;
  }

  fs.stat(yn_file, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 页面不存在：' + yn_url);
      return;
    }
    // 只有页面与脚本改版频繁，其它资源走缓存
    const yn_cache = /\.(png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf|mp4|mp3)$/i.test(yn_file)
      ? 'public, max-age=86400'
      : 'no-cache';
    res.writeHead(200, {
      'Content-Type': YN_MIME[path.extname(yn_file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': yn_cache
    });
    fs.createReadStream(yn_file).pipe(res);
  });
}

const yn_server = http.createServer((req, res) => {
  const yn_url = req.url || '/';
  if (yn_url.startsWith('/api/') || yn_url === '/api') {
    yn_proxy_api(req, res);
    return;
  }
  yn_serve_static(req, res);
});

yn_server.listen(YN_PORT, () => {
  console.log('====================================================');
  console.log('前端站点已启动：http://localhost:' + YN_PORT);
  console.log('/api/* 代理到后端 http://127.0.0.1:' + YN_API_PORT);
  console.log('后端开着 = 真实数据；后端关着 = 静态页面 + 未登录/加载失败占位');
  console.log('姓名：杨楠    学号：24001010531');
  console.log('====================================================');
});