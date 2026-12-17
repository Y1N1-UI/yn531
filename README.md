# 支付宝 App 移动端 + AI 管家（高级网页设计I 三级项目）

> 姓名：杨楠　学号：24001010531　班级：计算机 24005
> 选题：支付宝 App（移动端，按原型一比一还原）　访问地址：**http://localhost:8531**（学号后三位 531）
> 说明：课程作业演示项目，与支付宝官方无关，不接入任何真实支付业务。

## 一、项目概况

移动端"支付宝 App"页面还原 + 完整前后端：原生 HTML/CSS/JavaScript 实现 14 个前台页面（含首页、消息页、支付消息列表、账单详情、登录、注册、个人中心），
Node.js + Express 提供 RESTful 接口与静态托管，MySQL 8.0 存储 13 张业务表数据，并接入大模型实现 AI 管家（多轮对话、SSE 流式输出、RAG 帮助中心、账单结构化解析、票据识别、语音意图识别）。
后台管理系统独立为 `admin.html`，管理服务消息、生活图文、账单记录、用户余额四个实体，具备增删改查、搜索、分页、鉴权拦截与 Canvas 仪表盘。

- 前端：原生 HTML5 + CSS3（Flex/Grid）+ ES6 JavaScript，无 Vue/React/jQuery/Bootstrap，无任何 CDN 在线资源
- 后端：Node.js 18+ / Express 5 / mysql2 / multer，统一响应 `{ code, message, data }`
- 数据库：MySQL 8.0，库名 `yn_db`，13 张表
- 大模型：硅基流动 `deepseek-ai/DeepSeek-V4-Flash`（主）+ 七牛 `qwen/qwen3.8-flash-next`（备用，页面可切换）

## 二、技术架构

```
浏览器（frontend 静态页）
   ↓ fetch / SSE
Express（backend/app.js，/api 统一前缀，内网端口 8540）
   ↓ mysql2 连接池                     ↓ HTTPS
MySQL 8.0（yn_db，13 张表）        大模型服务（硅基流动 / 七牛）
```

- 前后端分离：页面只负责结构与样式，数据全部通过 `/api` 接口以 JSON 获取后渲染
- 登录态：登录成功后服务端签发 token，前端存 `localStorage`，请求头携带 `Authorization: Bearer <token>`；接口鉴权失败返回 `code: 401`，前端统一拦截并回到登录页
- 密码安全：`sha256(随机盐 + 明文)` 存储，明文不落库；注册含图形验证码（服务端 SVG 签发与校验，无第三方库）
- API Key 只保存在 `backend/.env`，前端不接触任何密钥

## 三、目录结构

```
24001010531-yangnan/
├── frontend/                      # 前端（由后端静态托管）
│   ├── index.html                 # 首页（一级）：轮播、tab 选项卡、推荐列表、悬浮页脚入口
│   ├── bill-detail.html           # 账单详情（三级）：支付消息「查看详情」进入，?id= 传参，数据取自 yn_bill_records
│   ├── login.html / register.html # 登录页 / 注册页（真实接口 + 密码校验 + 图形验证码）
│   ├── mine.html                  # 个人中心（我的）：登录态读取 /api/yn_auth/me
│   ├── msg-service.html           # 消息页（二级）：服务消息 Tab（yn_service_msg）+ 支付消息 Tab（yn_bill_records）+ 关键词搜索
│   ├── message.html / chat.html   # 消息页 / 聊天页
│   ├── licai.html / video.html    # 理财页 / 视频页
│   ├── balance.html               # 余额页（含收支趋势入口）
│   ├── trend-detail.html          # 收支趋势详情：Canvas 动画折线图（真实账单接口驱动）
│   ├── settings.html              # 设置页（退出登录清除 token）
│   ├── ai.html                    # AI 管家：对话 + 账单 / 知识库 / 票据 / 语音四个工具面板
│   ├── admin.html                 # 后台管理：登录 + 仪表盘 + 四实体管理（单独计页）
│   ├── css/                       # yn_common.css 公共样式 + 各页面独立样式（含 pay-message.css / bill-detail.css）
│   ├── js/ai.js                   # AI 管家脚本（SSE 流式对话、工具面板）；其余页面脚本内联
│   ├── images/                    # 全部图片素材（统一 yn_icon_ / yn_img_ 英文命名，本地）
│   └── fonts/                     # iconfont 字体图标（iconfont.css / .ttf / .woff / .woff2）
├── backend/
│   ├── app.js                     # Express 入口（内网端口 8540，供前端站点代理 /api）
│   ├── .env.example               # 环境变量模板（复制为 .env 后填写）
│   ├── yn_db.sql                  # 建库建表 + 测试数据（可据此完整重建数据库）
│   ├── config/                    # yn_db.js 连接池
│   ├── middleware/                # yn_auth.js（后台鉴权）、yn_user_auth.js（前台鉴权）
│   ├── controllers/               # 各业务控制器
│   ├── routes/                    # 各业务路由（统一 /api 前缀）
│   └── services/                  # yn_llm.js（模型调用）、yn_chat_service.js、yn_bill_service.js、yn_kb_*
├── docs/                          # 开发与报告辅助文档
├── 24001010531-杨楠-prompt.md      # 提示词记录（按时间追加）
├── 24001010531-杨楠-interface.md   # 接口文档（含请求参数与响应示例）
├── 24001010531-杨楠-database.md    # 数据库文档（建表 SQL 与测试数据，可重建）
├── AGENTS.md                      # 项目规则（命名 / 目录 / 代码风格）
├── README.md                      # 本文件
├── yn_server.js                   # 前端站点服务器（统一入口 8531：托管 frontend/ + 代理 /api 到 8540，零依赖）
├── yn_start_backend.bat / .sh     # 一键启动后端脚本
└── yn_start_server.bat / .sh      # 一键启动前端站点脚本（8531）
```

