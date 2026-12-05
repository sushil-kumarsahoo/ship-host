# ShipHost Codebase Deep-Dive Reference

Line-by-line, function-by-function explanation of each service in execution order.

---

## Part 1: `api-server/` (Control Plane, Auth, ECS Runner & Real-Time Logs)

`api-server/` is the brain of ShipHost. It runs two servers in one Node.js process:
- **Express 5 HTTP API** on port **`9000`** (OAuth login, projects, deployments, saved logs).
- **Socket.IO server** on port **`9001`** (streams live build logs from Redis to the browser).

### File Structure

| File | Role |
| --- | --- |
| `prisma/schema.prisma` | PostgreSQL tables (`User`, `Project`, `Deployment`, `Log`) and generator config |
| `prisma7.config.ts` | Prisma 7 CLI config (`schema`, `migrations`, `DATABASE_URL`) |
| `prismaClient.js` | Shared Prisma 7 client singleton using `@prisma/adapter-pg` |
| `middleware/auth.js` | `requireAuth` middleware verifying JWT from `httpOnly` cookie or `Bearer` header |
| `routes/auth.js` | GitHub & Google OAuth 2.0 routes, `/auth/me`, `/auth/logout`, CSRF `state` & JWT cookie helpers |
| `index.js` | Express app setup, ECS Fargate trigger, Redis `logs:*` subscriber, Socket.IO broadcaster |

---

### 1. Database Layer

#### `api-server/prisma/schema.prisma`
- **`generator client`**: Uses `provider = "prisma-client-js"` outputting CommonJS client files into `../generated/prisma` (so `require("./generated/prisma")` works inside `node index.js`).
- **`datasource db`**: Declares `provider = "postgresql"` (connection URL is supplied by `prisma7.config.ts` for CLI and `prismaClient.js` at runtime).
- **Models**:
  - **`User`**: `id` (UUID), `email` (unique), `githubAccessToken?` (stored if user logs in with GitHub), `projects[]`, `createdAt`, `updatedAt`.
  - **`Project`**: `id` (UUID), `userId?` → `User.id`, `name`, `gitUrl`, `subDomain` (unique slug used for `http://<subDomain>.localhost:8000` and S3 folder `__outputs/<subDomain>/`), `customDomain?`, `deployments[]`.
  - **`DeploymentStatus` enum**: `NOT_STARTED`, `QUEUED`, `IN_PROGRESS`, `READY`, `FAIL`.
  - **`Deployment`**: `id` (UUID), `projectId` → `Project.id`, `status` (defaults to `NOT_STARTED`, set to `QUEUED` on `/deploy`), `logs[]`.
  - **`Log`**: `id` (UUID), `deploymentId` → `Deployment.id`, `log` (one log line), `createdAt`.

#### `api-server/prisma7.config.ts`
- Loads `.env` (`import "dotenv/config"`) and calls `defineConfig({ ... })` so Prisma 7 CLI commands (`npx prisma migrate deploy`, `npx prisma generate`) know where `schema.prisma`, `prisma/migrations`, and `process.env.DATABASE_URL` live.

#### `api-server/prismaClient.js`
- Creates a `PrismaPg` driver adapter with `connectionString: process.env.DATABASE_URL` (`@prisma/adapter-pg`).
- Stores the `PrismaClient({ adapter })` instance on `globalThis.prisma` in non-production environments so hot reloads never open extra database connection pools, and adds JSDoc `@type` for editor autocomplete.

---

### 2. Authentication Middleware (`api-server/middleware/auth.js`)

#### `requireAuth(req, res, next)`
1. Checks `req.headers.authorization` for a `"Bearer <token>"` header, falling back from `req.cookies?.token` (set by OAuth login).
   - Exact priority in code: `const token = req.cookies?.token || bearer;`
2. If no token is present, returns `401` (`{ error: "unauthorized: missing token" }`).
3. Verifies the token with `jwt.verify(token, process.env.JWT_SECRET)`.
4. Attaches the decoded payload (`{ userId, email, iat, exp }`) to `req.user` and calls `next()`; if invalid/expired, returns `401` (`{ error: "unauthorized: invalid token" }`).

