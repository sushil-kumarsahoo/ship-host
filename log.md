# Engineering & Decision Log

Simple chronological history of why things were changed, fixed, or reverted.

---

### 1. Upgraded `build-server` to Ubuntu 24.04 + Node.js 24 (`2026-11-26`)
- **Change**: Switched `build-server/Dockerfile` from `ubuntu:focal` + Node 20 → `ubuntu:noble` + Node 24.
- **Why**: `ubuntu:focal` had older `glibc` (`2.31`), blocking newer Node versions. Node 24 matches the local environment and still builds older Node 20/22 frontend projects.
- **Note**: Added `chmod +x main.sh` and `chmod +x script.js` so files copied from Windows execute inside Linux.

### 2. Fixed `build-server` Scripts & Secret Isolation (`2026-11-27`)
- **Change**: Fixed `git clone "$GIT_REPOSITORY_URL"` and `set -e` in `main.sh`; fixed `"close"`, `stderr`, and `path.join(distFolderPath, filePath)` in `script.js`; added `.env` to `.gitignore` and `.dockerignore`.
- **Why**: User build commands (`npm install && npm run build`) run untrusted code, so `script.js` deletes `AWS_ACCESS_KEY`, `AWS_SECRET_ACCESS_KEY`, `BUCKET_NAME`, and `REDIS_URL` from `childEnv` before calling `exec()`.

### 3. Fixed S3 Proxy, Express 5 & Socket.IO v4 (`2026-11-28`)
- **Change**: Added `proxy.on("proxyReq", ...)` in `s3-reverse-proxy/index.js` (`/` → `index.html`), added `if (err)` check in Express 5 `app.listen`, fixed Socket.IO `io.listen(9001)` (no callback) and `cors: { origin: "*" }`, and added `await publisher.quit()` in `build-server/script.js`.
- **Why**: S3 returns `AccessDenied` for `/`, Express 5 swallows `EADDRINUSE` unless `err` is checked, Socket.IO v4 ignores callbacks in `io.listen`, and open Redis sockets keep ECS containers from exiting.

### 4. Added Prisma 7, GitHub/Google OAuth & Monochrome UI (`2026-11-29`)
- **Change**: Switched Prisma generator to `prisma-client-js` for CommonJS, added JSDoc `@type` in `api-server/prismaClient.js` for VS Code autocomplete, built GitHub + Google OAuth in `api-server/routes/auth.js`, and redesigned `frontend/` in a Vercel/Linear monochrome style.
- **Why**: `provider = "prisma-client"` outputs `.ts` files that `node index.js` cannot `require()`, and `globalThis` widened `prisma` to `any`.

### 5. Tried Kafka + ClickHouse, Then Rolled Back to Redis + Postgres (`2026-11-30` – `2026-12-01`)
- **Change**: Tested Kafka + ClickHouse on branch `feat/kafka-clickhouse`, then switched back to `main`, deleted the branch, added `*.pem` / `*.key` to `.gitignore`, added `Log` table in Postgres, and synced `Deployment.status` in `api-server/index.js`.
- **Why**: ClickHouse Cloud is only a 30-day free trial, whereas Upstash Redis + existing PostgreSQL is free to host on the internet with much less complexity.

### 6. Built & Fixed Dashboard (`2026-12-01`)
- **Change**: Renamed `deployements` → `deployments` across Prisma, `api-server`, and `frontend`; replaced deprecated React 19 `FormEvent` with `SubmitEvent<HTMLFormElement>`; fixed `next/navigation` `useRouter` and `next/link` `Link` imports in `frontend/app/dashboard/page.tsx`.
- **Why**: `next/router` crashes in App Router and `lucide-react`'s `Link` is an SVG icon rather than a route link.
