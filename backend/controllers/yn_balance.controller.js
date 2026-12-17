/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：余额控制器（私密数据，必须登录后才能访问，见 routes/yn_balance.routes.js）。
 *       GET /api/yn_balance   当前登录用户的可用余额 + 最近 3 笔余额变动明细
 *       余额取自 yn_users.yn_balance，明细取自 yn_bill_records，均为数据库真实数据，
 *       后台改动后刷新页面即可生效，前端不再写死任何金额。
 */
const yn_pool = require('../config/yn_db');

/* 金额统一格式化为两位小数字符串，避免浮点误差与前端重复处理 */
function yn_money(n) {
  return (Math.round(Number(n || 0) * 100) / 100).toFixed(2);
}

async function yn_getBalance(req, res) {
  try {
    const [userRows] = await yn_pool.query(
      'SELECT yn_balance FROM yn_users WHERE yn_id = ? LIMIT 1',
      [req.yn_user.id]
    );
    if (!userRows.length) return res.json({ code: 4004, message: '用户不存在', data: null });

    const balance = Number(userRows[0].yn_balance) || 0;

    // 最近 3 笔有支付时间的账单 = 余额变动明细（与支付消息同一条数据链）
    const [rows] = await yn_pool.query(
      `SELECT yn_id, yn_merchant, yn_icon, yn_amount, yn_direction,
              DATE_FORMAT(yn_pay_time, '%Y-%m-%d %H:%i:%s') AS yn_pay_time
       FROM yn_bill_records
       WHERE yn_pay_time IS NOT NULL
       ORDER BY yn_sort DESC, yn_pay_time DESC, yn_id DESC
       LIMIT 3`
    );

    // 由当前余额倒推每一笔交易发生后的余额：最新一笔之后 = 当前余额，往上逐笔加回支出 / 扣掉收入
    let running = balance;
    const details = rows.map(r => {
      const amount = Number(r.yn_amount) || 0;
      const after = running;
      running = r.yn_direction === '收入' ? running - amount : running + amount;
      return {
        yn_id: r.yn_id,
        name: r.yn_merchant,
        icon: r.yn_icon || 'images/yn_icon_shop.png',
        pay_time: r.yn_pay_time,
        direction: r.yn_direction,
        amount: amount,
        amount_text: (r.yn_direction === '收入' ? '+' : '-') + yn_money(amount),
        balance_after: after,
        balance_after_text: yn_money(after)
      };
    });

    console.log('【余额】用户 ' + req.yn_user.phone + ' 余额 ' + yn_money(balance) + '，明细 ' + details.length + ' 条');
    res.json({
      code: 0,
      message: '查询成功',
      data: { balance: balance, balance_text: yn_money(balance), details: details }
    });
  } catch (err) {
    console.error('【余额】查询失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

module.exports = { yn_getBalance };