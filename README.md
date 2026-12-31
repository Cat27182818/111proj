# 文字实验室（Text Lab）

一个可本地运行、可容器化部署、带测试与 CI/CD 的中文文本分析 Web 应用：个人主页 + 「文字实验室」工具页。输入一段中文，得到带声调的拼音、情感分数与倾向，并按访客会话保存历史记录。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 15（App Router，`output: "export"` 静态导出）+ React 19 + TypeScript |
| 样式 | Tailwind CSS v4（`@theme` CSS 变量主题，无零散手写 CSS） |
| 前端状态 | TanStack Query（服务端数据）；局部状态用 `useState` |
| 后端 | FastAPI（Python 3.12）+ Uvicorn + Pydantic v2 |
| 数据访问 | SQLAlchemy 2.0（`DeclarativeBase` + `Mapped`）+ Alembic 迁移 |
| 数据库 | PostgreSQL 16 + psycopg 3（`postgresql+psycopg://`） |
| 文本分析 | SnowNLP（情感）、pypinyin（带声调拼音） |
| 测试 | pytest（接口 / 业务规则 / 迁移）+ Vitest（前端 mapper / 时间工具） |
| 部署 | Docker Compose（db + backend）→ GHCR → SSH 部署；`out/` 由服务器 Nginx 托管并反代 `/api` |

## 目录结构

```
.
├─ frontend/
│  ├─ app/
│  │  ├─ layout.tsx / providers.tsx / globals.css
│  │  ├─ page.tsx              # 个人主页（纯静态服务端组件，文案内联）
│  │  └─ text-lab/page.tsx     # 文字实验室
│  ├─ components/              # Nav、PageHeading、Card、Modal、icons
│  ├─ features/text-lab/       # api.ts、hooks.ts、mapper.ts、types.ts、components/
│  ├─ lib/                     # api.ts（fetch 封装）、query-client.ts、time.ts
│  ├─ tests/                   # Vitest 用例
│  └─ package.json
├─ backend/
│  ├─ app/
│  │  ├─ main.py               # 应用组装、CORS、统一错误处理（启动不建表）
│  │  ├─ config.py             # 环境变量读取与校验（缺失即报错并说明）
│  │  ├─ db.py / models.py / schemas.py / session.py
│  │  ├─ routers/text_lab.py   # 只做接参 → 调 service → 返回 schema
│  │  └─ services/             # analysis.py（纯函数）、history.py（业务与事务）
│  ├─ alembic/                 # env.py + versions/0001_init_history.py
│  ├─ tests/                   # conftest.py + 分模块用例（含迁移测试）
│  ├─ requirements.txt
│  ├─ Dockerfile / docker-entrypoint.sh / .dockerignore
│  └─ .env.example
├─ deploy/nginx.conf           # 服务器 Nginx 静态托管 + /api/ 反代配置
├─ .github/workflows/ci-cd.yml
├─ docker-compose.yml          # db + backend，含健康检查与启动依赖
├─ pytest.ini                  # 仓库根或 backend/ 下都能直接运行 pytest
├─ .env.example
└─ README.md
```

## 接口契约（前缀 `/api/v1`）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/v1/analyze` | JSON `{text}`（非空，≤ 5000 字）；返回 `{text, score, label, pinyin, created_at}`，首次访问设置 `session_id` HttpOnly cookie（30 天） |
| GET | `/api/v1/history?limit=10` | 当前会话记录数组 `[{id,text,score,label,created_at}]`，按 `created_at` 倒序，`limit` 1~50；**不返回 `session_id`** |
| GET | `/api/health` | `{status:"ok"}`，不查库，供容器与发布探活 |

- 错误统一 `{"detail": "..."}`；文本为空 / 纯空白返回 `400`；入参非法（缺失、超长、类型错误、`limit` 越界等）返回 `422`。
- 标签阈值：`score >= 0.6` 偏积极，`score <= 0.4` 偏消极，其余中性；`score = round(SnowNLP(text).sentiments, 2)`。
- 拼音：`" ".join(lazy_pinyin(text, style=Style.TONE))`（标点会作为独立 token 保留，与 pypinyin 默认行为一致）。
- 数据库 `history` 表：`id SERIAL PK`、`session_id TEXT`、`text TEXT`、`score REAL`、`label TEXT`、`pinyin TEXT`、`created_at TIMESTAMPTZ`；索引 `idx_history_session_created (session_id, created_at DESC)`。出参把 `REAL` 读回的浮点误差统一还原为两位小数。

