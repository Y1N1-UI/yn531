/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：健康检查路由（原调试接口 /api/yn_db_connect 已按安全规范删除）
 */
const express = require('express');
const yn_router = express.Router();
const { yn_health } = require('../controllers/yn_database.controller');

yn_router.get('/yn_database/health', yn_health);

module.exports = yn_router;
