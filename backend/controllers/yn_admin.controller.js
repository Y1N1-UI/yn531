/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-08 | 大模型：GLM-5.3-Flash
 * 说明：后台管理控制器（通用 CRUD + 搜索 + 分页 + 仪表盘统计）。
 *       统一管理 4 个实体：服务消息 yn_service_msg、生活图文 yn_gallery、
 *       账单记录 yn_bill_records、用户余额 yn_users（只改不改建）。
 *       路由（均需登录，见 yn_admin.routes.js）：
 *         GET    /api/yn_admin/:entity       分页 + 关键词搜索查询列表
 *         POST   /api/yn_admin/:entity       新增
 *         PUT    /api/yn_admin/:entity/:id   修改
 *         DELETE /api/yn_admin/:entity/:id   删除
 *         GET    /api/yn_admin/stats         仪表盘统计（图表由真实数据驱动）
 */
const yn_pool = require('../config/yn_db');

/* ========== 实体白名单配置（表名只从这里取，防止拼接注入） ========== */
const yn_entities = {
  service: {
    table: 'yn_service_msg',
    label: '服务消息',
    keyword_fields: ['yn_sender', 'yn_title', 'yn_tag1_val', 'yn_tag2_val'],
    order: 'yn_sort DESC, yn_id DESC',
    fields: {
      yn_sender: { label: '发送方', required: true, max: 50 },
      yn_icon: { label: '发送方图标', max: 120, default: 'images/yn_icon_notice.png' },
      yn_sub: { label: '名字后小标签', max: 20, default: '' },
      yn_time_text: { label: '时间文案', required: true, max: 30 },
      yn_title: { label: '标题', required: true, max: 200 },
      yn_logo: { label: '标题角标图', max: 120, default: '' },
      yn_tag1_key: { label: '标签1名称', max: 30, default: '' },
      yn_tag1_val: { label: '标签1内容', max: 120, default: '' },
      yn_tag2_key: { label: '标签2名称', max: 30, default: '' },
      yn_tag2_val: { label: '标签2内容', max: 120, default: '' },
      yn_action: { label: '底部动作', max: 20, default: '' },
      yn_sort: { label: '排序', type: 'number', min: 0, default: 0 }
    }
  },
  user: {
    table: 'yn_users',
    label: '用户余额',
    noCreate: true,
    keyword_fields: ['yn_phone', 'yn_nickname'],
    order: 'yn_sort DESC, yn_id ASC',
    fields: {
      yn_phone: { label: '手机号', max: 11 },
      yn_nickname: { label: '昵称', max: 50, default: '' },
      yn_balance: { label: '可用余额（元）', type: 'number', min: 0, default: 0 },
      yn_sort: { label: '序号（大的在前）', type: 'number', min: 0, default: 0 }
    }
  },
  gallery: {
    table: 'yn_gallery',
    label: '生活图文',
    keyword_fields: ['yn_title', 'yn_desc'],
    order: 'yn_sort DESC, yn_id DESC',
    fields: {
      yn_title: { label: '标题', required: true, max: 200 },
      yn_desc: { label: '描述', required: true, max: 500 },
      yn_image: { label: '图片地址', required: true, max: 500 },
      yn_author: { label: '作者', max: 50, default: '支付宝生活' },
      yn_hot: { label: '热度', type: 'number', min: 0, default: 0 },
      yn_sort: { label: '序号（大的在前）', type: 'number', min: 0, default: 0 }
    }
  },
  bill: {
    table: 'yn_bill_records',
    label: '账单记录',
    keyword_fields: ['yn_merchant', 'yn_category', 'yn_tags'],
    order: 'yn_sort DESC, yn_date DESC, yn_id DESC',
    fields: {
      yn_date: { label: '交易日期', required: true, type: 'date' },
      yn_sort: { label: '序号（大的在前）', type: 'number', min: 0, default: 0 },
      yn_merchant: { label: '商家', required: true, max: 80 },
      yn_icon: { label: '商家图标', max: 120, default: 'images/yn_icon_shop.png' },
      yn_amount: { label: '金额', required: true, type: 'number', min: 0 },
      yn_direction: { label: '收支方向', required: true, enum: ['收入', '支出'] },
      yn_category: { label: '分类', required: true, max: 20 },
      yn_tags: { label: '标签', max: 120, default: '' },
      yn_order_title: { label: '交易详情-服务名称（如 洗烘服务）', max: 80, default: '' },
      yn_order_addr: { label: '交易详情-服务地址', max: 200, default: '' },
      yn_order_qty: { label: '交易详情-数量（如 共1件）', max: 20, default: '' },
      yn_order_status: { label: '交易详情-订单状态（如 洗衣完成）', max: 30, default: '' }
    }
  }
};

