# Design Plan

Simple blueprint of how the project is built and why each piece exists.

---

## 1. Architecture (4 Parts)

| Order | Service | Tech | Job |
| --- | --- | --- | --- |
| 1 | `frontend/` | Next.js 16, Tailwind v4, Zustand, Socket.IO client | Landing page, OAuth login, Dashboard & live log viewer |
| 2 | `api-server/` | Express 5, Prisma 7, PostgreSQL, Upstash Redis, Socket.IO | Auth, project/deployment APIs, ECS trigger, log streaming & saving |
| 3 | `build-server/` | Docker (Ubuntu 24.04 + Node 24 + Git) on AWS ECS | Clones repo, runs `npm install && npm run build`, uploads `dist/` to S3 |
| 4 | `s3-reverse-proxy/` | Express + `http-proxy` | Maps `<subDomain>.localhost:8000` to S3 `__outputs/<subDomain>/` |

---

## 2. Key Technical Choices

- **UI Style**: Warm alabaster light theme (`#f6f5f2` / `#faf9f6`, neutral `zinc-800` buttons) and warm obsidian dark theme (`#141413` / `#1c1c1a`, `stone` borders) with `.bg-ambient-glow` radial spotlight, custom `DeployLogo` / `BrandMark`, `ThemeToggle`, `Lenis` smooth scrolling, hidden scrollbars, and `devIndicators: false`.
- **Next.js Config**: `cacheComponents: true` with `<Suspense>` around `[id]` `params` (`ProjectDetailPage`) and static footer copyright year so routes prerender cleanly.
- **Frontend State**: `apiFetch` (native `fetch` with `credentials: "include"`) + Zustand (`useAuthStore`) instead of Redux or TanStack Query.
- **Auth**: GitHub + Google OAuth 2.0 in `api-server/routes/auth.js`, stored as a 7-day JWT in an `httpOnly` cookie (`requireAuth` middleware).
- **Logs**: Upstash Redis Pub/Sub for real-time streaming + PostgreSQL `Log` table for saved history (no ClickHouse trial, easy to host free online).
- **Hosting Scope**: Static sites (React, Vite, Vue, HTML/CSS/JS, Next.js `output: "export"`). Full SSR Next.js requires a Node runtime instead of S3.

---

## 3. Database Models (`api-server/prisma/schema.prisma`)

1. **`User`**: `id`, `email` (unique), `githubAccessToken?`
2. **`Project`**: `id`, `userId?`, `name`, `gitUrl`, `subDomain` (unique), `customDomain?` (unique)
3. **`Deployment`**: `id`, `projectId`, `status` (`NOT_STARTED`, `QUEUED`, `IN_PROGRESS`, `READY`, `FAIL`)
4. **`Log`**: `id`, `deploymentId`, `log`, `createdAt`

---

## 4. Security Rules

- Keep `.env`, `*.pem`, `*.key`, and `generated/` out of Git (`.gitignore`).
- Keep `.env` out of Docker images (`.dockerignore`).
- Strip `AWS_ACCESS_KEY`, `AWS_SECRET_ACCESS_KEY`, `BUCKET_NAME`, and `REDIS_URL` from `childEnv` in `build-server/script.js` before running user builds.
- Validate OAuth `state` cookie on every callback to block CSRF.

---

## 5. Implemented Recently & Next Optional Tasks

- **Done**: Added `GET /projects/:id`, `GET /deployments/:id/logs`, row-based `/dashboard`, and `/dashboard/projects/[id]` to view deployment history and past build logs saved in Postgres inside `BuildTerminal.tsx`.
- **Optional 1**: Support `build/` (Create React App) and `out/` (Next.js static export) in `build-server/script.js` alongside `dist/`.
- **Optional 2**: Replace static AWS keys in ECS `RunTaskCommand` overrides with an ECS IAM Task Role.
