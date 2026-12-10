/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：支付宝资讯控制器。
 *       GET /api/yn_news/categories      资讯分类列表（供列表页分类 tab）
 *       GET /api/yn_news                 资讯列表：分页 page/size + 分类 category + 关键词 keyword，
 *                                        返回 { list, total, page, size, pages }（表 2 要求返回 total 与 list）
 *       GET /api/yn_news/:id             资讯详情：含 yn_content 正文 + related 同分类相关推荐
 */
const yn_pool = require('../config/yn_db');

// 资讯分类列表（去重）
const yn_getNewsCategories = async (req, res) => {
  try {
    const [rows] = await yn_pool.query(
      'SELECT yn_category AS name, COUNT(*) AS count FROM yn_news GROUP BY yn_category ORDER BY yn_category'
    );
    console.log('查询资讯分类成功，共', rows.length, '个分类');
    res.json({ code: 0, message: '查询成功', data: rows });
  } catch (err) {
    console.error('查询资讯分类失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: [] });
  }
};

// 资讯列表：分页 + 分类筛选 + 关键词搜索
const yn_getNewsList = async (req, res) => {
  try {
    const keyword = String(req.query.keyword || '').trim();
    const category = String(req.query.category || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const size = Math.min(50, Math.max(1, Number(req.query.size) || 6));

    // 拼接筛选条件
    const where = [];
    const params = [];
    if (keyword) {
      where.push('(yn_title LIKE ? OR yn_summary LIKE ? OR yn_source LIKE ?)');
      params.push('%' + keyword + '%', '%' + keyword + '%', '%' + keyword + '%');
    }
    if (category) {
      where.push('yn_category = ?');
      params.push(category);
    }
    const whereSql = where.length ? ' WHERE ' + where.join(' AND ') : '';

    // 先查总数（返回 total 与 list）
    const [[{ total }]] = await yn_pool.query('SELECT COUNT(*) AS total FROM yn_news' + whereSql, params);
    const pages = Math.max(1, Math.ceil(total / size));
    const offset = (page - 1) * size;

    const [rows] = await yn_pool.query(
      'SELECT yn_id, yn_title, yn_summary, yn_source, yn_publish_date, yn_category FROM yn_news' +
      whereSql + ' ORDER BY yn_publish_date DESC, yn_id DESC LIMIT ? OFFSET ?',
      params.concat([size, offset])
    );
    console.log(`查询新闻列表成功：关键词"${keyword}" 分类"${category}" 第${page}/${pages}页，本页 ${rows.length} 条，共 ${total} 条`);
    res.json({
      code: 0,
      message: '查询成功',
      data: { list: rows, total: total, page: page, size: size, pages: pages }
    });
  } catch (err) {
    console.error('查询新闻列表失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: { list: [], total: 0, page: 1, size: 6, pages: 1 } });
  }
};

// 资讯详情（含正文 + 同分类相关推荐 3 条 —— 详情内容多于列表）
const yn_getNewsDetail = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.json({ code: 4001, message: '无效的资讯 ID', data: null });
    const [rows] = await yn_pool.query(
      'SELECT yn_id, yn_title, yn_summary, yn_content, yn_source, yn_publish_date, yn_category FROM yn_news WHERE yn_id = ? LIMIT 1',
      [id]
    );
    if (!rows.length) return res.json({ code: 4004, message: '资讯不存在', data: null });

    // 相关推荐：同分类优先，不足 3 条时用最新资讯补齐（排除自身）
    let [related] = await yn_pool.query(
      'SELECT yn_id, yn_title, yn_category FROM yn_news WHERE yn_category = ? AND yn_id <> ? ORDER BY yn_publish_date DESC LIMIT 3',
      [rows[0].yn_category, id]
    );
    if (related.length < 3) {
      const [fill] = await yn_pool.query(
        'SELECT yn_id, yn_title, yn_category FROM yn_news WHERE yn_id <> ? AND yn_id NOT IN (?) ORDER BY yn_publish_date DESC, yn_id DESC LIMIT ?',
        [id, related.length ? related.map(r => r.yn_id).concat([id]) : [id], 3 - related.length]
      );
      related = related.concat(fill);
    }

    console.log('查询新闻详情成功：id=' + id + '，相关推荐 ' + related.length + ' 条');
    res.json({ code: 0, message: '查询成功', data: Object.assign(rows[0], { related: related }) });
  } catch (err) {
    console.error('查询新闻详情失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
};

module.exports = { yn_getNewsList, yn_getNewsDetail, yn_getNewsCategories };