---

### 3. OAuth & Session Routes (`api-server/routes/auth.js`)

Mounted at `/auth` in `index.js`. Uses `API_BASE_URL = process.env.API_BASE_URL || "http://localhost:9000"`.

#### Helper: `setOAuthStateCookie(res)`
- Generates 16 random bytes as hex (`crypto.randomBytes(16).toString("hex")`).
- Stores it in cookie `oauth_state` (`httpOnly: true`, `sameSite: "lax"`, `secure` in production, `maxAge: 10 minutes`) and returns `state`.
- **Why**: Prevents OAuth CSRF attacks by ensuring callbacks only come from the login flow started in the user's browser.

#### Helper: `issueSession(res, user)`
- Signs a 7-day JWT (`{ userId: user.id, email: user.email }`) with `process.env.JWT_SECRET`.
- Sets `token` cookie (`httpOnly: true` so JS cannot read it, `sameSite: "lax"`, `secure` in production, `maxAge: 7 days`).
- If `process.env.FRONTEND_URL` is configured, redirects the browser straight to `${FRONTEND_URL}/dashboard`; otherwise returns JSON `{ user, token }`.

#### GitHub OAuth Flow
- **`GET /auth/github`**: Calls `setOAuthStateCookie(res)` and redirects to `https://github.com/login/oauth/authorize` asking for `read:user user:email` scopes and callback `${API_BASE_URL}/auth/github/callback`.
- **`GET /auth/github/callback`**:
  1. Reads `{ code, state } = req.query` and `savedState = req.cookies?.oauth_state`, clears `oauth_state`, and rejects (`400`) if missing or `state !== savedState`.
  2. Exchanges `code` at `https://github.com/login/oauth/access_token` using `GITHUB_CLIENT_ID` & `GITHUB_CLIENT_SECRET`.
  3. Fetches `https://api.github.com/user/emails` with the access token and picks the primary verified email (or any verified email).
  4. Runs `prisma.user.upsert(...)` matching on `email`, saving `githubAccessToken`.
  5. Calls `issueSession(res, user)`.

#### Google OAuth Flow
- **`GET /auth/google`**: Sets `oauth_state` and redirects to `https://accounts.google.com/o/oauth2/v2/auth` with `scope: "openid email profile"`.
- **`GET /auth/google/callback`**:
  1. Validates `code` and `state === savedState`, clears `oauth_state`.
  2. Exchanges `code` at `https://oauth2.googleapis.com/token` (URL-encoded form body).
  3. Fetches `https://openidconnect.googleapis.com/v1/userinfo` and requires `profile.email && profile.email_verified`.
  4. Runs `prisma.user.upsert(...)` matching on `email`.
  5. Calls `issueSession(res, user)`.

#### Session Inspection & Sign Out
- **`GET /auth/me`** *(protected by `requireAuth`)*: Looks up `User` by `req.user.userId` and returns `{ id, email, hasGithubConnected, createdAt }` (never sends the raw `githubAccessToken` to the browser). Returns `404` if missing.
- **`POST /auth/logout`**: Clears the `token` cookie (`res.clearCookie("token")`) and returns `{ ok: true }`.

---

### 4. Core API, ECS Trigger & Log Pipeline (`api-server/index.js`)

#### Setup & Real-Time Servers (lines 1–59)
- **`dotenv.config()`** loads `.env` immediately at startup.
- **CORS**: Allows `process.env.FRONTEND_URL || "http://localhost:3000"` with `credentials: true` so the browser sends `httpOnly` cookies cross-origin (`3000` → `9000`).
- **`express.json()`** and **`cookieParser()`** parse JSON request bodies and `req.cookies`.
- **`subscriber = new Redis(process.env.REDIS_URL)`**: Upstash Redis client used solely for `psubscribe("logs:*")`.
- **`io = new Server({ cors: { origin: "*" } })` listening on `9001`**:
  - On client `"connection"`, listens for `"subscribe"` (`channel` = `logs:<subDomain>`), calls `socket.join(channel)` to add that browser tab to the Socket.IO room, and emits `Joined ${channel}`.
