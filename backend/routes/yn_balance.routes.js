/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：余额路由。余额属于私密数据，统一挂 yn_user_auth 鉴权：
 *       未登录 / 令牌失效一律返回 code=401，前端据此跳转登录页。
 */
const express = require('express');
const yn_router = express.Router();
const { yn_user_auth } = require('../middleware/yn_user_auth');
const { yn_getBalance } = require('../controllers/yn_balance.controller');

yn_router.get('/yn_balance', yn_user_auth, yn_getBalance);

module.exports = yn_router;