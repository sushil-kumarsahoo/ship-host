# ShipHost — Vercel Clone

Deploy static web apps (React, Vite, Vue, static Next.js) from a GitHub URL with live build logs and instant subdomains.

![ShipHost Architecture Diagram](./docs/architecture.jpg)

---

## How It Works (In Order)

1. **Login (`frontend` → `api-server`)**: Sign in with GitHub or Google OAuth. `api-server` saves the user in PostgreSQL and sets an `httpOnly` JWT cookie.
2. **Create Project (`frontend` → `api-server`)**: Enter a project name and GitHub URL on `/dashboard`. `api-server` saves the project with a unique `subDomain`.
3. **Start Build (`api-server` → `AWS ECS`)**: Clicking **Deploy** creates a `Deployment` (`QUEUED`) and starts an isolated `build-server` container on AWS ECS Fargate.
4. **Build & Upload (`build-server` → `AWS S3`)**: The container clones the repo, runs `npm install && npm run build`, and uploads `dist/` to S3 under `__outputs/<subDomain>/`.
5. **Stream & Save Logs (`build-server` → `Redis` → `api-server` → `frontend`)**: Every log line goes to Upstash Redis (`logs:<subDomain>`), streams live to `/dashboard/projects/[id]` via Socket.IO (`9001`), and saves to PostgreSQL (`Log` + `Deployment.status`).
6. **Serve Site (`s3-reverse-proxy`)**: Opening `http://<subDomain>.localhost:8000` serves the built files directly from S3.

---

## Project Files

| Folder / File | Purpose |
| --- | --- |
| `frontend/` | Next.js 16 UI — Landing page, OAuth Login/Register, Row Dashboard, Project Terminal (`3000`) |
| `api-server/` | Express 5 API (`9000`), OAuth, Prisma, ECS runner, Socket.IO (`9001`) |
| `build-server/` | Docker container (Ubuntu + Node 24 + Git) that builds repos & uploads to S3 |
| `s3-reverse-proxy/` | Express proxy (`8000`) serving `<subDomain>.localhost:8000` from S3 |
| [design.md](./design.md) | Final architecture plan, database tables, and security rules |
| [flow.md](./flow.md) | Step-by-step request flows and how files connect |
| [log.md](./log.md) | History of changes, bugs fixed, and why decisions were made |

---

## Setup & Run Order

### 1. Push `build-server` to AWS ECR
```powershell
cd build-server
aws ecr get-login-password --region eu-north-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker build -t builder-image .
docker tag builder-image:latest <account-id>.dkr.ecr.<region>.amazonaws.com/build-server:latest
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/build-server:latest
```

### 2. Start `api-server` (Ports `9000` & `9001`)
Add `api-server/.env`:
```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=verify-full"
REDIS_URL="rediss://default:PASSWORD@HOST.upstash.io:6379"
JWT_SECRET="replace_with_a_long_random_secret"
FRONTEND_URL="http://localhost:3000"
API_BASE_URL="http://localhost:9000"
AWS_ACCESS_KEY="YOUR_AWS_ACCESS_KEY"
AWS_SECRET_ACCESS_KEY="YOUR_AWS_SECRET_KEY"
GITHUB_CLIENT_ID="YOUR_GITHUB_CLIENT_ID"
GITHUB_CLIENT_SECRET="YOUR_GITHUB_CLIENT_SECRET"
GOOGLE_CLIENT_ID="YOUR_GOOGLE_CLIENT_ID"
GOOGLE_CLIENT_SECRET="YOUR_GOOGLE_CLIENT_SECRET"
```
Run:
```powershell
cd api-server
npm install
npx prisma migrate deploy
npx prisma generate
node index.js
```

### 3. Start `s3-reverse-proxy` (Port `8000`)
```powershell
cd s3-reverse-proxy
npm install
node index.js
```

### 4. Start `frontend` (Port `3000`)
Add `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:9000
NEXT_PUBLIC_SOCKET_URL=http://localhost:9001
```
Run:
```powershell
cd frontend
npm install
npm run dev
```

### 5. Test
1. Open `http://localhost:3000` → Sign in with GitHub or Google at `/login`.
2. On `/dashboard`, click **+ New Project** to save a public Vite/React repo URL, then click **Open** (or **See Logs**) to go to `/dashboard/projects/[id]`.
3. Click **Deploy**, watch live logs in the build terminal until `Done`, then click **Visit Site** (or open `http://<subDomain>.localhost:8000`).
