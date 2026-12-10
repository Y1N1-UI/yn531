/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash
 * 说明：服务消息表升级脚本（幂等，可重复执行）。
 *   1) 建表 yn_service_msg：消息页「服务消息」Tab 与首页「最近消息」的卡片全部入库
 *   2) 写入 8 条样例（前 4 条与手机支付宝「最近消息」截图一致）
 * 执行：node yn_service_upgrade.js（在 backend 目录下）
 */
require('dotenv').config();
const yn_pool = require('./config/yn_db');

const YN_DDL = `
CREATE TABLE IF NOT EXISTS yn_service_msg (
  yn_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '服务消息ID',
  yn_sender VARCHAR(50) NOT NULL COMMENT '发送方（支付宝卡包/活动通知/我的快递）',
  yn_icon VARCHAR(120) NOT NULL DEFAULT 'images/yn_icon_notice.png' COMMENT '发送方图标',
  yn_sub VARCHAR(20) NOT NULL DEFAULT '' COMMENT '名字后小标签（如 推广）',
  yn_time_text VARCHAR(30) NOT NULL DEFAULT '' COMMENT '时间文案（16:47 / 昨天 17:42）',
  yn_title VARCHAR(200) NOT NULL COMMENT '消息标题',
  yn_logo VARCHAR(120) NOT NULL DEFAULT '' COMMENT '标题右侧角标图（如 闪购）',
  yn_tag1_key VARCHAR(30) NOT NULL DEFAULT '' COMMENT '标签行1名称',
  yn_tag1_val VARCHAR(120) NOT NULL DEFAULT '' COMMENT '标签行1内容',
  yn_tag2_key VARCHAR(30) NOT NULL DEFAULT '' COMMENT '标签行2名称',
  yn_tag2_val VARCHAR(120) NOT NULL DEFAULT '' COMMENT '标签行2内容',
  yn_action VARCHAR(20) NOT NULL DEFAULT '' COMMENT '底部动作（查看详情/点击查看，空则不显示）',
  yn_sort INT NOT NULL DEFAULT 0 COMMENT '排序（大的在前）',
  yn_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='服务消息表'`;

const YN_SEEDS = [
  ['支付宝卡包', 'images/yn_icon_cardbag2.png', '', '16:47', '爆红包等3张优惠券未使用', 'images/yn_icon_flashsale.png', '优惠信息', '爆红包等', '到期时间', '2026-12-10 23:59:59', '查看详情', 100],
  ['活动通知', 'images/yn_icon_deadline.png', '推广', '昨天 17:42', '截止12月6日，你的手机号绑定了多少软件?', '', '活动通知', '立即去查询>>', '', '', '', 90],
  ['支付宝卡包', 'images/yn_icon_cardbag2.png', '', '昨天 17:08', '你有淘宝闪购红包今日到期', '', '淘宝闪购', '晚餐可叠加红包下单，去看看', '', '', '点击查看', 80],
  ['支付宝我的快递', 'images/yn_icon_express.png', '', '星期五 14:28', '快递已取件', '', '快递公司', '中通快递', '快递单号', '79212692496746', '查看详情', 70],
  ['支付宝卡包', 'images/yn_icon_cardbag2.png', '', '11月28日 09:12', '你有3元支付红包即将过期', '', '红包信息', '通用红包 3 元', '到期时间', '2026-11-30 23:59:59', '查看详情', 60],
  ['支付宝我的快递', 'images/yn_icon_express.png', '', '11月20日 16:05', '快递运输中', '', '快递公司', '顺丰速运', '快递单号', 'SF1234567890123', '查看详情', 50],
  ['支付宝安全中心', 'images/yn_icon_protect_center.jpg', '', '11月18日 10:20', '你的账户已开启安全保护', '', '安全提醒', '异地登录拦截已开启', '安全建议', '定期修改支付密码', '查看详情', 40],
  ['余额宝', 'images/yn_icon_yuebao2.png', '', '11月15日 09:30', '余额宝昨日收益已到账', '', '收益信息', '昨日收益 0.42 元', '累计收益', '86.31 元', '查看详情', 30]
];

async function yn_main() {
  try {
    await yn_pool.query(YN_DDL);
    console.log('服务消息表 yn_service_msg 已就绪');

    // 按「发送方 + 标题」逐条判断，已有数据不重复插入，旧库也能补齐新增样例
    let yn_added = 0;
    for (const row of YN_SEEDS) {
      const [yn_exists] = await yn_pool.query(
        'SELECT yn_id FROM yn_service_msg WHERE yn_sender = ? AND yn_title = ? LIMIT 1',
        [row[0], row[4]]
      );
      if (yn_exists.length) continue;
      await yn_pool.query(
        'INSERT INTO yn_service_msg ' +
        '(yn_sender, yn_icon, yn_sub, yn_time_text, yn_title, yn_logo, ' +
        'yn_tag1_key, yn_tag1_val, yn_tag2_key, yn_tag2_val, yn_action, yn_sort) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        row
      );
      yn_added++;
    }
    console.log('服务消息样例补齐完成，本次新增 ' + yn_added + ' 条，种子共 ' + YN_SEEDS.length + ' 条');
    process.exit(0);
  } catch (err) {
    console.error('服务消息表升级失败：', err.message);
    process.exit(1);
  }
}

yn_main();