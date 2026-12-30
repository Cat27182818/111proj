# Rebuild Prompt：用通用全栈技术栈从零重建「文字实验室」

> 把本文件整体作为提示词发给编码助手（也可作为新项目 README 起点）。它描述的是目标形态，不是对旧代码的迁移。

---

## 0. 角色与任务

你是一名全栈工程师。请从零搭建一个可本地运行、可容器化部署、带测试和 CI/CD 的中文文本分析 Web 应用「文字实验室」（text-lab）。项目当前只有「个人主页 + 一个工具页」，但工程链路要完整，结构要便于后续扩展。

**完成标准**：`docker compose up` 一键拉起全栈并自动完成数据库迁移；`pytest` 全绿；GitHub Actions 在 push 到 `main` 时自动跑测试、构建镜像并发布。

---

## 1. 技术栈（必须使用，不要替换）

| 层 | 技术 | 要求 |
|---|---|---|
| 前端框架 | **Next.js 15（App Router）+ React 19** | `app/` 路由目录；页面默认服务端组件，交互组件顶部标 `"use client"`；导航用 `next/link` + `usePathname()` |
| 样式 | **Tailwind CSS v4** | 全部样式用 Tailwind 工具类 + CSS 变量主题（`@theme`），不写零散手写 CSS；响应式覆盖手机与桌面 |
| 前端状态 | **TanStack Query** + **Zustand**（按需） | 服务端数据一律走 TanStack Query，不手工塞进全局 store；跨页全局 UI 状态才用 Zustand；局部状态用 `useState` / `useReducer`；Redux Toolkit 除跨页复杂流程确有必要并写明理由外不引入 |
| 后端框架 | **FastAPI**（Python 3.12）+ Uvicorn | 接口走 `/api/v1/*`；Pydantic 校验入参和出参；CORS 白名单来自环境变量；统一错误处理 |
| ORM 与数据访问 | **SQLAlchemy 2.0**（声明式 `DeclarativeBase` + `Mapped` / `mapped_column`） | 模型统一放 `models.py`；`Session` 管理事务；路由不手写 SQL 字符串，复杂统计查询可用 Core 表达式或注明理由的 `text()` |
| 数据库 | **PostgreSQL 16** + **psycopg 3** 驱动 | 连接串 `postgresql+psycopg://...` 来自 `DATABASE_URL`；同步引擎 + `Session`（路由用 `def`）；时间列统一 `DateTime(timezone=True)` |
| 数据库迁移 | **Alembic** | 表结构只由 `alembic/versions/` 下的迁移脚本管理，不在启动时 `create_all` / `CREATE TABLE IF NOT EXISTS`；模型改动必须配迁移并与代码同一 PR 提交；执行时机见第 5、6 节 |
| 测试 | **pytest** | 覆盖接口、业务规则、数据访问；测试库独立，用例级事务回滚，不污染开发库；必须包含失败路径用例 |
| 容器化 | **Docker + Docker Compose** | 前端、后端、PostgreSQL 三个服务，多阶段构建，健康检查，数据卷持久化，`.dockerignore` |
| CI/CD | **GitHub Actions** | 见第 6 节：测试（含迁移检查）→ 构建镜像 → 发布；secrets 与 vars 分离，不硬编码服务器信息 |

辅助库：文本分析用 `snownlp`（情感）和 `pypinyin`（带声调拼音）；动画可用 `anime.js`（可选）。

**认证边界**：访客会话用 FastAPI 侧的 HttpOnly cookie（`session_id`）。不引入 NextAuth——它依赖 Next.js 服务端运行时，与本项目 `output: "export"` 静态导出冲突；将来要真实登录，在 FastAPI 侧实现或先改部署形态。

---

## 2. 功能需求