function yn_getEntity(req, res) {
  const key = String(req.params.entity || '').toLowerCase();
  const entity = yn_entities[key];
  if (!entity) {
    res.json({ code: 4004, message: '未知的管理实体：' + key, data: null });
    return null;
  }
  return entity;
}

// 校验并整理写入字段，失败时返回 null 并已响应错误
function yn_buildPayload(entity, body, res, isCreate) {
  const payload = {};
  for (const [name, rule] of Object.entries(entity.fields)) {
    let v = body && body[name] !== undefined && body[name] !== null ? String(body[name]).trim() : '';
    if (!v && rule.default !== undefined) v = rule.default;
    if (rule.required && (isCreate ? !v : false) ) {
      res.json({ code: 4001, message: rule.label + '不能为空', data: null });
      return null;
    }
    if (v) {
      if (rule.max && v.length > rule.max) {
        res.json({ code: 4001, message: rule.label + '不能超过 ' + rule.max + ' 个字符', data: null });
        return null;
      }
      if (rule.enum && !rule.enum.includes(v)) {
        res.json({ code: 4001, message: rule.label + '只能是：' + rule.enum.join(' / '), data: null });
        return null;
      }
      if (rule.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        res.json({ code: 4001, message: rule.label + '格式应为 2026-12-08', data: null });
        return null;
      }
      if (rule.type === 'number') {
        const n = Number(v);
        if (isNaN(n) || (rule.min !== undefined && n < rule.min)) {
          res.json({ code: 4001, message: rule.label + '必须是有效的数字', data: null });
          return null;
        }
        v = n;
      }
    }
    payload[name] = v;
  }
  return payload;
}

