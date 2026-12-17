/*
 * 姓名：杨楠 | 学号：24001010531
 * 时间：2026-12-05 | 大模型：DeepSeek-V4-Flash
 * 说明：智能账单分析控制器（结构化输出）。
 *       POST /api/yn_bill/parse  自然语言 → 结构化 JSON（校验 + 重试 + 入库）
 *       GET  /api/yn_bill/list   最近账单记录（首页与账单页共用）
 */
const yn_pool = require('../config/yn_db');
const { yn_parseBillText, yn_buildSystemPrompt } = require('../services/yn_bill_service');

async function yn_parseBill(req, res) {
  try {
    const text = String((req.body && req.body.text) || '').trim();
    const provider = (req.body && req.body.provider) === 'qiniu' ? 'qiniu' : 'siliconflow';
    if (!text) return res.json({ code: 4001, message: '请先输入账单描述', data: null });
    if (text.length > 800) return res.json({ code: 4001, message: '单次分析不超过 800 字', data: null });

    console.log('【账单分析】原始文本：' + text);
    const result = await yn_parseBillText(text, provider);

    if (!result.ok) {
      return res.json({
        code: 5002,
        message: '模型输出未通过结构化校验（已重试 1 次）',
        data: { errors: result.errors, raw: result.raw, attempts: result.attempts, prompt: yn_buildSystemPrompt() }
      });
    }

    const bill = result.data;

    // 入库：逐条写入，保留原始文本便于复核
    const saved = [];
    for (const r of bill.records) {
      const [ins] = await yn_pool.query(
        'INSERT INTO yn_bill_records (yn_raw_text, yn_date, yn_merchant, yn_amount, yn_direction, yn_category, yn_tags, yn_confidence, yn_need_review, yn_provider) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          text.slice(0, 500),
          r.date,
          r.merchant,
          r.amount,
          r.direction,
          r.category,
          r.tags.join('、'),
          r.confidence,
          r.need_review ? 1 : 0,
          provider
        ]
      );
      saved.push(Object.assign({ yn_id: ins.insertId }, r));
    }

    console.log('【账单分析】解析成功，' + saved.length + ' 条记录已入库，第 ' + result.attempts + ' 次通过校验');
    res.json({
      code: 0,
      message: '解析成功（第 ' + result.attempts + ' 次通过校验）',
      data: {
        records: saved,
        total_income: bill.total_income,
        total_expense: bill.total_expense,
        summary: bill.summary,
        attempts: result.attempts,
        prompt: yn_buildSystemPrompt(),
        model: process.env.LLM_MODEL || ''
      }
    });
  } catch (err) {
    console.error('【账单分析】异常：', err.message);
    const tip = err.status === 429 ? '请求过于频繁，请稍后再试' : '账单分析失败：' + (err.message || '上游服务调用异常，请稍后再试');
    res.json({ code: Number(err.code || 1), message: tip, data: null });
  }
}

/* 支付消息 / 账单详情统一查询字段（支付时间格式化为字符串，避免时区换算误差） */
const YN_BILL_FIELDS = `yn_id, yn_date, yn_merchant, yn_icon, yn_amount, yn_direction, yn_category, yn_tags,
  yn_confidence, yn_need_review, yn_provider, yn_created_at,
  DATE_FORMAT(yn_pay_time, '%Y-%m-%d %H:%i:%s') AS yn_pay_time,
  yn_pay_method, yn_goods, yn_acquirer, yn_clearing, yn_payee_full, yn_counterparty, yn_status, yn_reward,
  yn_order_title, yn_order_addr, yn_order_qty, yn_order_status`;

async function yn_listBills(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit || 20), 100);
    // type=pay：只返回支付消息（有支付时间的记录），按支付时间倒序，供服务消息页「支付消息」Tab 使用
    if (req.query.type === 'pay') {
      const [payRows] = await yn_pool.query(
        `SELECT ${YN_BILL_FIELDS} FROM yn_bill_records
         WHERE yn_pay_time IS NOT NULL ORDER BY yn_sort DESC, yn_pay_time DESC, yn_id DESC LIMIT ?`,
        [limit]
      );
      return res.json({ code: 0, message: '查询成功', data: payRows });
    }
    const [rows] = await yn_pool.query(
      `SELECT ${YN_BILL_FIELDS} FROM yn_bill_records ORDER BY yn_sort DESC, yn_id DESC LIMIT ?`,
      [limit]
    );
    res.json({ code: 0, message: '查询成功', data: rows });
  } catch (err) {
    console.error('【账单分析】查询记录失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: [] });
  }
}

/* GET /api/yn_bill/:id —— 单条账单详情（支付消息「查看详情」跳转的账单详情页使用） */
async function yn_getBill(req, res) {
  try {
    const yn_id = Number(req.params.id);
    if (!yn_id || yn_id < 1) return res.json({ code: 4001, message: '账单 ID 不合法', data: null });
    const [rows] = await yn_pool.query(
      `SELECT ${YN_BILL_FIELDS} FROM yn_bill_records WHERE yn_id = ? LIMIT 1`,
      [yn_id]
    );
    if (!rows.length) return res.json({ code: 4004, message: '账单不存在', data: null });
    res.json({ code: 0, message: '查询成功', data: rows[0] });
  } catch (err) {
    console.error('【账单详情】查询失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

module.exports = { yn_parseBill, yn_listBills, yn_getBill };
