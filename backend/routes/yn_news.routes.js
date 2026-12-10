/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：支付宝资讯路由（列表分页/分类筛选/关键词搜索，另提供分类列表与详情）
 */
const express = require('express');
const yn_router = express.Router();
const { yn_getNewsList, yn_getNewsDetail, yn_getNewsCategories } = require('../controllers/yn_news.controller');

yn_router.get('/yn_news/categories', yn_getNewsCategories); // 必须在 /:id 之前注册
yn_router.get('/yn_news', yn_getNewsList);
yn_router.get('/yn_news/:id', yn_getNewsDetail);

module.exports = yn_router;
