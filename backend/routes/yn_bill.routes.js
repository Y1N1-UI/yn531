/*
 * 姓名：杨楠 | 学号：24001010531
 * 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：智能账单分析路由（结构化输出）。
 *       POST /api/yn_bill/parse      自然语言 → 结构化 JSON（公开：AI 页未登录也能用）
 *       GET  /api/yn_bill/list       账单列表（私密：需前台登录，支付消息 / 余额页使用）
 *       GET  /api/yn_bill/:id        账单详情（私密：需前台登录，账单详情页使用）
 */
const express = require('express');
const yn_router = express.Router();
const { yn_user_auth } = require('../middleware/yn_user_auth');
const { yn_parseBill, yn_listBills, yn_getBill } = require('../controllers/yn_bill.controller');

yn_router.post('/yn_bill/parse', yn_parseBill);
// 账单属私密数据：列表与详情都要求登录，未登录返回 code=401
yn_router.get('/yn_bill/list', yn_user_auth, yn_listBills);
// 详情必须写在 /yn_bill/list 之后，避免 list 被当成 id
yn_router.get('/yn_bill/:id', yn_user_auth, yn_getBill);

module.exports = yn_router;