## 环境变量

复制示例文件后按需修改：`cp .env.example .env`，本地直接跑后端时再 `cp backend/.env.example backend/.env`。真实 `.env` 已被 gitignore。

| 变量 | 说明 | 示例 |
|---|---|---|
| `DATABASE_URL` | 后端连接串（本地直跑 / 迁移用；Compose 内由 `POSTGRES_*` 拼装） | `postgresql+psycopg://textlab:textlab@localhost:5432/textlab` |
| `TEST_DATABASE_URL` | pytest 专用独立测试库，未设置时测试直接报错 | `postgresql+psycopg://textlab:textlab@localhost:5432/textlab_test` |
| `ALLOWED_ORIGINS` | CORS 白名单，逗号分隔，不能为 `*`（需携带 cookie） | `http://localhost:3000` |
| `COOKIE_SECURE` | cookie 是否仅 HTTPS 发送；生产 HTTPS 设为 `true` | `false` |
| `COOKIE_SAMESITE` | `lax` / `strict` / `none`；`none` 时必须 `COOKIE_SECURE=true` | `lax` |
| `NEXT_PUBLIC_API_BASE_URL` | 前端请求的后端地址，**构建时固化**；线上用同源地址，由 Nginx `/api/` 反代 | `http://localhost:8000` |
| `POSTGRES_USER/PASSWORD/DB` | Compose 中数据库初始化与连接串拼接 | `textlab / textlab / textlab` |
| `BACKEND_PORT` | Compose 映射到宿主机回环的端口（仅 `127.0.0.1`） | `8000` |
| `BACKEND_IMAGE` | Compose 使用的后端镜像（本地默认 `text-lab-backend:local`；线上由 CI 注入 GHCR 镜像） | `ghcr.io/<owner>/<repo>-backend:latest` |

> **注意**：`NEXT_PUBLIC_*` 在 `npm run build` 时写进 `out/` 静态产物。更换前端 API 地址必须重新构建（本地重新 `npm run build`；线上修改 GitHub Variable `NEXT_PUBLIC_API_BASE_URL` 后重新运行工作流）。

## 本地开发

### 1. 准备 PostgreSQL

- **最省事**：用 Docker Compose 起数据库与后端（见下方「Docker Compose」），前端用 `npm run dev` 本地启动。
- **本机直跑**：需要本机 PostgreSQL 16（默认端口 `5432`；若被占用可换端口并同步修改 `backend/.env`）。创建用户与两个库：

```bash
psql -U postgres -c "CREATE USER textlab WITH PASSWORD 'textlab';"
psql -U postgres -c "CREATE DATABASE textlab OWNER textlab;"
psql -U postgres -c "CREATE DATABASE textlab_test OWNER textlab;"
```

> Compose 中的 `db` 服务不向宿主机暴露端口；容器内 `backend` 通过服务名 `db:5432` 连接。

### 2. 启动后端（Python 3.12）

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                 # 按实际数据库账号修改
alembic upgrade head                 # 建表（应用启动时不建表）
uvicorn app.main:app --reload --port 8000
```

- 健康检查：<http://localhost:8000/api/health>
- 接口文档：<http://localhost:8000/docs>

### 3. 启动前端（Node 22）

```bash
cd frontend
npm ci
npm run dev                          # http://localhost:3000
```

- `/` 个人主页：文案直接写在前端（`app/page.tsx`），纯静态服务端组件，不请求后端，后端不可用也不受影响。
- `/text-lab` 文字实验室：输入卡片 + 结果卡片；打开历史弹窗时才请求 `/api/v1/history`。

### 4. 测试与迁移命令

```bash
# 后端（仓库根目录或 backend/ 下都可以运行）
TEST_DATABASE_URL=postgresql+psycopg://textlab:textlab@localhost:5432/textlab_test pytest -q

# 迁移
cd backend
alembic upgrade head
alembic check                        # 模型与迁移不一致会失败
alembic downgrade -1                 # 至少可回退一步
alembic revision --autogenerate -m "describe change"

# 前端
cd frontend
npm run typecheck
npm test
npm run build                        # 产出 out/
```

后端测试约定：`TEST_DATABASE_URL` 独立于开发库；session 级自动建库并用 Alembic 迁移；function 级用「外层事务 + savepoint」包住每个用例，结束回滚。覆盖 9 类场景：标签边界、拼音、分析落库、空 / 超长 / 非法入参、历史倒序与 `limit`、双会话隔离、响应不含 `session_id`、健康检查、空库迁移与 `alembic check` / 回退。

## Docker Compose

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps                    # db、backend 应为 healthy
```