### 页面
1. **`/` 个人主页**：顶部导航（品牌 + 「个人主页 / 文字实验室」高亮切换）、标题与副标题、「作品」卡片（指向 `/text-lab`）、「座右铭 / 正在学习」信息卡。首屏先用前端兜底文案渲染，随后请求 `GET /api/v1/profile` 用后端数据替换；请求失败时保留兜底文案，不白屏、不弹错。
2. **`/text-lab` 文字实验室**：输入区卡片（多行文本框、实时字数统计、提交按钮）+ 结果区卡片（原文、拼音、情感分数、情感判断、右上角「历史记录」按钮）。点击「历史记录」打开弹窗，此时才请求历史接口（`enabled: open`）；弹窗支持关闭按钮、点遮罩、按 Esc 关闭，空列表有占位文案，时间显示为本地时区；分析成功后让历史缓存失效。

### 核心流程
- 提交一段中文 → 后端计算 `score = round(SnowNLP(text).sentiments, 2)`，按阈值映射标签（`>= 0.6` 偏积极，`<= 0.4` 偏消极，其余 中性），生成带声调拼音 `" ".join(lazy_pinyin(text, style=Style.TONE))`，记录 UTC 时间，落库并返回。
- 每个访客通过 HttpOnly cookie 中的 `session_id`（uuid4 hex，30 天）隔离；历史接口只返回当前会话的记录，按 `created_at` 倒序，默认 10 条，可用 `limit` 调整（上限 50）。

### 接口契约（统一前缀 `/api/v1`）
| 方法 | 路径 | 入参 | 返回 |
|---|---|---|---|
| GET | `/api/v1/profile` | — | `{heroTitle, heroSubtitle, featuredWork:{kicker,title,copy,linkLabel}, identity:{motto,learning}}` |
| POST | `/api/v1/analyze` | JSON `{text: string}`，非空，≤ 5000 字 | `{text, score, label, pinyin, created_at}`，首次访问设置 `session_id` cookie |
| GET | `/api/v1/history` | 查询参数 `limit`（默认 10） | 当前会话记录数组：`[{id, text, score, label, created_at}]`，**用显式字段列表，不要返回 `session_id`** |
| GET | `/api/health` | — | `{status:"ok"}`，给容器健康检查和发布探活（不带版本前缀，不查库） |

错误返回统一 `{"detail": "..."}`；入参非法返回 422；文本为空返回 400。

### 数据模型 `history`
| 列 | 类型 | 说明 |
|---|---|---|
| id | SERIAL PRIMARY KEY | |
| session_id | TEXT NOT NULL | 访客会话标识 |
| text | TEXT NOT NULL | 原文 |
| score | REAL NOT NULL | 0~1 |
| label | TEXT NOT NULL | 偏积极 / 偏消极 / 中性 |
| pinyin | TEXT NOT NULL | 空格分隔带声调拼音 |
| created_at | TIMESTAMPTZ NOT NULL | 存 UTC，前端按本地时区格式化 |

索引：`idx_history_session_created (session_id, created_at DESC)`。表结构与索引由第一个 Alembic 迁移创建，模型定义与迁移必须一致。

---

## 3. 目录结构约定

