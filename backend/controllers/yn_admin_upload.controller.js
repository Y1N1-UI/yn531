/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-14 | 大模型：DeepSeek-V4.1-Flash
 * 说明：后台上传控制器。
 *       POST /api/yn_admin/upload  上传一张图片，保存到 frontend/images/uploads/，
 *       返回可直接写入图文/图标字段的相对路径（images/uploads/xxx.png）。
 *       仅登录管理员可调用（路由上挂 yn_auth）。
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const yn_uploadDir = path.join(__dirname, '..', '..', 'frontend', 'images', 'uploads');
fs.mkdirSync(yn_uploadDir, { recursive: true });

const yn_allowedMimes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
const yn_allowedExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

const yn_storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, yn_uploadDir);
  },
  filename: function (req, file, cb) {
    let ext = (path.extname(file.originalname || '') || '.png').toLowerCase();
    if (yn_allowedExts.indexOf(ext) === -1) ext = '.png';
    cb(null, 'yn_upload_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex') + ext);
  }
});

const yn_upload = multer({
  storage: yn_storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    if (yn_allowedMimes.indexOf(file.mimetype) !== -1) return cb(null, true);
    cb(new Error('仅支持 png / jpg / gif / webp 图片'));
  }
});

function yn_adminUploadImage(req, res) {
  if (!req.file) {
    return res.json({ code: 4001, message: '请选择要上传的图片', data: null });
  }
  const url = 'images/uploads/' + req.file.filename;
  console.log('【后台管理】图片上传成功：' + url + '，操作人 ' + (req.yn_admin ? req.yn_admin.username : '-'));
  res.json({ code: 0, message: '上传成功', data: { url: url } });
}

module.exports = { yn_upload, yn_adminUploadImage };
