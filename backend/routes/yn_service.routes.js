/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：服务消息路由。服务消息属于私密数据，统一挂 yn_user_auth 鉴权：
 *       未登录 / 令牌失效一律返回 code=401，前端据此显示未登录状态。
 */
const express = require('express');
const yn_router = express.Router();
const { yn_user_auth } = require('../middleware/yn_user_auth');
const { yn_listServiceMsg } = require('../controllers/yn_service.controller');

yn_router.get('/yn_service_msg', yn_user_auth, yn_listServiceMsg);

module.exports = yn_router;