- **`ecsclient`**: AWS SDK v3 `ECSClient` configured for region `eu-north-1`, targeting cluster `builder-cluster` and task definition `builder-task`.

#### Route: `POST /project` *(protected by `requireAuth`, lines 61–83)*
- Validates `{ name, gitURL }` using `zod` (`400` if invalid).
- Generates a random URL-safe slug (`generateSlug()` from `random-word-slugs`, e.g., `brave-blue-fox`) as `subDomain`.
- Saves the `Project` tied to `req.user.userId` and returns `{ status: "success", data: { project } }`.

#### Route: `GET /projects` *(protected by `requireAuth`, lines 85–92)*
- Queries `prisma.project.findMany` where `userId: req.user.userId`, ordered newest first, including up to 5 recent `deployments` per project. Returns `{ projects }`.

#### Route: `GET /projects/:id` *(protected by `requireAuth`, lines 94–103)*
- Uses `findFirst({ where: { id: req.params.id, userId: req.user.userId } })` (ensuring users can only fetch their own projects) and includes the latest 10 `deployments`. Returns `404` if not found.

#### Route: `GET /deployments/:id/logs` *(protected by `requireAuth`, lines 105–114)*
- Fetches all `Log` rows for `deploymentId: req.params.id` **only if** `deployment.project.userId === req.user.userId`, ordered chronologically (`createdAt: "asc"`), returning `{ logs }`.

#### Route: `POST /deploy` *(protected by `requireAuth`, lines 116–194)*
1. Requires `projectId` in body (`400` if missing) and finds the project (`404` if not found).
2. **Duplicate-build guard**: Checks for any existing `Deployment` for that `projectId` whose status is `"QUEUED"` or `"IN_PROGRESS"`. If found, returns `409 Conflict` so two builds don't overwrite the same S3 folder simultaneously.
3. Creates a new `Deployment` record in Postgres with `status: "QUEUED"`.
4. Builds and sends a Fargate `RunTaskCommand`:
   - Uses `launchType: "FARGATE"`, `count: 1`, public IP `"ENABLED"` across 3 VPC subnets + security group so the container can pull from GitHub, reach Redis, and upload to S3.
   - Injects `containerOverrides` into container `"builder-image"` passing:
     `GIT_REPOSITORY_URL`, `PROJECT_ID` (`project.subDomain`), `DEPLOYMENT_ID`, `AWS_ACCESS_KEY`, `AWS_SECRET_ACCESS_KEY`, `REDIS_URL`.
5. Returns `{ status: "queued", data: { projectId, deploymentId, projectSlug, url: "http://<subDomain>.localhost:8000" } }`.

#### Function: `initRedisSubscribe()` (lines 196–240)
Runs once on server startup (`initRedisSubscribe()`):
1. Calls `subscriber.psubscribe("logs:*")` to listen to build channels for all projects (`logs:<subDomain>`).
2. On every `"pmessage"` (`pattern, channel, message`):
   - Parses `{ DEPLOYMENT_ID, log } = JSON.parse(message)`.
   - **Step 1 — Update `Deployment.status` first** (to prevent race conditions with the frontend):
     - `log === "Build started..."` → `IN_PROGRESS`
     - `log === "Done"` → `READY`
     - `log.startsWith("Build failed")` → `FAIL`
   - **Step 2 — Persist log line in Postgres**: Inserts into `prisma.log.create`, stripping null bytes (`log.replace(/\u0000/g, "")` because Postgres UTF-8 rejects `\0`), wrapped in its own `try/catch` so a log write failure never blocks status updates.
   - **Step 3 — Broadcast over Socket.IO**: Emits `io.to(channel).emit("message", message)` **last**, so any browser refreshing project status upon seeing `"Done"` always gets the updated `READY`/`FAIL` status from Postgres.

#### Startup: `app.listen(PORT, ...)` (line 242)
Starts the Express API server on port `9000`.
