/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：一次性数据升级脚本（幂等，可重复执行）。
 *   1) yn_users 增加 yn_balance：余额改为数据库真实字段，前台只读接口，不再写死 19.02
 *   2) yn_bill_records 增加 yn_icon：余额明细 / 支付消息的商家图标由数据库决定（后台可改）
 *   3) yn_gallery 增加 yn_author / yn_hot：首页推荐流由图文表驱动
 *   4) 补齐样例数据：用户余额、5 条支付消息图标、2 条首页推荐图文
 * 执行：node yn_data_upgrade.js（在 backend 目录下）
 */
require('dotenv').config();
const yn_pool = require('./config/yn_db');

async function yn_hasColumn(table, column) {
  const [rows] = await yn_pool.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0].c) > 0;
}

async function yn_addColumn(table, column, ddl) {
  if (await yn_hasColumn(table, column)) {
    console.log('已存在，跳过：' + table + '.' + column);
    return;
  }
  await yn_pool.query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  console.log('已新增字段：' + table + '.' + column);
}

async function yn_main() {
  try {
    // ---------- 1. 结构 ----------
    await yn_addColumn('yn_users', 'yn_balance',
      "yn_balance DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT '可用余额(元)' AFTER yn_nickname");
    await yn_addColumn('yn_bill_records', 'yn_icon',
      "yn_icon VARCHAR(120) NOT NULL DEFAULT 'images/yn_icon_shop.png' COMMENT '商家图标（本地路径）' AFTER yn_merchant");
    await yn_addColumn('yn_gallery', 'yn_author',
      "yn_author VARCHAR(50) NOT NULL DEFAULT '支付宝生活' COMMENT '作者（首页推荐显示）' AFTER yn_image");
    await yn_addColumn('yn_gallery', 'yn_hot',
      "yn_hot INT NOT NULL DEFAULT 0 COMMENT '热度（首页推荐显示）' AFTER yn_author");

    // ---------- 2. 演示账号：密码 / 昵称 / 余额与 yn_db.sql 种子保持一致 ----------
    // sha256('yn531salt' + 'yn123456')
    const yn_demo_hash = '617cea4da8ec96dc0e1747d533171c56bbb946c68d7be9f91261eafd16530761';
    await yn_pool.query(
      "INSERT INTO yn_users (yn_phone, yn_password_hash, yn_salt, yn_nickname, yn_balance) " +
      "VALUES ('13050455845', ?, 'yn531salt', '杨楠', 19.02) " +
      "ON DUPLICATE KEY UPDATE yn_password_hash = VALUES(yn_password_hash), yn_salt = VALUES(yn_salt), " +
      "yn_nickname = VALUES(yn_nickname), yn_balance = VALUES(yn_balance)",
      [yn_demo_hash]
    );
    console.log('已同步演示账号 13050455845：密码 yn123456 / 昵称杨楠 / 余额 19.02');

    // ---------- 3. 支付消息商家图标 ----------
    const yn_icons = [
      ['金玉廉零食驿站', 'images/yn_icon_shop.png'],
      ['天猫校园东软店', 'images/yn_icon_shop.png'],
      ['瑞幸咖啡', 'images/yn_icon_shop.png'],
      ['U净', 'images/yn_icon_ujing.png'],
      ['大连公交', 'images/yn_icon_travel.png']
    ];
    for (const [name, icon] of yn_icons) {
      await yn_pool.query('UPDATE yn_bill_records SET yn_icon = ? WHERE yn_merchant = ?', [icon, name]);
    }
    console.log('已补齐 ' + yn_icons.length + ' 个商家的图标');

    // ---------- 4. 首页推荐图文（原来写死在 index.html 的两条） ----------
    const yn_feeds = [
      ['39岁素颜被夸18岁，她说早睡是最好的医美', '首页推荐内容：素颜状态与作息习惯。', 'images/yn_img_recommend1.jpg', '生活点赞员', 463],
      ['不做一次玫红美甲，不知道手能这么白', '首页推荐内容：美甲配色与手部护理。', 'images/yn_img_recommend2.jpg', '美甲师小鹿', 408]
    ];
    for (const [title, desc, image, author, hot] of yn_feeds) {
      const [rows] = await yn_pool.query('SELECT yn_id FROM yn_gallery WHERE yn_title = ? LIMIT 1', [title]);
      if (rows.length) {
        await yn_pool.query(
          'UPDATE yn_gallery SET yn_desc = ?, yn_image = ?, yn_author = ?, yn_hot = ? WHERE yn_id = ?',
          [desc, image, author, hot, rows[0].yn_id]
        );
        console.log('已更新首页推荐图文：' + title);
      } else {
        await yn_pool.query(
          'INSERT INTO yn_gallery (yn_title, yn_desc, yn_image, yn_author, yn_hot) VALUES (?, ?, ?, ?, ?)',
          [title, desc, image, author, hot]
        );
        console.log('已新增首页推荐图文：' + title);
      }
    }

    console.log('数据升级完成');
    process.exit(0);
  } catch (err) {
    console.error('数据升级失败：', err.message);
    process.exit(1);
  }
}

yn_main();