/* ========== 分页 + 搜索查询 ========== */
async function yn_adminList(req, res) {
  const entity = yn_getEntity(req, res);
  if (!entity) return;
  try {
    const page = Math.max(Number(req.query.page || 1), 1);
    const size = Math.min(Math.max(Number(req.query.size || 8), 1), 50);
    const keyword = String(req.query.keyword || '').trim();
    const direction = String(req.query.direction || '').trim(); // 账单可按 收入/支出 过滤
    const idFilter = Number(req.query.id || 0);                 // 精确按 id 取一条（编辑弹窗回填用）

    const where = [];
    const params = [];
    if (idFilter) {
      where.push('yn_id = ?');
      params.push(idFilter);
    }
    if (keyword) {
      const likes = entity.keyword_fields.map(f => f + ' LIKE ?');
      entity.keyword_fields.forEach(() => params.push('%' + keyword + '%'));
      where.push('(' + likes.join(' OR ') + ')');
    }
    if (entity.table === 'yn_bill_records' && ['收入', '支出'].includes(direction)) {
      where.push('yn_direction = ?');
      params.push(direction);
    }
    const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';

    const [[{ total }]] = await yn_pool.query(
      'SELECT COUNT(*) AS total FROM ' + entity.table + whereSql, params
    );
    const [rows] = await yn_pool.query(
      'SELECT * FROM ' + entity.table + whereSql + ' ORDER BY ' + entity.order + ' LIMIT ? OFFSET ?',
      params.concat([size, (page - 1) * size])
    );

    console.log('【后台管理】查询 ' + entity.label + ' 列表：第 ' + page + ' 页，关键词 "' + keyword + '"，命中 ' + total + ' 条');
    res.json({
      code: 0,
      message: '查询成功',
      data: { list: rows, total: total, page: page, size: size, pages: Math.ceil(total / size) }
    });
  } catch (err) {
    console.error('【后台管理】查询异常：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

/* ========== 新增 ========== */
async function yn_adminCreate(req, res) {
  const entity = yn_getEntity(req, res);
  if (!entity) return;
  if (entity.noCreate) {
    res.json({ code: 4001, message: entity.label + '只能修改，不能新增', data: null });
    return;
  }
  try {
    const payload = yn_buildPayload(entity, req.body, res, true);
    if (!payload) return;
    const names = Object.keys(payload);
    const [ins] = await yn_pool.query(
      'INSERT INTO ' + entity.table + ' (' + names.join(', ') + ') VALUES (' + names.map(() => '?').join(', ') + ')',
      names.map(n => payload[n])
    );
    console.log('【后台管理】新增 ' + entity.label + '：id=' + ins.insertId);
    /* 后台新增的账单默认补当前支付时间，保证前台「支付消息」和余额明细能立即看到 */
    if (entity.table === 'yn_bill_records') {
      await yn_pool.query('UPDATE yn_bill_records SET yn_pay_time = IFNULL(yn_pay_time, NOW()) WHERE yn_id = ?', [ins.insertId]);
    }
    res.json({ code: 0, message: '新增成功', data: { yn_id: ins.insertId } });
  } catch (err) {
    console.error('【后台管理】新增异常：', err.message);
    res.json({ code: 1, message: '新增失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

/* ========== 修改 ========== */
async function yn_adminUpdate(req, res) {
  const entity = yn_getEntity(req, res);
  if (!entity) return;
  try {
    const id = Number(req.params.id);
    if (!id) return res.json({ code: 4001, message: '无效的记录 ID', data: null });
    const payload = yn_buildPayload(entity, req.body, res, false);
    if (!payload) return;
    const names = Object.keys(payload).filter(n => payload[n] !== '' && payload[n] !== undefined);
    if (!names.length) return res.json({ code: 4001, message: '没有需要修改的字段', data: null });
    const [upd] = await yn_pool.query(
      'UPDATE ' + entity.table + ' SET ' + names.map(n => n + ' = ?').join(', ') + ' WHERE yn_id = ?',
      names.map(n => payload[n]).concat([id])
    );
    console.log('【后台管理】修改 ' + entity.label + '：id=' + id + '，影响 ' + upd.affectedRows + ' 行');
    res.json({ code: upd.affectedRows ? 0 : 4004, message: upd.affectedRows ? '修改成功' : '记录不存在', data: null });
  } catch (err) {
    console.error('【后台管理】修改异常：', err.message);
    res.json({ code: 1, message: '修改失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

/* ========== 删除 ========== */
async function yn_adminDelete(req, res) {
  const entity = yn_getEntity(req, res);
  if (!entity) return;
  try {
    const id = Number(req.params.id);
    if (!id) return res.json({ code: 4001, message: '无效的记录 ID', data: null });
    const [del] = await yn_pool.query('DELETE FROM ' + entity.table + ' WHERE yn_id = ?', [id]);
    console.log('【后台管理】删除 ' + entity.label + '：id=' + id + '，影响 ' + del.affectedRows + ' 行');
    res.json({ code: del.affectedRows ? 0 : 4004, message: del.affectedRows ? '删除成功' : '记录不存在', data: null });
  } catch (err) {
    console.error('【后台管理】删除异常：', err.message);
    res.json({ code: 1, message: '删除失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

/* ========== 仪表盘统计（图表全部由真实数据驱动） ========== */
async function yn_adminStats(req, res) {
  try {
    // 1) 各实体总条数
    const [serviceCount] = await yn_pool.query('SELECT COUNT(*) AS c FROM yn_service_msg');
    const [galleryCount] = await yn_pool.query('SELECT COUNT(*) AS c FROM yn_gallery');
    const [billCount] = await yn_pool.query('SELECT COUNT(*) AS c FROM yn_bill_records');

    // 2) 收入 / 支出汇总
    const [sumRows] = await yn_pool.query(
      "SELECT SUM(CASE WHEN yn_direction = '收入' THEN yn_amount ELSE 0 END) AS income, " +
      "SUM(CASE WHEN yn_direction = '支出' THEN yn_amount ELSE 0 END) AS expense FROM yn_bill_records"
    );

    // 3) 支出分类排行（柱状图）
    const [categoryRows] = await yn_pool.query(
      "SELECT yn_category AS name, SUM(yn_amount) AS value FROM yn_bill_records " +
      "WHERE yn_direction = '支出' GROUP BY yn_category ORDER BY value DESC LIMIT 6"
    );

    // 4) 近 7 日收支趋势（折线图）
    const [trendRows] = await yn_pool.query(
      "SELECT DATE_FORMAT(yn_date, '%m-%d') AS day, " +
      "SUM(CASE WHEN yn_direction = '收入' THEN yn_amount ELSE 0 END) AS income, " +
      "SUM(CASE WHEN yn_direction = '支出' THEN yn_amount ELSE 0 END) AS expense " +
      "FROM yn_bill_records WHERE yn_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) " +
      "GROUP BY yn_date ORDER BY yn_date"
    );

    // 5) 服务消息发送方分布（环形图）
    const [serviceSenderRows] = await yn_pool.query(
      'SELECT yn_sender AS name, COUNT(*) AS value FROM yn_service_msg GROUP BY yn_sender ORDER BY value DESC LIMIT 6'
    );

    res.json({
      code: 0,
      message: '统计成功',
      data: {
        counts: { service: serviceCount[0].c, gallery: galleryCount[0].c, bill: billCount[0].c },
        income: Number(sumRows[0].income) || 0,
        expense: Number(sumRows[0].expense) || 0,
        expense_by_category: categoryRows.map(r => ({ name: r.name, value: Number(r.value) })),
        trend_7d: trendRows.map(r => ({ day: r.day, income: Number(r.income), expense: Number(r.expense) })),
        service_by_sender: serviceSenderRows.map(r => ({ name: r.name, value: Number(r.value) }))
      }
    });
  } catch (err) {
    console.error('【后台管理】统计异常：', err.message);
    res.json({ code: 1, message: '统计失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
}

module.exports = { yn_adminList, yn_adminCreate, yn_adminUpdate, yn_adminDelete, yn_adminStats };