```
project/
├─ frontend/
│  ├─ app/
│  │  ├─ layout.tsx                # 根布局、字体、元数据
│  │  ├─ providers.tsx             # "use client"：QueryClientProvider
│  │  ├─ page.tsx                  # 首页
│  │  └─ text-lab/page.tsx         # 文字实验室
│  ├─ components/                  # 通用展示组件：Nav、PageHeading、Modal、Card 等
│  ├─ features/                    # 按功能域切片
│  │  └─ text-lab/
│  │     ├─ api.ts                 # 该功能全部请求函数（只调 lib/api）
│  │     ├─ hooks.ts               # useAnalyze / useHistory（TanStack Query 封装）
│  │     ├─ components/            # InputCard、ResultCard、HistoryModal
│  │     └─ types.ts               # 该功能的视图模型类型
│  ├─ lib/
│  │  ├─ api.ts                    # fetch 封装：基址、超时、错误规范化
│  │  └─ query-client.ts           # QueryClient 配置
│  ├─ stores/                      # Zustand store（出现跨页全局 UI 状态才新增）
│  ├─ Dockerfile
│  └─ package.json
├─ backend/
│  ├─ app/
│  │  ├─ main.py                   # 应用组装、CORS、路由挂载、lifespan（不建表）
│  │  ├─ config.py                 # 环境变量读取与校验（缺失即报错并说明）
│  │  ├─ db.py                     # engine、SessionLocal、get_db 依赖、Base
│  │  ├─ models.py                 # SQLAlchemy 模型
│  │  ├─ schemas.py                # Pydantic 请求 / 响应模型（出参显式列字段）
│  │  ├─ routers/                  # profile.py、text_lab.py
│  │  ├─ services/                 # analysis.py（纯函数）、history.py（业务与事务）
│  │  └─ session.py                # cookie 会话逻辑
│  ├─ alembic/
│  │  ├─ env.py                    # 从 config 读 DATABASE_URL，target_metadata = Base.metadata
│  │  └─ versions/0001_init_history.py
│  ├─ alembic.ini
│  ├─ tests/                       # conftest.py + 分模块用例
│  ├─ requirements.txt             # 或 pyproject.toml（锁版本）
│  ├─ .env.example
│  └─ Dockerfile
├─ docker-compose.yml              # frontend + backend + db，含健康检查与启动依赖
├─ .github/workflows/ci-cd.yml
├─ .env.example
├─ .gitignore                      # 忽略 node_modules、.venv、.next、out、.env*（放行 *.example）
└─ README.md
```

要求：
- 分析逻辑、标签映射、会话逻辑写成可单测的纯函数/小模块；路由只做「接参 → 调 service → 返回 schema」。
- 事务边界放在 service 层（或路由调用 service 后统一 commit），`get_db` 只负责 yield Session 与关闭/回滚。
- 前后端配置都只通过环境变量注入；`NEXT_PUBLIC_*` 在构建时固化，README 写明「换前端 API 地址需重新构建」。
- 所有文案使用中文，代码注释少而准。

---

## 4. 测试要求（pytest）

- 使用 `pytest` + `fastapi.testclient`（或 httpx）做接口集成测试。测试库用独立的 `TEST_DATABASE_URL`；测试通过 Alembic 迁移建表（见第 1 节）。
- `conftest.py` 约定：session 级建库/迁移；function 级用连接 + 嵌套事务（savepoint）包住每个用例，结束回滚，用例间互不污染；提供覆盖 `get_db` 依赖的 fixture 和预置不同 `session_id` 记录的 fixture。
- 最低用例集：
  1. `score_label` 边界值：0.6、0.4、两者之间、两端极值；
  2. 拼音输出为带声调、空格分隔；
  3. `/api/v1/analyze` 正常返回字段齐全且库里确实多了一条记录；
  4. `/api/v1/analyze` 空文本 → 400；超长文本 → 422/400；
  5. `/api/v1/history` 只返回当前 cookie 会话的记录，按时间倒序、受 `limit` 约束；
  6. 两个不同 cookie 的会话互相看不到对方历史；
  7. 响应体里不包含 `session_id`；
  8. `/api/v1/health` 返回 200；
  9. 空库 `alembic upgrade head` 后 `history` 表与索引存在（可用 `alembic check` 或查 `information_schema`）。
- 配置 `pytest.ini`（或 `pyproject.toml` 的 `[tool.pytest.ini_options]`），保证仓库根或 `backend/` 下都能直接运行 `pytest`。
- 前端至少保证 `npm run build`（或 `tsc --noEmit`）在 CI 通过；前端测试用 Vitest 覆盖 mapper / 关键工具函数即可，不强制。

---

## 5. 容器化要求（Docker）

