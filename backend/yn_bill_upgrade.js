/*
 * 姓名：杨楠 | 学号：24001010531 | 时间：2026-12-10 | 大模型：DeepSeek-V4.1-Flash
 * 一次性脚本：为 yn_bill_records 增加支付消息/账单详情所需字段，并写入 5 条真实支付消息样例
 * 用法：node yn_bill_upgrade.js（在 backend 目录，使用 .env 中的数据库配置）
 */
const path = require("path");
require(path.join(__dirname, "node_modules", "dotenv")).config({ path: path.join(__dirname, ".env") });
const mysql = require(path.join(__dirname, "node_modules", "mysql2", "promise"));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "yn_db",
  charset: "utf8mb4"
});

const COLUMNS = [
  ["yn_pay_time", "DATETIME NULL COMMENT '支付时间（支付消息/账单详情）' AFTER yn_date"],
  ["yn_pay_method", "VARCHAR(32) NOT NULL DEFAULT '' COMMENT '付款方式' AFTER yn_pay_time"],
  ["yn_goods", "VARCHAR(80) NOT NULL DEFAULT '' COMMENT '商品说明' AFTER yn_pay_method"],
  ["yn_acquirer", "VARCHAR(64) NOT NULL DEFAULT '' COMMENT '收单机构' AFTER yn_goods"],
  ["yn_clearing", "VARCHAR(64) NOT NULL DEFAULT '' COMMENT '清算机构' AFTER yn_acquirer"],
  ["yn_payee_full", "VARCHAR(128) NOT NULL DEFAULT '' COMMENT '收款方全称' AFTER yn_clearing"],
  ["yn_counterparty", "VARCHAR(64) NOT NULL DEFAULT '' COMMENT '交易对象' AFTER yn_payee_full"],
  ["yn_status", "VARCHAR(16) NOT NULL DEFAULT '交易成功' COMMENT '交易状态' AFTER yn_counterparty"],
  ["yn_reward", "VARCHAR(64) NOT NULL DEFAULT '' COMMENT '支付奖励文案' AFTER yn_status"]
];

const ROWS = [
  ["支付消息：金玉廉零食驿站付款成功 7.38 元", "2026-11-22", "2026-11-22 11:56:54", "金玉廉零食驿站", 7.38, "支出", "餐饮美食",
    "零食、线下", "账户余额", "零食驿站", "乐刷支付科技有限公司", "中国银联股份有限公司",
    "大连市高新园区新新园金玉廉零食超市(个体工商户)", "", "交易成功", "你有最高10元红包待领取"],
  ["支付消息：U净自助洗衣付款成功 4.00 元", "2026-11-21", "2026-11-21 17:00:00", "U净", 4.00, "支出", "生活服务",
    "洗衣、扫码", "账户余额(个人余额)", "U净自助洗衣", "乐刷支付科技有限公司", "中国银联股份有限公司",
    "大连优净科技有限公司", "UjingDevice", "交易成功", "2.5元玩赚签到金，攒满可提现"],
  ["支付消息：天猫校园东软店付款成功 10.70 元", "2026-11-21", "2026-11-21 14:44:55", "天猫校园东软店", 10.70, "支出", "运动户外",
    "校园、线下", "账户余额", "天猫校园东软店", "乐刷支付科技有限公司", "中国银联股份有限公司",
    "高新区鼎晟唯佳商贸行（个体工商户）", "", "交易成功", "领3元签到现金"],
  ["支付消息：大连公交乘车 1.80 元", "2026-11-20", "2026-11-20 08:12:30", "大连公交", 1.80, "支出", "交通出行",
    "公交、出行", "账户余额", "公交乘车", "大连公交客运集团有限公司", "中国银联股份有限公司",
    "大连公交客运集团有限公司", "", "交易成功", "本月乘车 8 次，绿色出行 1.2kg"],
  ["支付消息：瑞幸咖啡付款成功 15.90 元", "2026-11-19", "2026-11-19 09:05:10", "瑞幸咖啡", 15.90, "支出", "餐饮美食",
    "咖啡、线下", "花呗", "瑞幸咖啡(高新万达店)", "瑞幸咖啡(中国)有限公司", "网联清算有限公司",
    "瑞幸咖啡(中国)有限公司大连高新万达店", "", "交易成功", "本周已省 6.5 元"]
];

(async () => {
  const [cols] = await pool.query("SHOW COLUMNS FROM yn_bill_records");
  const has = new Set(cols.map(c => c.Field));
  for (const [name, def] of COLUMNS) {
    if (has.has(name)) {
      console.log("已存在字段，跳过：", name);
      continue;
    }
    await pool.query(`ALTER TABLE yn_bill_records ADD COLUMN ${name} ${def}`);
    console.log("已新增字段：", name);
  }

  const [exist] = await pool.query(
    "SELECT COUNT(*) AS c FROM yn_bill_records WHERE yn_pay_time IS NOT NULL"
  );
  if (exist[0].c > 0) {
    console.log("支付消息样例已存在 " + exist[0].c + " 条，跳过插入");
  } else {
    for (const r of ROWS) {
      await pool.query(
        `INSERT INTO yn_bill_records
         (yn_raw_text, yn_date, yn_pay_time, yn_merchant, yn_amount, yn_direction, yn_category, yn_tags,
          yn_pay_method, yn_goods, yn_acquirer, yn_clearing, yn_payee_full, yn_counterparty, yn_status, yn_reward,
          yn_confidence, yn_need_review, yn_provider)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1.00, 0, 'siliconflow')`,
        r
      );
    }
    console.log("已写入支付消息样例 " + ROWS.length + " 条");
  }

  const [list] = await pool.query(
    "SELECT yn_id, yn_pay_time, yn_merchant, yn_amount FROM yn_bill_records WHERE yn_pay_time IS NOT NULL ORDER BY yn_pay_time DESC"
  );
  list.forEach(r => console.log(r.yn_id, r.yn_pay_time.toISOString().slice(0, 16).replace("T", " "), r.yn_merchant, r.yn_amount));
  await pool.end();
})().catch(e => {
  console.error("升级失败：", e.message);
  process.exit(1);
});