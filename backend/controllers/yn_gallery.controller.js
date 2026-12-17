/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-08 | 大模型：GLM-5.3-Flash
 * 说明：生活服务图文控制器。
 *       GET /api/yn_gallery      图文列表（支持 keyword 关键词搜索：标题/描述）
 *       GET /api/yn_gallery/:id  图文详情
 */
const yn_pool = require('../config/yn_db');

const yn_getGalleryList = async (req, res) => {
  try {
    const keyword = String(req.query.keyword || '').trim();
    // 首页推荐流：limit 控制条数，order=desc 取最新（新增的图文会直接出现在首页）
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 50));
    const order = String(req.query.order || 'asc').toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    let sql = 'SELECT yn_id, yn_title, yn_desc, yn_image, yn_author, yn_hot, yn_created_at FROM yn_gallery';
    const params = [];
    if (keyword) {
      sql += ' WHERE yn_title LIKE ? OR yn_desc LIKE ?';
      params.push('%' + keyword + '%', '%' + keyword + '%');
    }
    sql += ' ORDER BY yn_sort ' + order + ', yn_id ' + order + ' LIMIT ?';
    params.push(limit);
    const [rows] = await yn_pool.query(sql, params);
    console.log('查询图文列表成功，关键词 "' + keyword + '"，共', rows.length, '条');
    res.json({ code: 0, message: '查询成功', data: rows });
  } catch (err) {
    console.error('查询图文列表失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: [] });
  }
};

// 图文详情
const yn_getGalleryDetail = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id) return res.json({ code: 4001, message: '无效的图文 ID', data: null });
    const [rows] = await yn_pool.query(
      'SELECT yn_id, yn_title, yn_desc, yn_image, yn_author, yn_hot, yn_created_at FROM yn_gallery WHERE yn_id = ? LIMIT 1',
      [id]
    );
    if (!rows.length) return res.json({ code: 4004, message: '图文不存在', data: null });
    console.log('查询图文详情成功：id=' + id);
    res.json({ code: 0, message: '查询成功', data: rows[0] });
  } catch (err) {
    console.error('查询图文详情失败：', err.message);
    res.json({ code: 1, message: '查询失败：' + (err.message || '数据库连接失败，请检查 MySQL 服务'), data: null });
  }
};

module.exports = { yn_getGalleryList, yn_getGalleryDetail };