- `docker-compose.yml` 三个服务：`db`（`postgres:16-alpine`，named volume，`pg_isready` 健康检查）、`backend`（`depends_on: db (condition: service_healthy)`，健康检查打 `/api/health`）、`frontend`（依赖 backend）。
- 后端镜像入口先执行 `alembic upgrade head`，成功后再 `exec uvicorn app.main:app --host 0.0.0.0 --port 8000`；迁移失败直接退出。
- 后端 Dockerfile 多阶段构建、非 root 运行；前端构建参数接收 `NEXT_PUBLIC_API_BASE_URL`。
- `.env.example` 列出 `DATABASE_URL`、`TEST_DATABASE_URL`、`ALLOWED_ORIGINS`、`NEXT_PUBLIC_API_BASE_URL`、`POSTGRES_*` 示例值；真实值放 `.env`（已 gitignore）。
- `docker compose up --build` 后：前端可用、分析能落库、重启容器数据还在、迁移可重复执行（已是最新版本时无操作）。
- `.dockerignore` 排除 `node_modules`、`.venv`、`.next`、`__pycache__`。

---

## 6. GitHub Actions（CI/CD）

单个工作流 `.github/workflows/ci-cd.yml`，`push` 到 `main` 及 PR 触发：

1. **test**：起 PostgreSQL service 容器 → 安装后端依赖 → `alembic upgrade head` → `alembic check`（模型与迁移不一致则失败）→ `pytest` → `npm ci` → `npm run build` 校验产物存在。
2. **build**：通过测试后构建前端、后端镜像（`docker/build-push-action`），推送 GHCR（`ghcr.io/<owner>/<repo>-frontend|backend`），打 `latest` 与 commit SHA 标签，启用 `cache-from/to: type=gha`。
3. **deploy**：仅 `main` 且前面任务成功；用 `secrets.SSH_PRIVATE_KEY`、`vars.DEPLOY_HOST`、`vars.DEPLOY_USER`、`vars.SSH_HOST_KEY` 连接服务器，执行 `docker compose pull && docker compose up -d`（后端启动时自动迁移），轮询 `/api/health` 探活，失败输出日志并让任务失败。
4. `permissions: contents: read, packages: write`；`concurrency` 保证同分支不并发发布；不把密钥写进仓库或脚本。

---

## 7. 纪律

- 数据访问走 SQLAlchemy 2.0 + Alembic（见第 1 节）：禁止路由里直接 `psycopg.connect()` 拼 SQL（迁移脚本、注明理由的复杂统计查询除外）。
- 不引入未列出的重型框架（Prisma、NextAuth 等）；不把服务端数据复制进 Zustand 或组件间全局变量。
- 前端组件不直接 `fetch`，请求集中在 `features/<domain>/api.ts`；不硬编码服务器 IP、密码、密钥。
- 不保留两份依赖清单；不保留两份互相漂移的文案数据源。
- 不跳过失败路径（空输入、非法输入、后端不可用、空历史）。
- 不交付跑不起来的东西：交付前自查第 8 节。

---

## 8. 交付前自查清单

- [ ] `docker compose up --build` 全栈可用；`db`、`backend` 为 healthy；空库启动自动迁移到最新版本
- [ ] `pytest` 全绿，第 4 节 9 类用例齐全，事务回滚、不触碰开发库
- [ ] `alembic upgrade head` 与 `alembic check` 通过；`downgrade` 至少可回退一步
- [ ] `npm run build` 成功；`/` 与 `/text-lab` 正常渲染，后端挂掉时首页仍有兜底内容
- [ ] 分析结果字段齐全；刷新后历史仍在；两个浏览器会话互不可见；分析成功后历史缓存刷新
- [ ] `history` 接口响应不含 `session_id`
- [ ] 重启容器后数据不丢；`/api/health` 返回 200
- [ ] 组件内无直接 `fetch`，服务端数据全走 TanStack Query，未出现无理由的全局 store
- [ ] CI/CD 工作流语法正确、任务依赖清晰、密钥全部来自 secrets/vars
- [ ] README 写清：本地启动、环境变量、测试与迁移命令、Docker 用法、CI/CD 所需 secrets/vars、线上架构说明