- 后端：<http://localhost:8000/api/health>（仅绑定 `127.0.0.1`）。
- `db`：`postgres:16-alpine`，named volume `pgdata` 持久化，`pg_isready` 健康检查。
- `backend`：入口脚本先 `alembic upgrade head`，成功后再 `exec uvicorn ...`；迁移失败容器直接退出；多阶段构建、非 root 用户、健康检查打 `/api/health`。
- 前端不在 Compose 中：本地用 `cd frontend && npm run dev`；线上由服务器 Nginx 托管 `npm run build` 产出的 `out/` 并反代 `/api/`（配置见 `deploy/nginx.conf`）。
- 验证持久化与幂等：`docker compose restart` 后历史记录仍在；再次 `docker compose up -d` 时迁移已是最新版本，无操作。

## CI/CD（`.github/workflows/ci-cd.yml`）

`push` 到 `main` 与 PR 都会触发，`concurrency` 保证同一分支不并发发布；权限为 `contents: read` + `packages: write`。

1. **test**：PostgreSQL 16 service → 安装后端依赖 → `alembic upgrade head` → `alembic check` → `pytest -q` → `npm ci` → `npm run typecheck` → `npm test` → 用 `vars.NEXT_PUBLIC_API_BASE_URL` 执行 `npm run build` → 校验 `out/index.html`、`out/text-lab.html` 存在 → 上传 `out/` 为 `frontend-out` 静态产物（仅构建一次）。
2. **build**（needs test）：用 `docker/build-push-action` 构建后端镜像并推送到 GHCR：`ghcr.io/<owner>/<repo>-backend`，打 `latest` 与 commit SHA 标签，启用 `cache-from/to: type=gha`。
3. **deploy**（needs test+build，仅 `main` push）：校验部署配置 → 配置 SSH → 下载 `frontend-out` 并用 tar/ssh 同步到服务器 `STATIC_DIR` → 同步 `docker-compose.yml` → 用本次运行的 `GITHUB_TOKEN` 在服务器执行 `docker login ghcr.io --password-stdin` → 在服务器 `DEPLOY_PATH` 下导出 `BACKEND_IMAGE` 并执行 `docker compose pull && docker compose up -d --remove-orphans`（后端启动时自动迁移）→ 轮询服务器本机 `http://127.0.0.1:8000/api/health`，30 次 × 5 秒；超时输出 `docker compose logs --tail=200 backend` 并让任务失败。

### 需要配置的 Secrets / Variables

| 类型 | 名称 | 说明 |
|---|---|---|
| Secret | `SSH_PRIVATE_KEY` | 部署用 SSH 私钥（建议使用专用 ed25519 部署密钥） |
| Secret | `GITHUB_TOKEN` | 由 GitHub 自动提供，用于登录 GHCR 推送镜像与服务器拉取登录 |
| Variable | `DEPLOY_HOST` | 服务器地址 |
| Variable | `DEPLOY_USER` | SSH 登录用户（需能免密执行 `docker`） |
| Variable | `SSH_HOST_KEY` | 服务器 `known_hosts` 条目（如 `ssh-keyscan -t ed25519 <host>` 输出），用于严格校验主机指纹 |
| Variable | `DEPLOY_PATH` | 服务器上项目目录（可选，默认 `/opt/text-lab`，存放 `.env` 与 `docker-compose.yml`） |
| Variable | `STATIC_DIR` | 服务器 Nginx 静态根目录（可选，默认 `/var/www/text-lab`），需与 `deploy/nginx.conf` 的 `root` 一致 |
| Variable | `NEXT_PUBLIC_API_BASE_URL` | 前端构建时使用的公网 API 地址（线上用同源地址，如 `http://<服务器IP>`，由 Nginx 反代 `/api/`） |
| Variable | `IMAGE_REGISTRY` | 可选，部署时拉取镜像的地址前缀，默认 `ghcr.io`；服务器访问 GHCR 慢或被限制时可设为镜像站（如 `ghcr.nju.edu.cn`，要求 GHCR 包为 public），CI 仍会向 GHCR 推送 |

## 线上架构与服务器准备

