# System Flow & Connections

How requests, data, and modules connect in order from start to finish.

![ShipHost Architecture Diagram](./docs/architecture.jpg)

---

## 1. Big Picture

```mermaid
flowchart LR
    UI["frontend (3000)"] -- "HTTP + Cookie" --> API["api-server (9000)"]
    API -- "Prisma" --> DB[("PostgreSQL")]
    API -- "RunTaskCommand" --> ECS["AWS ECS (build-server)"]
    ECS -- "Upload dist/" --> S3[("AWS S3")]
    ECS -- "PUBLISH logs:<subDomain>" --> Redis[("Upstash Redis")]
    Redis -- "pmessage logs:*" --> API
    API -- "Save Log + Status" --> DB
    API -- "Socket.IO (9001)" --> UI
    UI -- "http://<subDomain>.localhost:8000" --> Proxy["s3-reverse-proxy (8000)"]
    Proxy -- "GET /__outputs/<subDomain>/..." --> S3
```

---

## 2. Step-by-Step Flows (In Execution Order)

### Step 1: Login (`frontend` → `api-server` → `Postgres`)
1. User clicks **Continue with GitHub** or **Google** in `frontend/components/AuthCard.tsx` (used by `/login` and `/register`).
2. Browser goes to `api-server/routes/auth.js` (`GET /auth/github` or `/auth/google`), which sets a short-lived `oauth_state` cookie and redirects to GitHub/Google.
3. Callback verifies `oauth_state`, fetches the user's verified email, upserts `User` in Postgres, sets a 7-day `httpOnly` `token` cookie, and redirects directly to `${FRONTEND_URL}/dashboard` (`http://localhost:3000/dashboard`).
4. `frontend/components/Providers.tsx` calls `useAuthStore.fetchUser()` → `GET /auth/me` (via `frontend/lib/api.ts`).
5. Protected routes check `token` using `requireAuth` (`api-server/middleware/auth.js`).
6. Authenticated users see `<UserMenu />` (round avatar dropdown in `Navbar.tsx`) across `/`, `/dashboard`, and `/dashboard/projects/[id]`.

### Step 2: Create & List Projects (`frontend` → `api-server` → `Postgres`)
1. On `frontend/app/dashboard/page.tsx`, clicking **+ New Project** opens `NewProjectModal.tsx` and submitting calls `POST /project` (`{ name, gitURL }`).
2. `api-server/index.js` validates input with `zod`, generates a random `subDomain`, saves `Project` in Postgres, and returns it.
3. Dashboard loads all user projects via `GET /projects` (`include: { deployments }`) and renders them row-by-row with `ProjectRow.tsx` (showing **See Logs** / **Open** links to `/dashboard/projects/[id]`).

### Step 3: Trigger Build (`frontend` → `api-server` → `AWS ECS`)
1. On `frontend/app/dashboard/projects/[id]/page.tsx` (`ProjectDetailPage`, wrapped in `<Suspense>` around `use(params)`), clicking **Deploy** calls `POST /deploy` (`{ projectId }`).
2. `api-server/index.js` checks that no deployment for that project is already `QUEUED` or `IN_PROGRESS` (`409` if busy).
3. Creates a `Deployment` (`QUEUED`) and calls `RunTaskCommand` on AWS ECS Fargate, passing `GIT_REPOSITORY_URL`, `PROJECT_ID` (`project.subDomain`), `DEPLOYMENT_ID`, `AWS_ACCESS_KEY`, `AWS_SECRET_ACCESS_KEY`, and `REDIS_URL`.

### Step 4: Build & Upload (`build-server` → `AWS S3`)
1. `build-server/main.sh` clones `$GIT_REPOSITORY_URL` into `/home/app/output` and starts `node script.js`.
2. `build-server/script.js` removes secrets from `childEnv`, runs `npm install && npm run build`, and uploads `/home/app/output/dist/*` to S3 under `__outputs/<PROJECT_ID>/`.

### Step 5: Live Logs & Status Sync (`build-server` → `Redis` → `api-server` → `frontend`)
1. `build-server/script.js` publishes `{ DEPLOYMENT_ID, log }` to Redis channel `logs:<PROJECT_ID>` (and `await`s `"Done"` / `"Build failed..."` before closing Redis).
2. `api-server/index.js` (`initRedisSubscribe`) receives `pmessage` on `logs:*`, updates `Deployment.status` (`IN_PROGRESS` → `READY` / `FAIL`) **first**, saves the log row to Postgres `Log` (stripping `\u0000` null bytes), and then emits `"message"` to Socket.IO room `logs:<PROJECT_ID>`.
3. `frontend/app/dashboard/projects/[id]/page.tsx` loads project + past deployments via `GET /projects/:id`, fetches saved historical logs via `GET /deployments/:id/logs` when clicking any deployment card, and connects `createLogSocket()` (`frontend/lib/socket.ts` → port `9001`) to stream live lines into `BuildTerminal.tsx` (`auto-scroll` + hidden scrollbar + `Lenis` isolated).

### Step 6: Serve Live Website (`Browser` → `s3-reverse-proxy` → `AWS S3`)
1. Browser opens `http://<subDomain>.localhost:8000`.
2. `s3-reverse-proxy/index.js` reads `<subDomain>` from `req.hostname` and proxies to S3 `/__outputs/<subDomain>/` (appending `index.html` when `req.url === "/"`).

---

## 3. File Map

| Layer | Files |
| --- | --- |
| **API & Auth** | `api-server/index.js`, `api-server/routes/auth.js`, `api-server/middleware/auth.js` |
| **Database** | `api-server/prisma/schema.prisma`, `api-server/prismaClient.js` |
| **Build Container** | `build-server/Dockerfile`, `build-server/main.sh`, `build-server/script.js` |
| **Static Proxy** | `s3-reverse-proxy/index.js` |
| **Frontend** | `frontend/next.config.ts`, `frontend/app/globals.css`, `frontend/app/layout.tsx`, `frontend/app/page.tsx`, `frontend/app/login/page.tsx`, `frontend/app/register/page.tsx`, `frontend/app/dashboard/page.tsx`, `frontend/app/dashboard/projects/[id]/page.tsx`, `frontend/components/Navbar.tsx`, `frontend/components/BrandMark.tsx`, `frontend/components/DeployLogo.tsx`, `frontend/components/UserMenu.tsx`, `frontend/components/ThemeToggle.tsx`, `frontend/components/Footer.tsx`, `frontend/components/AuthCard.tsx`, `frontend/components/ProjectRow.tsx`, `frontend/components/NewProjectModal.tsx`, `frontend/components/BuildTerminal.tsx`, `frontend/components/StatusBadge.tsx`, `frontend/components/Providers.tsx`, `frontend/lib/api.ts`, `frontend/lib/socket.ts`, `frontend/store/authStore.ts` |
