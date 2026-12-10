/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：服务消息控制器（对应消息页「服务消息」Tab，数据表 yn_service_msg）。
 *       GET /api/yn_service_msg?limit=&keyword=   服务消息列表（含关键词过滤）
 *       服务消息属私密数据（与支付消息同口径），统一挂 yn_user_auth：
 *       未登录直接返回 code=401，前端显示未登录状态。
 *       卡片文案、发送方、图标、标签行、动作按钮全部来自数据库，
 *       后台「服务消息管理」增删改后，前台刷新即变，前端不写死任何一条消息。
 */
const yn_pool = require('../config/yn_db');

const YN_SERVICE_FIELDS =
  'yn_id, yn_sender, yn_icon, yn_sub, yn_time_text, yn_title, ' +
  'yn_tag1_key, yn_tag1_val, yn_tag2_key, yn_tag2_val, yn_action, yn_logo, yn_sort';

async function yn_listServiceMsg(req, res) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit || 20), 1), 50);
    const keyword = String(req.query.keyword || '').trim();

    const where = [];
    const params = [];
    if (keyword) {
      where.push('(yn_sender LIKE ? OR yn_title LIKE ? OR yn_tag1_val LIKE ? OR yn_tag2_val LIKE ?)');
      const like = '%' + keyword + '%';
      params.push(like, like, like, like);
    }
    const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';

    const [rows] = await yn_pool.query(
      'SELECT ' + YN_SERVICE_FIELDS + ' FROM yn_service_msg' + whereSql +
      ' ORDER BY yn_sort DESC, yn_id DESC LIMIT ?',
      params.concat([limit])
    );

    console.log('【服务消息】用户 ' + req.yn_user.phone + ' 查询列表，关键词 "' + keyword + '"，返回 ' + rows.length + ' 条');
    res.json({ code: 0, message: '查询成功', data: rows });
  } catch (err) {
    console.error('【服务消息】查询失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

module.exports = { yn_listServiceMsg };