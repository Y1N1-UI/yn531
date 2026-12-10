/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：离线静态服务器（纯静态站，端口 8532，不连数据库、不需要 node_modules）。
 *       后端（8531）关闭时用它单独托管 frontend/ 目录，页面骨架、按钮、图标、动画等
 *       写死内容照常浏览；需要接口的数据（余额、消息、推荐）显示「未登录」或
 *       「加载失败」占位，等同于手机没网时只看得到一部分。
 *       启动：node yn_static_server.js        或双击 yn_start_static.bat
 *       访问：http://localhost:8532
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const YN_ROOT = path.join(__dirname, 'frontend');
const YN_PORT = Number(process.env.STATIC_PORT || 8532);

// 常见静态资源类型（够用即可，不引第三方依赖）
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
  '.mp4': 'video/mp4'
};

function yn_send404(res, msg) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(msg);
}

const yn_server = http.createServer((req, res) => {
  // 去掉查询串，解码中文路径
  let yn_url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (yn_url === '/' || yn_url === '') yn_url = '/index.html';

  // 静态站没有接口：/api 一律 404，前端 fetch 走 catch 分支显示占位
  if (yn_url.startsWith('/api/')) {
    yn_send404(res, '离线静态模式：接口需启动后端（http://localhost:8531）');
    return;
  }

  const yn_file = path.normalize(path.join(YN_ROOT, yn_url));
  // 防止 ../ 越权访问 frontend 之外的文件
  if (!yn_file.startsWith(YN_ROOT)) {
    yn_send404(res, '403 路径不合法');
    return;
  }

  fs.stat(yn_file, (err, stat) => {
    if (err || !stat.isFile()) {
      yn_send404(res, '404 页面不存在：' + yn_url);
      return;
    }
    const yn_type = YN_MIME[path.extname(yn_file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': yn_type, 'Cache-Control': 'no-cache' });
    fs.createReadStream(yn_file).pipe(res);
  });
});

yn_server.listen(YN_PORT, () => {
  console.log('====================================================');
  console.log('离线静态站已启动（不连数据库、不需要后端）');
  console.log('访问地址：http://localhost:' + YN_PORT);
  console.log('说明：余额 / 消息 / 推荐等接口数据会显示占位，页面骨架与图标不受影响');
  console.log('姓名：杨楠    学号：24001010531');
  console.log('====================================================');
});