## 四、本地运行步骤

1. 环境要求：Node.js ≥ 18、MySQL 8.0（本机 3306）、浏览器 Chrome / Edge。
2. 建库导数据（二选一）：
   - 命令行：`mysql -uroot -p < backend/yn_db.sql`
   - 或用 Navicat / Workbench 打开 `backend/yn_db.sql` 执行
3. 配置环境变量：
   ```
   cd backend
   copy .env.example .env      # Windows（macOS/Linux 用 cp）
   ```
   修改 `.env` 中的 `DB_USER`、`DB_PASSWORD`、`DB_NAME`（默认 `yn_db`），以及 `LLM_API_KEY`（硅基流动）、`QINIU_API_KEY`（七牛，可留空，仅服务商切换演示用）。
4. 启动前端站点（**必开，这就是 8531 的入口**）：
   ```
   node yn_server.js      # 根目录下执行，或直接双击 yn_start_server.bat
   ```
   控制台出现「前端站点已启动：http://localhost:8531」即成功。
5. 启动后端接口（需要真实数据时再开它）：
   ```
   cd backend
   npm install
   node app.js          # 或双击根目录 yn_start_backend.bat，内部端口 8540
   ```
6. 浏览器打开 **http://localhost:8531**。两种状态都用这一个地址：
   - 后端已启动 → `/api` 请求被前端站点代理到 8540，页面数据全部来自接口与数据库；
   - 后端未启动 → 页面照常打开，余额 / 最近消息 / 服务消息 / 推荐显示「未登录」「加载失败」或离线提示占位（等同手机没网，写死内容照常浏览，不白屏）。
   
   注意：不要用 `file://` 直接双击 HTML（跨域无法调用接口、AI 页 SSE 不可用）。
7. 后台管理：访问 **http://localhost:8531/admin.html**，未登录会自动弹出登录层（可在登录层切换到"注册"新建管理员）。

**端口分工说明**：`8531` 是浏览器唯一入口（前端站点，含静态页面与 `/api` 代理，零依赖，不需要 `node_modules`）；`8540` 是后端 Express 的业务端口，只被 8531 在服务器内部转发，浏览器不需要也不应该直接访问。这样"关掉后端"只是让接口不可用，页面本身还在，不会出现 ERR_CONNECTION_REFUSED。

## 五、接口一览（完整文档见 24001010531-杨楠-interface.md）

| 分类 | 接口 | 说明 |
| --- | --- | --- |
| 服务消息 | `GET /api/yn_service_msg?limit=&keyword=` | 服务消息列表（需前台登录），发送方 / 标题 / 标签内容均可关键词过滤 |
| 图文 | `GET /api/yn_gallery` / `GET /api/yn_gallery/:id` | 生活图文列表（支持 keyword）/ 详情 |
| 账单 | `GET /api/yn_bill/list?type=pay` / `GET /api/yn_bill/:id` | 支付消息列表（按支付时间倒序）/ 账单详情（支付消息「查看详情」），**均需前台登录** |
| 用户 | `POST /api/yn_auth/register`、`POST /api/yn_auth/login`、`GET /api/yn_auth/me`、`GET /api/yn_auth/captcha` | 注册 / 登录 / 登录态 / 图形验证码 |
| 余额 | `GET /api/yn_balance` | 可用余额 + 最近 3 笔变动明细（**需前台登录**，余额页与理财页总资产共用） |
| 后台 | `POST /api/yn_admin/login`、`/register`、`/logout`、`GET /me`、`GET /stats` | 管理员登录注册、仪表盘统计（真实数据） |
| 后台 | `GET/POST /api/yn_admin/:entity`、`PUT/DELETE /api/yn_admin/:entity/:id` | 四实体（service / gallery / bill / user）增删改查 + 搜索 + 分页，均需 token |
| AI | `POST /api/yn_chat`、`POST /api/yn_chat/stream`（SSE）、会话增删改查 | AI 管家对话与多轮会话 |
| AI | `POST /api/yn_bill/parse`、`/api/yn_kb/ask`、`/api/yn_image/recognize`、`/api/yn_speech/recognize` | 账单结构化、RAG 问答、票据识别、语音意图 |

