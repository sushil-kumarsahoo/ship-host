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

- **UI Style**: Vercel / Linear minimal black-and-white theme with dark/light toggle, `Lenis` smooth scrolling, and hidden scrollbar.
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

## 5. Next Small Tasks

1. Add `GET /deployments/:id/logs` + UI modal/drawer on `/dashboard` to view past build logs saved in Postgres.
2. Optional: Support `build/` (Create React App) and `out/` (Next.js static export) in `build-server/script.js` alongside `dist/`.
3. Optional: Replace static AWS keys in ECS `RunTaskCommand` overrides with an ECS IAM Task Role.
