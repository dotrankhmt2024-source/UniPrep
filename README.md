# UniPrep

**UniPrep – An Online Learning Platform.**

UniPrep is a learning platform whose long-term goal is *Learning Analytics and early warning*:
dashboards for learning behaviour and results, detection of learners at risk of falling behind,
and explainable interventions for teachers. The LMS itself (courses, lessons, materials, quizzes,
progress tracking) is the source of the behavioural data that feeds analytics. Lesson content is
text, slides and video — the platform is not tied to any particular subject.

> **Status: feature-complete for the course project (2026-12).** The LMS (accounts/RBAC, catalogue,
> enrolment, lessons and materials, quizzes with file submissions, notifications), the AI teaching
> assistant, the university course-outline catalogue and the analytics/early-warning loop (risk
> prediction → ASP-planned interventions → outcome tracking) all run against the real API. What is
> still missing is listed under [Roadmap](#roadmap) and [Known limitations](#known-limitations).
>
> **Live:** https://uniprep.pods.io.vn (Google Cloud Run, deployed from `main`).
> **API specification:** Swagger UI at https://uniprep.pods.io.vn/docs, OpenAPI JSON at
> https://uniprep.pods.io.vn/docs-json (YAML: `/docs-yaml`).

### Try it online

Open https://uniprep.pods.io.vn and sign in with one of these demo accounts (password `UniPrep@2026`):

| Role | Account | What to look at |
|---|---|---|
| Admin | `admin@uniprep.test` | User management: filters, role and status changes |
| Teacher (course owner) | `giangvien1@uniprep.test` | Course editor, quiz manager, **MATH101 → Phân tích** (early warning, interventions), prompt-driven notifications |
| Teacher (class `L01` only) | `giangvien2@uniprep.test` | Same pages, scoped to one class |
| Student | `hocvien@uniprep.test` | Catalogue, my courses, lessons, quizzes, **Trợ giảng AI** (try course GIT101), notifications |

The online database is a copy of the team's demo data (8 courses, 47 accounts, learning history),
so the analytics pages show real risk levels. Demo data may be reset at any time; do not enter
personal information.

### Feature overview

| Area | What exists |
|---|---|
| Learner | Course catalogue + university course outlines, enrolment, "My courses", lesson viewer (text/slides/video/PDF), quizzes (3 question types + file upload) with attempt history and feedback, AI-generated personal quizzes, notifications, profile |
| AI teaching assistant (`/tutor`) | DeepSeek (OpenAI-compatible) agent with tools over the course content, sessions + step trajectory stored in the DB, refuses off-topic questions |
| Teacher | Course list/editor (metadata, prerequisites, instructors, cohorts), chapter/lesson editor with TipTap and uploads, AI-drafted lesson content, quiz manager, grading/feedback |
| Analytics & early warning (`/teacher/courses/:id/analytics`) | Dashboard filtered per class, risk prediction with rules written in **ASP (clingo)** and thresholds calibrated on the public **OULAD** dataset, per-learner reasons and exceptions, transparency drawer, top-K selection under a teacher-capacity limit, ASP-chosen action per learner |
| Interventions | AI-drafted message (DeepSeek, template fallback), send → learner notification, re-run prediction, outcome evaluation ("improved"/…), prompt-driven bulk notifications whose recipients are selected by clingo (`PROMPT_TARGETING_RULES`, 7-day exception) and whose numbers are verified before sending |
| Admin | User management (filters, role and status changes) |

Method and evaluation of the risk model: [`docs/03-architecture/risk-asp-oulad.md`](docs/03-architecture/risk-asp-oulad.md)
and [`risk-evaluation-oulad.md`](docs/03-architecture/risk-evaluation-oulad.md) (generated, do not edit).

---

## Table of contents

- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Database workflow](#database-workflow)
- [Seed data](#seed-data)
- [API conventions](#api-conventions)
- [Frontend conventions](#frontend-conventions)
- [Routes](#routes)
- [Scripts](#scripts)
- [Tests](#tests)
- [CI/CD and deployment](#cicd-and-deployment)
- [Roadmap](#roadmap)
- [Known limitations](#known-limitations)

---

## Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite 6 | SPA, route-level code splitting via `React.lazy` |
| Styling | Tailwind CSS 4 + Ant Design 6 | Material 3 design tokens mapped onto antd's theme |
| Editor | TipTap 3 | Rich text editor used for lesson/announcement content |
| HTTP client | Axios | Thin wrapper in `frontend/src/config/query-method` — attaches the access token and retries once after a transparent refresh on `401` |
| Client state | Redux Toolkit + React context | Redux store holds the auth session; React context still owns the theme |
| Backend | NestJS 11 + TypeScript | Modular REST API, Swagger/OpenAPI docs |
| ORM / DB | TypeORM 0.3 + PostgreSQL 13+ | **`synchronize: false` everywhere** — the schema only changes through migrations (see [Database workflow](#database-workflow)) |
| Validation | `class-validator` / `class-transformer` | Global `ValidationPipe` with flattened error messages |
| Auth | Passport (`local` + `jwt`) + `@nestjs/jwt` | Access token 15 min, refresh token 7 days with rotation/revocation; `JwtAuthGuard` + `RolesGuard` registered globally |
| Password hashing | `bcryptjs` (cost 10) | Pure JS (no native build); used by the seed and by the auth module |
| Git hooks | husky + lint-staged (root `package.json`) | Lint/format only the staged files before each commit |
| Charts | Recharts | Analytics dashboard |
| Rule engine | `clingo-wasm` | ASP programs for risk rules, intervention planning and prompt targeting; every call has a time limit |
| LLM | DeepSeek (OpenAI-compatible API) | AI tutor, lesson/quiz generation, intervention drafts; optional, features degrade to "not configured" or templates without `DEEPSEEK_API_KEY` |
| Tests | Jest (backend unit + e2e), Playwright (`e2e/`) | See [Tests](#tests) |
| CI/CD | GitHub Actions + Google Cloud Run | CI on push/PR; push to `main` deploys to Cloud Run (see [CI/CD and deployment](#cicd-and-deployment)) |

Not present: Redis + BullMQ (jobs run in-process) and a separate FastAPI inference service
(`AI_SERVICE_URL` is only used when set; otherwise the backend calls DeepSeek directly).

---

## Repository layout

```
UniPrep/
├── package.json             root scripts + husky/lint-staged (NOT npm workspaces)
├── lint-staged.config.mjs   per-package lint/format commands for staged files
├── .husky/pre-commit        runs `npx lint-staged`
├── backend/                 NestJS API
│   ├── src/
│   │   ├── auth/            register/login/refresh/logout/password flows, Passport strategies,
│   │   │                    token service, auth DTOs, entities (refresh/reset tokens)
│   │   ├── user/            user service/controller/mapper (E1: profile by id + status change)
│   │   ├── course/          categories, courses, instructors, cohorts, prerequisites, enrolments
│   │   │                    (E3) + `CourseAccessService` (the single "who may see/change what" answer)
│   │   ├── lesson/          sections, lessons, materials (E3) — one visibility rule shared by
│   │   │                    "read a lesson" and "read its materials"
│   │   ├── storage/         global file-store service (E3): UUID filenames, MIME whitelist, no path
│   │   │                    traversal
│   │   ├── common/          response envelope, exception filter, base entity, union types,
│   │   │                    guards (@Public/@Roles/@OwnResource), pipes, validators, transformers
│   │   ├── config/          Swagger config shared by `main.ts` and the OpenAPI export script
│   │   ├── database/        data-source.ts (TypeORM CLI) + migrations/ + seeds/
│   │   ├── health/          GET /api/health (pings the database)
│   │   ├── exercise/        quizzes, questions, attempts, grading, submission files
│   │   ├── learning-activity/  writes `learning_events` (lesson started/completed, quiz started/submitted)
│   │   ├── analytics/       dashboard, risk features/rules/engine (clingo), OULAD feature + calibration scripts
│   │   ├── intervention/    intervention drafts/sending/outcomes, prompt-driven notifications (ASP targeting)
│   │   ├── notification/    in-app notifications + deadline-reminder scheduler
│   │   ├── ai-gateway/      LLM drafting (DeepSeek, optional external AI service, template fallback)
│   │   ├── tutor/           AI teaching assistant (DeepSeek agent, tools, sessions)
│   │   ├── catalog/         read-only client for the university course-outline DB + skill graph
│   │   ├── catalog-learning/ open a catalogue course, AI-generated content and personal quizzes
│   │   ├── discussion/, admin/  entities only
│   │   ├── app.module.ts    config + TypeORM wiring, global guards, feature module imports
│   │   └── main.ts          global prefix, CORS, pipes, Swagger bootstrap
│   └── .env.example         copy to .env and fill in
├── frontend/                React SPA
│   ├── src/
│   │   ├── apis/            one folder per feature, wraps queryMethod
│   │   ├── components/      shared UI kit (see components/README.md)
│   │   ├── config/          axios wrapper (+ token refresh interceptor), antd theme, sidebar menu
│   │   ├── contexts/        theme provider + auth provider (hydrates the session)
│   │   ├── layouts/auth/    public shell for login/register/forgot/reset
│   │   ├── layouts/private/ Header + Sider + <Outlet /> (role-filtered menu)
│   │   ├── pages/           one folder per route (auth/* for the sign-in flow)
│   │   ├── routes/          createBrowserRouter route table + ProtectedRoute
│   │   ├── store/           Redux Toolkit store (auth slice) + typed hooks
│   │   ├── styles/          M3 tokens, scrollbar, table, editor CSS
│   │   ├── types/           shared domain types
│   │   └── utils/           lazy(), token storage helpers, `sanitizeHtml()` (DOMPurify)
│   ├── design/              static HTML mockups — reference only, never a component source
│   └── .env.example         copy to .env
├── e2e/                     Playwright end-to-end suite (own package, own `uniprep_e2e` DB)
├── docs/                    requirements, API/DB specs, architecture (risk model), plan
├── testing_guild.md         manual testing guide for testers
├── Dockerfile               production image (frontend + backend) for Cloud Run
└── .github/                 workflows (ci.yml, deploy.yml), issue/PR templates, labels.yml
```

---

## Prerequisites

- **Node.js 20+** (CI uses Node 24) and npm
- **PostgreSQL 13+** (the schema uses the built-in `gen_random_uuid()`), running locally, with an
  empty database created:

  ```sql
  CREATE DATABASE uniprep;
  ```


---

## Getting started

### 1. Git hooks (once per clone, from the repository root)

```bash
npm ci          # installs husky + lint-staged and registers the pre-commit hook
```

### 2. Backend

```bash
cd backend
cp .env.example .env      # Windows: copy .env.example .env
npm ci
npm run migration:run     # baseline schema + every later migration
npm run seed              # demo accounts, 2 courses, 28 lessons, quizzes, 30 learners + activity
npm run dev               # nest start --watch
```

The API listens on `http://localhost:3000`, Swagger UI is served at
`http://localhost:3000/docs`. Tables are **never** created by the ORM: `synchronize` is `false`
in every environment, so a fresh clone must run `npm run migration:run` at least once.

Other scripts: `npm run build`, `npm run prod` (runs `dist/main.js`), `npm run lint`
(ESLint with `--fix`), `npm run lint:ci` (same without `--fix`, exactly what CI runs).

Optional `.env` blocks (everything else works without them):

- `DEEPSEEK_*` — AI tutor, AI-generated content and intervention drafts. Empty key ⇒ the tutor page
  says it is not configured and drafts fall back to templates.
- `CATALOG_DB_*` — read-only connection to the university course-outline database. Empty host ⇒
  `/api/catalog/*` answers `503`. Ask the team for the credentials.
- `NOTIFICATION_*` — deadline-reminder scheduler (always off when `NODE_ENV=test`).

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # Windows: copy .env.example .env
npm ci
npm run dev
```

The app runs on `http://localhost:5173`. Vite proxies `/api` to `http://localhost:3000`, so
requests work both with the absolute URL in `.env.example` and with a relative `/api` base URL.

Opening `http://localhost:5173` while signed out redirects to `/login`. Sign in with one of the
seeded demo accounts (password = `SEED_DEMO_PASSWORD` in `backend/.env`, default `UniPrep@2026`):

| Account | Role |
|---|---|
| `hocvien@uniprep.test` | student |
| `giangvien1@uniprep.test`, `giangvien2@uniprep.test` | teacher |
| `admin@uniprep.test` | admin |

The session (access + refresh token + profile) is kept in `localStorage` under `uniprep.auth` and
restored on reload; an expired access token is refreshed in the background without kicking you out
of the page. `POST /api/auth/forgot-password` prints the one-time reset link to the backend log
(there is no mail module yet).

A step-by-step manual test guide lives in [`testing_guild.md`](testing_guild.md).

Other scripts: `npm run build` (`tsc -b && vite build`), `npm run lint`, `npm run preview`.

### 4. Verify

```bash
curl http://localhost:3000/api/health
# {"error":false,"data":{"status":"ok","uptimeSeconds":12.3,"timestamp":"...","database":"up"},"message":"Thành công"}
```

A `database: "down"` value means the API process is up but the Postgres connection failed —
check the `DB_*` values in `backend/.env`.

---

## Database workflow

**The entities are the schema; migrations are the only way it changes.** `synchronize` is `false`
in `app.module.ts` and in `src/database/data-source.ts`, and CI fails if the two drift apart.

| Command | Effect |
|---|---|
| `npm run migration:run` | Apply every pending migration |
| `npm run migration:revert` | Roll back the last migration |
| `npm run migration:show` | List applied/pending migrations |
| `npm run migration:generate -- src/database/migrations/<Name>` | **Generate** a migration from the entity diff |
| `npm run schema:log` | Print the SQL needed to reconcile entities with the live DB — CI requires this to be empty |

Adding a column therefore means: edit the entity → run `migration:generate` → review the generated
file → commit both in the same PR. A few indexes cannot be expressed with TypeORM decorators
(`DESC`, expressions such as `lower(email)`/`COALESCE(...)`, GIN on `to_tsvector`); those live as a
clearly marked hand-written block at the end of `up()` in the baseline migration, and each one has
a matching `@Index('<name>', { synchronize: false })` placeholder plus its DDL in the entity that
owns it — change one, change the other.

Conventions: table/column names are `snake_case` English, TypeScript fields are camelCase and
**every `@Column` declares `name`** (there is no `SnakeNamingStrategy`). Enum-like values are
TypeScript union types in `src/common/types/`, never `enum`.

---

## Seed data

`npm run seed` fills a freshly migrated database with data that a dashboard, an RBAC test or the
risk model can use. It is **idempotent**: every id is derived from a natural key
(`src/database/seeds/seed-random.ts`), so re-running updates rows instead of duplicating them.

| Content | Amount |
|---|---|
| Accounts | admin, 2 teachers, 1 demo student + 30 virtual learners (`sv0001@example.test` …) |
| Catalogue | 3 categories, 2 published courses (MATH101 "Giải tích 1", PHY101 "Vật lý đại cương") |
| Content | 7 sections, 28 lessons, 33 materials, 2 quizzes (10 questions / 40 options) |
| Classes & assignments (E3) | 4 cohorts (each course has `L01`/`L02`; `MATH101` L01 has 16 members including the demo student) and 4 `course_instructors` rows: one `owner` per course plus the other teacher as `co_instructor` **scoped to `L01`** — the fixture a per-class data scope (E8) needs |
| Learning | 46 enrollments (each with a `cohort_id`), 324 lesson-progress rows, ~1 170 learning events over 8 weeks, 15 graded submissions |
| Analytics/AI | 1 rule-based `model_version` and 1 global `alert_settings` row |

- Demo password comes from `SEED_DEMO_PASSWORD` in `backend/.env` (never hard-coded); the demo
  accounts are `admin@uniprep.test`, `giangvien1@uniprep.test`, `giangvien2@uniprep.test`,
  `hocvien@uniprep.test`.
- The random values are reproducible: `npm run seed -- --seed=123` (or `SEED_RANDOM_SEED` in
  `.env`) produces the same dataset. Timestamps are anchored to *now* on purpose so the dashboard
  always has recent activity.
- The script refuses to run when `NODE_ENV=production`.
- `risk_predictions` are **not** seeded by hand — they come out of the prediction pipeline
  ("Chạy lại dự đoán" on the analytics page, `POST /api/analytics/courses/:courseId/risks/run`).
- Seeded lessons have no due date, so the "missed work" signal stays off until a teacher sets
  `due_at` on some lessons.

---

## API conventions

**Base path:** every route is prefixed with `/api` (`app.setGlobalPrefix('api')`).

**Response envelope:** every response — success or failure — has the same shape, produced by
`TransformResponseInterceptor` and `AllExceptionsFilter`:

```jsonc
// success
{ "error": false, "data": { /* payload */ }, "message": "Thành công" }

// failure
{ "error": true, "data": null, "message": "Không tìm thấy khoá học với ID ..." }
```

Failures keep their HTTP status code, but the body always carries a human-readable Vietnamese
`message`; the filter substitutes a sensible default when the exception has no message of its own.

**Validation:** a global `ValidationPipe` runs with `transform` and `whitelist` (unknown fields are
stripped). Validation errors are flattened to `"<field path>: <constraint message>"` strings, so a
DTO nested error surfaces as `profile.address: address should not be empty`.

**Authentication:** every route requires `Authorization: Bearer <accessToken>` unless it is marked
`@Public()`. Public routes are exactly: `GET /api`, `GET /api/health`, `POST /api/auth/register`,
`POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/forgot-password`,
`POST /api/auth/reset-password`, and `GET /api/submission-files/:id/view` — the last one because
`<a target="_blank">` cannot send an `Authorization` header, so it carries a short-lived HMAC token in
`?token=` (scoped to one file, minted only after the normal permission check).

| Aspect | Behaviour |
|---|---|
| Access token | JWT (HS256, `JWT_SECRET`), 15 min (`JWT_ACCESS_TTL`), claims `sub`/`email`/`role`/`type='access'` |
| Refresh token | JWT as well, 7 days (`JWT_REFRESH_TTL`), claims `sub`/`familyId`/`jti`/`type='refresh'`; only a SHA-256 hash is stored in `refresh_tokens` |
| Rotation | `POST /api/auth/refresh` revokes the presented token and issues a new pair; replaying a **rotated** token returns `401` and revokes every session of that user |
| Logout | `POST /api/auth/logout` revokes the given refresh token, or **all** sessions when none is sent; idempotent |
| Roles | `@Roles('admin')` etc. — `RolesGuard` runs globally; a wrong role is `403` |
| Ownership | `@OwnResource('id')` + `OwnershipGuard` reject reading another user's data with `403` (anti-IDOR) |
| Account status | `pending`/`active`/`suspended`/`disabled` plus a 15-minute temporary lock after 10 failed logins; the reason is returned as a specific Vietnamese `403` message |
| Password policy | 8–16 chars with upper, lower, digit and special character — identical regex/messages on both sides (`PasswordInput.tsx` ↔ `@IsStrongPassword()`) |
| Password reset | One-time token in `password_reset_tokens` (30 min, `PASSWORD_RESET_TTL`); in dev the link is written to the server log (`MailService`) |
| Wrong current password | `POST /api/auth/change-password` answers **`400`** (not `401`): the caller is authenticated, only the body is wrong — and a `401` would make the frontend interceptor rotate the refresh token for nothing |

**User endpoints (E2, 2026-10-03):**

| Route | Access | Behaviour |
|---|---|---|
| `GET /api/users/me` | any signed-in role | full profile — the 8 auth fields plus `phone`/`major`/`bio`/`studentCode`/`dateOfBirth` |
| `PATCH /api/users/me` | any signed-in role | writes only `fullName` (2–255), `phone` (`^(?:\+84\|0)\d{9}$`), `major` (≤255) and `bio` (≤1000); `role`/`status`/`email` are dropped by the global `whitelist`, so privilege escalation through the profile endpoint is impossible by construction; sending `null` clears a field |
| `GET /api/users` | `admin` | `page`/`take`/`search`/`role`/`status`/`sortBy`/`order`; `take` is capped at 100 and `sortBy` is a closed list because the value goes into `ORDER BY`; a stable `id` tiebreaker keeps paging consistent; soft-deleted users never appear |
| `GET /api/users/:id` | self or `admin` | the anti-IDOR sample resource (`OwnershipGuard` + `@OwnResource('id')`) |
| `PATCH /api/users/:id/status` | `admin` | `pending`/`active`/`suspended`/`disabled`; leaving `active` revokes every session at once; an admin cannot lock themselves |
| `PATCH /api/users/:id/role` | `admin` | an admin cannot demote themselves; a genuine role change revokes every refresh token, while authorisation itself is immediate because `JwtStrategy` re-reads the role from the database instead of trusting the token claim |

Shared pagination lives in `backend/src/common/dto/pagination-query.dto.ts` +
`page-meta.dto.ts` (`PageMetaDto` matches the frontend type of the same name one-to-one).

**Course & content endpoints (E3, 2026-10-03):**

| Route | Access | Behaviour |
|---|---|---|
| `GET /api/categories` | any signed-in role | `page`/`take`/`search` (name or slug)/`sortBy`; each item carries `courseCount` |
| `POST/PATCH/DELETE /api/categories[/:id]` | `admin` | `slug` is generated from `name` when omitted (Vietnamese diacritics are stripped); duplicate name/slug → `409`; deleting a category that still has courses → `409` |
| `GET /api/courses` | any signed-in role | server-side search/filter/sort/paging. Scope is applied **before** the client filters: a student sees only `published` + not `private`, a teacher additionally sees their own drafts and the courses they are assigned to, an admin sees everything. `sortBy=enrolledCount` orders by a correlated subquery; `meta.itemCount` is the **total** match count (the E2 trap, re-tested here) |
| `POST /api/courses` | `teacher`, `admin` | a teacher always owns the course they create (`ownerId` in the body is ignored); an admin **must** send `ownerId` of an active teacher, otherwise `400`. The matching `course_instructors` row (`role_in_course = 'owner'`) is created in the same transaction |
| `GET /api/courses/:id` | any signed-in role | detail + `prerequisites` + `instructors` + `myEnrollment` + `eligibility` (only for `student` — teachers do not enrol). A non-published course gives `403` to everyone who is not the owner/instructor/admin. It deliberately does **not** embed `sections`: the frontend makes a second call so `CourseModule` and `LessonModule` stay independent |
| `PATCH/DELETE /api/courses/:id` | owner, assigned instructor, `admin` | only the keys actually sent are written; `DELETE` is a soft delete and answers `409` when the course already has enrolments |
| `PATCH /api/courses/:id/publish` `/unpublish` | owner, assigned instructor, `admin` | publishing needs at least one lesson (`400` otherwise) and can optionally publish every chapter/lesson; unpublishing returns the course to `draft` but **keeps** `published_at` and leaves enrolments untouched |
| `GET|POST /api/courses/:id/instructors`, `DELETE /api/courses/:id/instructors/:userId` | read: any signed-in role · write: owner/assigned/`admin` | assigning a non-teacher → `400`, a duplicate assignment → `409`; the owner's own row cannot be removed (`400`) — change the owner instead |
| `GET|POST /api/courses/:id/cohorts`, `PATCH|DELETE /api/cohorts/:id` | as above | class/group per course with a member count; duplicate `class_code` inside one course → `409`; deleting a cohort keeps its enrolments (`ON DELETE SET NULL`). This is the table E2-T3 deferred |
| `PUT /api/courses/:id/prerequisites` | owner, assigned instructor, `admin` | replaces the whole list; self-reference and unknown ids → `400` |
| `GET /api/courses/:courseId/sections`, `POST` · `GET|PATCH|DELETE /api/sections/:id` · `PATCH …/sections/reorder` | read: any signed-in role · write: owner/assigned/`admin` | a student only ever sees published lessons; a chapter that already has progress or submissions cannot be deleted (`409`); `reorder` takes the **full** list with `orderIndex` contiguous from 1 |
| `GET /api/courses/:courseId/lessons`, `POST /api/sections/:sectionId/lessons` · `GET|PATCH|DELETE /api/lessons/:id` · `…/lessons/reorder` · `PATCH /api/lessons/:id/publish|hide` | read: any signed-in role · write: owner/assigned/`admin` | reading a lesson requires, for a student, all three of: published + non-private course, published lesson, and an `active`/`completed` enrolment (`403` otherwise). Deleting a lesson is a **soft** delete that renumbers the remaining lessons of the course; it is refused (`409`) when the lesson already has submissions or progress. Lesson order is course-wide (the unique index is `(course_id, order_index)`), so per-chapter reordering keeps the other chapters in place |
| `POST|GET /api/lessons/:id/materials`, `DELETE /api/materials/:id` | read: same rule as the lesson · write: owner/assigned/`admin` | `multipart/form-data` with field `file`; the MIME type decides `materialType`; wrong type → `415`, over `MAX_UPLOAD_SIZE_MB` → `413`, no file → `400`; the client filename never reaches the path (the stored name is a UUID + extension) |
| `POST /api/enrollments` | `student`, `admin` | the minimal slice pulled forward from E4-T1 so the register button is real: prerequisites (`400`), closed/full course (`400`), duplicate (`409`), and re-opening an enrolment that was `dropped` |

**Full-text search index (`idx_courses_search_tsv`) exists but is unused by the API** — the catalog
uses `LOWER(...) LIKE`, i.e. no index-friendly full-text search yet. It is listed as a known limitation.

**Later modules** (full contract in Swagger at `/docs`):

| Prefix | Module | Main routes |
|---|---|---|
| `/api/enrollments`, `/api/courses/...` | course / lesson | my courses, cancel/re-enrol, lesson progress |
| `/api/quizzes`, `/api/submissions`, `/api/submission-files` | exercise | quiz CRUD + publish, questions, attempts, submissions with files, review and teacher feedback |
| `/api/analytics` | analytics | `courses/:courseId/dashboard`, `…/risks` (filter by `cohortId`), `…/risks/run`, `…/students/:userId`, `risk-model` |
| `/api/interventions` | intervention | `courses/:courseId/interventions[/draft]`, `run-prompt` |
| `/api/notifications` | notification | list, `:id/read`, `read-all`, `broadcast` |
| `/api/tutor` | tutor | `status`, `sessions`, `messages` |
| `/api/catalog`, `/api/catalog/learning` | catalog, catalog-learning | course outlines, versions, skill graph, open a catalogue course, personal quizzes |

The reference `student` CRUD module was removed together with its legacy `students` table — the
real schema uses `users` + `enrollments`.

**OpenAPI export:** `npm run openapi:export` (in `backend/`) writes `backend/openapi.json` from the
running application and the same `DocumentBuilder` configuration that serves Swagger UI. It needs
Postgres to be running because it boots the real `AppModule`. Commit the file together with any
endpoint change so the diff shows what the API contract did.

---

## Frontend conventions

Read **`frontend/src/components/README.md` before writing any page.** The short version:

1. **Data flow is always `apis/<feature>` → `types/<feature>` → `pages/<feature>`.**
2. **Never copy HTML out of `frontend/design/*.html`.** Those files are layout/colour mockups,
   not a component source.
3. **Never hand-write `<button>`, `<table>`, `<label>` + `<input>`, or status pills.** Use
   `ISolidBtn` / `IOutLinedBtn` / `IconBtn`, `ITable`, antd `<Form>` + `FormItem`, and `Badge`.
   Errors are rendered with `ErrorBadge`.
4. **Pages render content only.** The header, sidebar and `<Outlet />` belong to
   `layouts/private`. To add a nav entry, edit `config/sider-options/index.tsx` — it is the single
   source of truth for navigation.
5. **Theming is centralised.** Material 3 tokens live in `styles/theme.css` (`@theme { ... }`) and
   the antd theme in `config/antd-theme/index.ts`, loaded once in `App.tsx`. Class names such as
   `bg-surface-container-lowest`, `text-on-surface-variant`, `p-gutter` come from those tokens.
6. **Sessions live in Redux + `localStorage`, never in a component.** Read the session through
   `useAuth()` (`contexts/auth-context`) and let the axios wrapper attach the token — pages must not
   touch `localStorage` or build `Authorization` headers themselves. Every API error goes through
   `getApiErrorMessage(error)` so the Vietnamese `message` from the envelope is shown as-is.
7. **A route that only some roles may open wraps its children in
   `<ProtectedRoute allowedRoles={[...]} />`** and its menu entry declares the same `roles` in
   `config/sider-options`. The guard is UX only — the backend guard remains the real check.

Formatting: `.prettierrc` (tabs, single quotes, trailing commas) applies to the frontend too, and
the pre-commit hook runs `eslint --fix` + `prettier --write` on staged files.

---

## Routes

| Path | Page | Access | Data source |
|---|---|---|---|
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth pages (`layouts/auth`, single column) | Public | `apis/auth` |
| `/` | Course catalog (search, category/level/status filters, sorting, server pagination) + university course outlines | Any signed-in role | `apis/course` + `apis/category` + `apis/catalog-learning` |
| `/my-courses` | Enrolled courses with progress | `student` | `apis/enrollment` |
| `/courses/:courseId` | Course detail: syllabus (chapters → lessons), prerequisites, eligibility and the real register button | Any signed-in role | `apis/course` + `apis/lesson` + `apis/enrollment` |
| `/courses/:courseId/learn[/:lessonId]` | Lesson viewer: chapter outline, sanitized TipTap body, materials (video/PDF/links), previous/next | Any signed-in role (a student must be enrolled and the lesson published) | `apis/lesson` + `apis/material` |
| `/courses/:courseId/quizzes`, `/quizzes/:quizId` | Course quizzes, personal AI quizzes, taking a quiz, attempt history, results | Any signed-in role | `apis/assessment` + `apis/catalog-learning` |
| `/tutor` | AI teaching assistant | Any signed-in role | `apis/tutor` |
| `/teacher/courses` | Teacher's course list: create, publish/unpublish, delete | `teacher`, `admin` | `apis/course` + `apis/category` |
| `/teacher/courses/:courseId` | Course editor — tabs for metadata, prerequisites, instructors, cohorts, content editor (chapters/lessons, TipTap body, material upload) and prompt-driven notifications | `teacher`, `admin` | `apis/course` + `apis/lesson` + `apis/material` + `apis/intervention` |
| `/teacher/courses/:courseId/quizzes` | Quiz manager and grading | `teacher`, `admin` | `apis/assessment` |
| `/teacher/courses/:courseId/analytics` | Analytics dashboard, early warning, interventions | `teacher`, `admin` | `apis/analytics` + `apis/intervention` |
| `/profile` | My profile (view, edit, change password) | Any signed-in role | `apis/user` |
| `/admin/users` | User management (`ITable` + filters + pagination) | `admin` only (route guard **and** backend `RolesGuard`) | `apis/user` |
| `*` | Not found | Any signed-in role | — |

Any other path while signed out redirects to `/login?redirect=<original path>`, and the original path
is restored after a successful sign-in.

---

## Scripts

Root `package.json` (convenience wrappers; backend and frontend stay independent packages):

| Script | Effect |
|---|---|
| `npm run lint` | `eslint --fix` in backend, then `eslint` in frontend |
| `npm run lint:ci` | Same but without `--fix` in the backend — run this before opening a PR |
| `npm run build` | `nest build` in backend, then `tsc -b && vite build` in frontend |

Backend-only scripts of note: `lint:ci`, `typeorm`, `migration:generate/run/revert/show`,
`schema:log`, `seed`, `openapi:export`, `test`, `test:e2e`, and the OULAD pipeline:
`oulad:features` (build features from the raw OULAD CSVs) → `oulad:calibrate` (fit thresholds/weights,
write `src/analytics/risk/risk-calibration.json` and the evaluation report).

---

## Tests

| Suite | Command | Notes |
|---|---|---|
| Backend unit | `cd backend && npm test` | Jest; the ASP specs spawn real clingo |
| Backend e2e | `cd backend && npm run test:e2e` | `backend/test/*.e2e-spec.ts` (enrolment, assessment, submission files) |
| Browser e2e | `cd e2e && npm ci && npm test` | Playwright, 5 scenario files (account/catalogue, learning, authoring, early warning, intervention loop). Runs against a separate database (`E2E_DB_NAME`, default `uniprep_e2e`; the name must end in `_e2e` because the suite truncates it). Start the backend pointed at that DB and the frontend yourself first. Tests tagged `@llm` call DeepSeek and only run with `npm run test:llm` |

---

## CI/CD and deployment

**CI** (`.github/workflows/ci.yml`) runs on pushes and pull requests to `develop`, `main` and
`Thien_dev`, with a concurrency group that cancels superseded runs. Three jobs, each on Node 24:

| Job | Steps |
|---|---|
| Frontend | `npm ci` → `npm run lint` → `npm run build` |
| Backend | `npm ci` → `npx eslint "src/**/*.ts"` → `npm run build` |
| Migrations | `npm ci` → `migration:run` → revert every migration → `migration:run` again → fail if `schema:log` is not empty (entity/migration drift) |

> The backend CI step deliberately calls `npx eslint` directly instead of `npm run lint`: that
> script passes `--fix`, and CI must **report** problems rather than silently fix them. Run
> `npm run lint:ci` locally to match it.

The migrations job uses a `postgres:17` service container, so it never touches the real dev
database.

**Deploy** (`.github/workflows/deploy.yml`) runs on pushes to `main` (except docs/e2e-only changes)
or manually via `workflow_dispatch`. Production is **Google Cloud Run**, service `uniprep` in
`asia-southeast1`, public at **https://uniprep.pods.io.vn**:

1. GitHub Actions signs in to GCP with Workload Identity Federation (provider `github-uniprep`,
   trusts only this repository's `main` branch; no key or secret is stored in GitHub),
2. builds the root `Dockerfile` (frontend `dist` + backend `dist` in one Node 24 image) and pushes it
   to Artifact Registry, tagged with the commit SHA,
3. `gcloud run deploy --image …` replaces only the image, so env vars, secrets and volumes set on
   the service are kept,
4. polls `/api/health` until the new revision answers.

How production is wired:

| Piece | Value |
|---|---|
| Process | One container: NestJS serves the API under `/api` **and** the built frontend (`FRONTEND_DIST`, SPA fallback to `index.html`) |
| Database | Supabase Postgres (session pooler, `DB_SSL=true`), dedicated role `uniprep_app` whose `search_path` is the schema `uniprep` |
| Migrations | Applied automatically at container start (`DB_MIGRATIONS_RUN=true`) |
| Secrets | GCP Secret Manager: `uniprep-db-password`, `uniprep-jwt-secret`, `uniprep-deepseek-api-key`, `uniprep-catalog-db-password` |
| Uploads | Cloud Storage bucket `uniprep-uploads-plucky-paratext-517215-m1` mounted at `/app/uploads` (Cloud Run volume) |
| Scale | `min-instances=0` (cold start of a few seconds), `max-instances=1` (in-process scheduler and clingo queue assume a single instance) |
| Upload limit | `MAX_UPLOAD_SIZE_MB=30`: Cloud Run rejects request bodies above 32 MiB |

Changing an env var or secret is done on the service, not in the workflow, e.g.
`gcloud run services update uniprep --region asia-southeast1 --update-env-vars KEY=value`.
Logs: `gcloud run services logs read uniprep --region asia-southeast1 --limit 50`.

---

## Roadmap

Ticked items are done; unticked ones are not in the codebase.

- [x] **Migrations & seed** — `synchronize: false`, baseline migration for the 25 core tables,
      idempotent seed, CI drift check.
- [x] **Git hooks & CI lint** — husky + lint-staged, `lint:ci`, lint steps in CI.
- [x] **Auth & RBAC** — `AuthModule`/`UserModule`, JWT access + refresh with rotation, Passport
      `local`/`jwt` strategies, global `JwtAuthGuard` + `RolesGuard`, anti-IDOR `OwnershipGuard`,
      account status management, forgot/reset/change password.
- [x] **Client state store** — Redux Toolkit store (`src/store/`) holds the session; `AuthProvider`
      hydrates it from `localStorage` and the axios interceptor refreshes tokens transparently.
- [x] **Course domain** — `CourseModule` (categories, courses, `course_instructors`, `cohorts`,
      `course_prerequisites`, minimal enrolment) and `LessonModule` (sections, lessons, materials +
      local-disk upload), with a single `CourseAccessService` answering "who may see/change what".
      `frontend/src/mocks/course.ts` is **deleted**: the catalog, course detail, lesson viewer and the
      teacher authoring area all read the API.
- [x] **Enrolment, progress, quizzes & submissions** — my courses, lesson progress, quiz authoring,
      attempts, file submissions, grading and feedback.
- [x] **Learning activity** — `learning_events` written by lesson and quiz actions (best-effort).
- [x] **Analytics & early warning** — dashboard, ASP risk rules calibrated on OULAD, explanations,
      capacity-limited planning, per-class filtering.
- [x] **Explainability & interventions** — reasons/exceptions per learner, AI-drafted interventions,
      outcome evaluation, prompt-driven notifications with clingo targeting.
- [x] **Notifications** — in-app notifications, risk alerts for teachers and learners, deadline reminders.
- [x] **AI tutor & catalogue** — DeepSeek tutor, university course outlines, AI-generated content and quizzes.
- [x] **Tests** — Jest unit/e2e on the backend, Playwright suite in `e2e/`.
- [ ] **Queue** — Redis + BullMQ so NestJS never blocks on a heavy job.
- [ ] **Separate AI service** — independent FastAPI inference service.
- [ ] **Email** — real mail delivery (reset links and alerts are in-app/log only).
- [ ] **Test job in CI** — CI lints, builds and checks migrations but does not run the test suites.

---

## Known limitations

- Every endpoint except the public list above requires a token; authorization is enforced in the
  services/guards, not only in the UI.
- The test suites run locally only; CI has no `test` job.
- In the prompt-driven notification tab, criteria are extracted from the prompt by keyword matching
  (not by the LLM), and its "days inactive" figure comes from a separate collector, so it can differ
  slightly from the early-warning value computed from `learning_events`.
- IP-based rate limiting (`429`) is not implemented — only the per-account login lockout is; the IP
  part is deferred to E13-T4.
- The dev password-reset email is a server log line, not a real email (no mail module yet).
- Uploaded files live under `UPLOAD_DIR` (default `./uploads`, gitignored); in production that path
  is a Cloud Storage bucket mounted into the container. Only the `lessons/` subtree is served
  statically at `/uploads/lessons/**`, because `UPLOAD_DIR/submissions/` holds learners' personal work
  and must never be reachable without an authorization check. `fileUrl` is built from
  `PUBLIC_BASE_URL`.
- Submission files are served through authenticated endpoints only: `GET /api/submission-files/:id/download`
  (Bearer) and `GET /api/submission-files/:id/view?token=…` (short-lived HMAC token in the URL, so the
  browser can render PDFs inline). The view token cannot be revoked — it simply expires after 15
  minutes, which is the leak window if a URL escapes.
- Lesson HTML is stored verbatim and sanitized **in the browser** at render time (`utils/html.ts`,
  DOMPurify with an allowlist). Server-side sanitization on write is the hardening step if content
  ever becomes author-supplied by untrusted roles.
- Catalog search uses `LOWER(...) LIKE`; the `idx_courses_search_tsv` GIN index exists in the
  database but no query uses it yet, so search does not scale past a few thousand courses.
- User management covers list/filter/pagination, role change and status change only. `POST /api/users`,
  `PATCH|DELETE /api/users/:id` and the avatar routes are still specification-only, and the profile
  payload has no `summary` block yet (it needs `enrollments`/`submissions` from E4/E5).
- A co-instructor assigned to one class still has content rights over the whole course, which is
  deliberate: chapters and lessons do not belong to a class. The analytics pages filter learner data
  by class (`cohortId`).
- Long-running work (risk runs, LLM calls) runs inside the API process; there is no job queue.
- UI copy and API messages are in Vietnamese. Code comments are mixed: older files use Vietnamese,
  newer ones English. This README is English; `frontend/src/components/README.md` is Vietnamese.