## 六、页面与考核点对应

| 要求 | 实现 |
| --- | --- |
| 前台 ≥ 8 页，含首页 / 列表 / 详情 / 登录 / 注册 / 个人中心 | 14 个前台页面（见目录结构） |
| JSON 驱动 + URL 传参 | 列表→详情全链路 `?id=` 传参：`message.html` → `msg-service.html?tab=pay` 支付消息列表 → `bill-detail.html?id=` 账单详情，详情页用 `URLSearchParams` 取 id 再调 `GET /api/yn_bill/:id` |
| JS 效果 ≥ 6 个 | 轮播、tab 选项卡、分类筛选、分页、关键词搜索、实时时钟、悬浮入口面板、表单校验、localStorage 登录态、Canvas 绘制、SSE 流式渲染 |
| 动画 ≥ 3 处（≥ 2 种） | CSS `transition`（卡片/按钮）、`@keyframes`（7 组）、`canvas` + `requestAnimationFrame`（收支趋势、后台三图表） |
| 接口 ≥ 5 个（含列表、详情、搜索） | 30+ 个，见上表 |
| 登录态与私密数据 | 余额、服务消息、支付消息三类私密数据只走需登录接口（`/api/yn_balance`、`/api/yn_service_msg`、`/api/yn_bill/*`），未登录时首页最近消息 / 理财总资产 / 消息页 / 我的页余额 / 余额页 / 账单详情一律显示「未登录」状态与登录入口，接口层返回 `code: 401`；登录后这些数字全部来自接口，后台改数据前台刷新即变 |
| 登录注册高阶功能 ≥ 1 项 | 密码加盐加密存储 + 图形验证码（两项均已实现） |
| 后台 ≥ 3 实体 CRUD + 搜索 + 分页 | `admin.html`：服务消息 / 生活图文 / 账单记录 / 用户余额（共 4 个实体） |
| 鉴权拦截 | 管理接口全部经 `yn_auth`，未登录返回 `code: 401`，前端自动回登录层 |
| 仪表盘图表数据来自接口 | `GET /api/yn_admin/stats`，原生 Canvas 绘制（近 7 日收支趋势、支出分类、服务消息发送方分布） |
| LLM 调用 | AI 管家：多轮对话 + SSE 流式 + RAG 帮助中心 + 账单 JSON 结构化 + 票据识别 + 语音意图，Key 仅在服务端 |
| 资源本地化 | 图片、iconfont 字体、favicon 全部本地，无 CDN、无外链图片 |

## 七、常见问题

| 现象 | 处理 |
| --- | --- |
| 打开页面空白或接口报错 | 确认前端站点 `node yn_server.js` 在跑（8531），接口报错再确认后端 `node app.js`（8540）已启动；不要用 `file://` 打开 |
| 接口返回"数据库连接失败" | 确认已导入 `backend/yn_db.sql`，`.env` 中 `DB_NAME=yn_db` 与密码正确，MySQL80 服务已启动 |
| AI 页无回复 | 检查 `.env` 的 `LLM_API_KEY` 是否有效、本机网络是否可访问 `api.siliconflow.cn` |
| 后台图表为空 | 账单测试数据按"相对当前日期"生成，若长时间未重新导入，近 7 日无数据会显示空图 |
| 后台进不去 | 清除浏览器 `localStorage` 中的 `yn_admin_token` 后重新登录 |
| 关闭后端后还能打开吗 | 可以，地址不变，还是 `http://localhost:8531`。页面由前端站点 `yn_server.js` 提供，与后端无关；关掉 `node app.js` 只是 `/api` 返回 503，页面上余额 / 最近消息 / 服务消息 / 推荐变成「未登录」「加载失败」占位，宫格、轮播、图标、按钮等写死内容照常显示，不会白屏也不会 ERR_CONNECTION_REFUSED |

## 八、提交说明

源码包已排除 `node_modules/`、`.git/`、`backend/.env`（含密钥）、运行日志与临时目录，仅保留可运行源码与文档；
依赖与密钥请按"四、本地运行步骤"用 `npm install` 与 `.env.example` 重新生成。

## 九、发布链接

- 在线访问（GitHub Pages）：https://y1n1-ui.github.io/yn531/
- GitHub 仓库（公开，完整源码）：https://github.com/Y1N1-UI/yn531
- Gitee 仓库（公开，master 分支）：https://gitee.com/yang--nan/yang