```
浏览器 ──▶ 服务器 Nginx :80（托管 /var/www/text-lab 静态 out/ + /api/ 反代） ──▶ 后端容器（FastAPI + Uvicorn，127.0.0.1:8000） ──▶ db 容器（PostgreSQL 16，volume）
```

- 服务器安装 Docker Engine、Compose v2 与 Nginx（Ubuntu 24.04 可直接 `sudo apt-get install -y docker.io docker-compose-v2 nginx` 并把部署用户加入 `docker` 组）。
- 在 `DEPLOY_PATH`（如 `/opt/text-lab`）写入 `.env`，至少配置：
  ```dotenv
  POSTGRES_USER=textlab
  POSTGRES_PASSWORD=<强密码，仅用 URL 安全字符>
  POSTGRES_DB=textlab
  ALLOWED_ORIGINS=http://<服务器IP或域名>
  COOKIE_SECURE=false          # 启用 HTTPS 后改 true
  COOKIE_SAMESITE=lax
  ```
  `docker-compose.yml` 由 CI 每次部署自动同步；`BACKEND_IMAGE` 由 CI 在部署命令中注入。
- 配置 Nginx 静态托管与反代（内容见 `deploy/nginx.conf`，静态根目录默认 `/var/www/text-lab`）：
  ```bash
  sudo mkdir -p /var/www/text-lab
  sudo cp deploy/nginx.conf /etc/nginx/sites-available/text-lab
  sudo ln -sf /etc/nginx/sites-available/text-lab /etc/nginx/sites-enabled/text-lab
  sudo rm -f /etc/nginx/sites-enabled/default
  sudo nginx -t && sudo systemctl reload nginx
  ```
  `deploy/nginx.conf` 用 `try_files $uri $uri.html $uri/ =404` 把 `/text-lab` 映射到 `text-lab.html`，并把 `/api/` 原样反代到 `http://127.0.0.1:8000`。
- 云厂商安全组只需放行 `22` 与 `80`（启用 HTTPS 时再放行 `443`）；后端 8000 只绑定服务器回环地址，不对外暴露。
- 服务器若位于中国大陆，Docker Hub 与 GHCR 的镜像层下载可能超时：给 Docker 配置镜像加速（如 `/etc/docker/daemon.json` 的 `registry-mirrors` 指向 `https://mirror.ccs.tencentyun.com`）以拉取 `postgres:16-alpine`；GHCR 拉取受限时把仓库 Variable `IMAGE_REGISTRY` 设为可用的 GHCR 镜像前缀（如 `ghcr.nju.edu.cn`，仅代理 public 包）。
- 部署用户需能免密执行 `docker`（加入 `docker` 组）；GHCR 登录由 CI 每次部署时用 `GITHUB_TOKEN` 通过 SSH stdin 完成，无需在服务器保存长期令牌。
- 前端若与后端跨站部署（不同站点），需把 `COOKIE_SAMESITE=none`、`COOKIE_SECURE=true`，并把前端完整来源加入 `ALLOWED_ORIGINS`；使用上述 Nginx 同源反代时保持 `lax` 即可。
- 真实登录未实现：访客会话用 FastAPI 侧 HttpOnly cookie；静态导出形态下不在 Next.js 侧引入认证运行时。

## 设计取舍

- **静态导出**：前端产物 `out/` 由 Nginx 直接托管、与后端解耦；所有服务端数据由客户端通过 TanStack Query 拉取；首页文案直接写在前端，静态渲染，不依赖任何后端接口。
- **请求集中管理**：组件内不直接 `fetch`，统一走 `lib/api.ts`（基址、超时、`credentials: "include"`、错误规范化）；每个功能域的请求函数只放在 `features/<domain>/api.ts`。
- **会话隔离**：`session_id` 为 uuid4 hex，HttpOnly、30 天；无效 cookie 会被替换；历史接口只按当前会话查询且响应字段显式白名单，不含 `session_id`。
- **事务边界**：`get_db` 只负责提供并关闭 Session / 异常回滚；`services/history.py` 内 `commit`；路由只做接参、调 service、返回 schema。
- **时区**：数据库连接会话固定 UTC，`created_at` 存 `TIMESTAMPTZ` 并统一输出 `+00:00`；前端用 `Intl.DateTimeFormat` 按浏览器本地时区显示。
- **精简结构**：首页不再拆独立 feature；文本分析 mapper 只保留实际使用的导出；Compose 只保留 db 与 backend 两个服务。
