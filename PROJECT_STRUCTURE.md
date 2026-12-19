# ExamPrep — Architecture & Build Plan

This file tracks the intended structure so each step slots into the right place.
Folders already exist in the repo; files inside them are added step by step.

## Stack
Next.js 14 (App Router) · TypeScript · Tailwind CSS · shadcn/ui · MongoDB · Mongoose · NextAuth.js

## Route map

```
src/app/
├─ (auth)/                      # public, unauthenticated
│  ├─ login/
│  ├─ register/
│  ├─ forgot-password/
│  ├─ reset-password/
│  └─ access/                    redeem a one-time, department-scoped guest code
├─ (student)/                   # department-scoped STUDENT/DEPARTMENT_ADMIN; guests are limited
│  ├─ dashboard/                 overview: progress, best/avg score, resume
│  ├─ subjects/                  browse published+active subjects
│  ├─ subjects/[slug]/           subject detail -> "Start Exam" / "Retake"
│  ├─ results/[attemptId]/       score + full review + mistake filter
│  ├─ history/                   all past attempts, trend chart
│  └─ profile/                   edit profile, change password
├─ exam/[attemptId]/            # CBT runner — deliberately OUTSIDE (student) so it
│                               #   renders its own focused chrome with no sidebar
├─ (admin)/admin/                ADMIN; department admins enter with scoped content access
│  ├─ dashboard/                 KPIs: users, attempts, subjects
│  ├─ subjects/  , /[id]/        CRUD, publish/activate toggle, multi-department assignment
│  ├─ subjects/[id]/questions/   question + option CRUD, CSV import
│  ├─ topics/                    topic/category CRUD
│  ├─ home/                      landing-page CMS: copy, sections, ordering, SEO
│  ├─ access/                    departments, access codes, department-admin provisioning
│  ├─ users/                     user list, department, role, and activation management
│  ├─ attempts/                  browse all attempts
│  └─ analytics/                 subject stats, score distributions
└─ api/
   ├─ auth/[...nextauth]         NextAuth credentials provider
   ├─ auth/register              department-scoped student self-registration
   ├─ auth/forgot-password       issues reset token + email
   ├─ auth/reset-password        consumes token, sets new password
   ├─ departments                public list of active departments for registration
   ├─ subjects, /[slug]          published+active subjects scoped to the signed-in department
   ├─ attempts                   POST: start or resume an attempt
   ├─ attempts/[id]              GET: runner state (no answer key)
   ├─ attempts/[id]/answers      PUT: autosave one question's selection
   ├─ attempts/[id]/flags        PUT: flag / unflag a question
   ├─ attempts/[id]/submit       POST: server-side grading, result frozen
   ├─ user/profile, /progress    profile update, dashboard stats
   ├─ guest/access               POST: check a one-time department code (public)
   ├─ admin/departments          create/list departments; issue/revoke codes; create scoped admins
   ├─ admin/home                 GET/PATCH landing-page settings (partial, strict)
   ├─ admin/home/blocks          POST create, PATCH reorder one section
   ├─ admin/home/blocks/[id]     PATCH / DELETE a single block
   └─ admin/...                  admin-only CRUD + CSV import + analytics
```

## Server-side modules
```
src/server/
├─ services/       # business logic
│  ├─ attempts.ts   attempt lifecycle: start/resume, expiry, autosave, flags, runner state
│  ├─ grading.ts    server-side marking + UserProgress recalculation
│  ├─ results.ts    submitted-attempt review payload (answer key lives here, not earlier)
│  ├─ progress.ts   student dashboard + history reads (session-scoped)
│  ├─ subjects.ts   slug uniqueness, active-question counting
│  ├─ questions.ts  option reconciliation
│  ├─ home.ts       landing-page content: defaults, live stat metrics, settings upsert
│  ├─ guest-access.ts  secure code generation and expired-guest retention
│  ├─ department-access.ts departments, single-use codes, redemption, session checks
│  ├─ analytics.ts  admin statistics
│  ├─ cascade.ts    manual delete cascades — MongoDB has no ON DELETE
│  ├─ counts.ts     related-document counts (replaces Prisma's `_count`)
│  └─ audit.ts      non-throwing AuditLog writer
└─ validators/      # zod schemas shared by API routes + forms
src/models/
└─ index.ts         # Mongoose schemas + model registration (the schema of record)
src/types/
└─ models.ts        # hand-written document types + enum unions
src/lib/
├─ mongoose.ts      # cached connection, withDb(), duplicate-key test
├─ serialize.ts     # _id → id normalisation for lean reads and aggregates
├─ auth.ts          # NextAuth config (credentials provider, session callbacks)
├─ rbac.ts          # requireUser/requireAccount/requireAdmin (+ API equivalents)
├─ home-icons.ts    # allow-listed Lucide icons for landing-page blocks
└─ utils.ts         # cn() and small helpers
src/middleware.ts     # route protection — MUST be under src/, see the constraints below
scripts/               # standalone tsx entry points (not part of the Next.js build)
├─ env.ts            loads .env via @next/env — import first in every script here
├─ seed.ts           re-runnable demo data; grades attempts through the real service
├─ reset.ts          drops every collection and reseeds; refuses non-local URIs
└─ indexes.ts        syncIndexes() across all models, then lists what exists
```

## UI layer
```
src/components/
├─ ui/              # shadcn/ui primitives (button, card, dialog, table, form, …)
│                   #   plus project-level additions: empty-state, stat-card
├─ layout/          # app shell: sidebar, topbar, user menu, mobile nav, page header
│  ├─ app-shell.tsx     sidebar + sticky topbar frame (student & admin)
│  ├─ nav-items.ts      nav definitions + active-route matching
│  ├─ sidebar-nav.tsx   nav list, shared by desktop sidebar and mobile sheet
│  ├─ mobile-nav.tsx    hamburger + slide-out sheet below `lg`
│  ├─ user-menu.tsx     avatar dropdown: profile, admin/student switch, log out
│  ├─ page-header.tsx   title + description + actions row
│  ├─ guest-session-notice.tsx  standing "you're a guest, Nh left" banner
│  └─ page-skeleton.tsx group-level loading.tsx placeholder
├─ auth/            # profile + password forms, sign-out control
├─ home/            # public landing page, all copy read from the database
│  ├─ home-header.tsx            sticky nav with the editable wordmark
│  ├─ home-hero.tsx              badge, headline, sub-heading, one or two buttons
│  ├─ home-stats.tsx             figures band; values already resolved by the service
│  ├─ home-features.tsx          feature card grid
│  ├─ home-steps.tsx             numbered how-it-works row
│  ├─ home-faq.tsx               <details> accordion — no client JS, crawlable collapsed
│  ├─ home-cta.tsx               closing call-to-action panel
│  ├─ home-footer.tsx            tagline + editable link list
│  ├─ home-guest-banner.tsx      "been given a code?" entry point
│  └─ section-heading.tsx        shared heading/sub-heading pair
├─ student/         # student-side surface
│  ├─ start-exam-button.tsx      starts/resumes an attempt, then routes to the runner
│  ├─ results-review.tsx         per-question review + mistake/flag filters
│  ├─ trend-chart.tsx            score-over-time, inline SVG + no client JS
│  └─ history-table.tsx          full attempt history with subject/outcome filters
├─ exam/            # CBT runner
│  ├─ exam-runner.tsx            the engine: selection, skip, flag, autosave, submit gate
│  ├─ exam-timer.tsx             server-anchored countdown, auto-submit at zero
│  └─ question-palette.tsx       numbered grid navigator + state legend
├─ admin/           # admin CRUD surface
│  ├─ subjects-manager.tsx       subject table + search + row actions
│  ├─ subject-form-dialog.tsx    create/edit subject
│  ├─ subject-detail-actions.tsx publish / activate / edit on the detail page
│  ├─ topic-manager.tsx          inline topic add / rename / delete
│  ├─ home-content-manager.tsx   tabbed landing-page editor (one tab per section)
│  ├─ home-settings-card.tsx     per-tab settings form: dirty tracking + partial PATCH
│  ├─ home-block-manager.tsx     one section's rows: add/edit/hide/reorder/delete
│  ├─ home-block-form-dialog.tsx per-kind block editor with icon picker
│  ├─ department-access-manager.tsx department setup and one-time code management
│  ├─ questions-manager.tsx      question list, filters, expandable options
│  ├─ question-form-dialog.tsx   question editor (type-aware option set)
│  ├─ csv-import-dialog.tsx      CSV upload, template download, row-error report
│  ├─ users-table.tsx            role + activation management, pagination
│  ├─ attempts-filters.tsx       subject/status/student/guest filters
│  ├─ score-distribution-chart.tsx  CSS-only histogram (no chart library)
│  └─ confirm-dialog.tsx         shared destructive-action gate
├─ theme-provider.tsx / theme-toggle.tsx   # next-themes, light/dark/system
└─ providers.tsx    # SessionProvider + ThemeProvider + Toaster
```

## Data-integrity rules enforced in the admin API
These protect the guarantee that past results stay reviewable forever:

- A subject's `slug` is generated once at creation and never regenerated, so student links keep resolving.
- Publishing is refused unless the subject has at least one **active** question.
- A subject with recorded attempts cannot be deleted (409) — deactivate it instead.
- A question's `subjectId` is immutable.
- A question that has been answered cannot be deleted (409) — deactivate it instead.
- An option referenced by a `UserAnswer` cannot be deleted when a question's options are re-synced.
- Every write is recorded in `AuditLog` through a non-throwing helper, so audit failure never masks the operation.
- An admin cannot change their own role or deactivate their own account, and the last active admin cannot be demoted.
- CSV import is all-or-nothing: any malformed row rejects the whole file with per-line reasons, so a half-imported bank is impossible.

## How the landing-page CMS is put together
Four decisions that explain the shape of the code:

- **One document for the one-off copy, one collection for everything repeated.** `HomePage` is a
  singleton (`id = "home"`); stats, features, steps, FAQ entries, and footer links are all
  `HomeBlock` documents discriminated by `kind`. They share a shape — heading, body, position,
  visibility — so one collection means one admin API and one manager component instead of five
  near-identical copies. Which optional fields matter per kind is enforced by zod, not by
  the schema, and `kind` is immutable: a block can't move between sections.
- **`HOME_DEFAULTS` is the only copy of the shipped wording.** The `home_page` fields carry
  no schema defaults, so the shipped wording lives in one place instead of two. The public read
  is pure — with no document it renders `HOME_DEFAULTS` in memory rather than inserting one, so
  an anonymous page view never writes. The admin PATCH upserts, filling untouched fields from
  the same constant.
- **Settings save one tab at a time.** `PATCH /api/admin/home` takes a partial body, so an
  admin editing the hero can't overwrite the FAQ heading with a stale value from when the tab
  was opened. The body is `.strict()`, so a mistyped key is a 400 rather than a silent no-op.
  In the block update schema each per-kind rule only fires when the request actually touches
  the field it guards.
- **Stat figures are counted at render time, and only the ones in use.** A `STAT` block is
  either a literal or a live `HomeMetric`. Counts render even at zero; a percentage with no
  submitted attempts behind it falls back to the block's fixed figure, and is dropped from the
  band if that is blank too — one fewer stat reads better than a stat showing a dash.
  Un-referenced metrics are never queried, so an unused `PASS_RATE` costs nothing per request.

Two knock-on details worth knowing: admin-authored `href`s are validated as links on write
(same-site path, or absolute `http(s):`/`mailto:` — `javascript:` and `//host` are refused),
and icons come from the fixed allow-list in `src/lib/home-icons.ts` so a stored name always
resolves to a component that is actually bundled.

## Exam-engine rules enforced on the server
The exam surface is written so a hostile client gains nothing:

- **No answer key ever reaches a live exam.** `loadExamState` selects options as `{ id, text }`
  only — `QuestionOption.isCorrect` and `Question.explanation` are absent from the payload.
  They first appear in `loadAttemptResult`, which matches on `status: "SUBMITTED"`.
- **Scores are never accepted from the client.** `POST /api/attempts/[id]/submit` ignores its
  request body entirely and grades the stored `UserAnswer` rows.
- **`isCorrect` is not written during the exam**, only at grading — so autosave responses
  can't be probed for correctness one option at a time.
- **Ownership is part of every query**, never a later `if`: an attempt belonging to another
  student is indistinguishable from one that doesn't exist.
- **The question set is snapshotted** as `UserAnswer` rows when the attempt starts, with a
  frozen `order`. Editing or deactivating a question later never alters a past attempt.
- **A submitted attempt is immutable.** Answer and flag writes require `IN_PROGRESS`, and
  submission is claimed with a status-guarded `updateMany`, so concurrent submits can't
  both win and a result can't be re-graded.
- **The clock is the server's.** Remaining time is derived from `startedAt + durationMin`;
  a late save is refused (10s network grace), `timeSpentSec` is capped at the limit, and an
  abandoned expired attempt is auto-graded before a retake can start.
- **Retakes never overwrite.** Each start inserts a new `ExamAttempt` with the next
  `attemptNumber`; `UserProgress` is recomputed from all submitted attempts rather than
  folded in place.

Design tokens live in `src/app/globals.css` (HSL CSS variables, light + dark) and are
mapped to Tailwind in `tailwind.config.ts`. Beyond the shadcn defaults the palette adds
`success` and `warning` roles, used for pass/fail and publish-state signalling.

## How department access works
Admins create departments, assign subjects and users to them, provision department admins, and
issue individual single-use guest codes. Registered students choose a department at sign-up;
department admins are assigned a department by a global admin.

- **A redeemed code mints a real `User` row with `role: GUEST` and a department id.** Every
  service in the exam engine is already keyed on `userId` — attempts, autosave, grading,
  results, and retakes — so guests use the same flow as students. The guest row carries a
  synthetic `@guest.invalid` address and an unusable password.
- **Codes are stored as hashes and redeemed atomically.** The plaintext is shown only once
  when the admin issues it. A transaction claims the code and creates the guest together, so
  concurrent attempts to redeem the same code cannot create multiple sessions.
- **Department access is enforced at each resource boundary.** Student subject lists, history,
  and progress filter by the assigned department; starting an exam and loading, saving,
  submitting, or reviewing an attempt also checks it. Admin content pages and APIs independently
  scope subject, topic, and question operations to a department admin's assignment. Changing an
  id or payload is not sufficient to access another department.
- **Subjects can belong to several departments.** The canonical `departmentIds` array is
  queried for student visibility, exam access, progress, and offline downloads. The legacy
  `departmentId` field is a compatibility fallback for records created before the migration;
  `npm run db:migrate:subject-departments` backfills existing subjects.
- **Department admins have no global admin permissions.** They can manage subjects, topics, and
  questions only in their assigned department. User management, department setup, guest codes,
  analytics, and landing-page settings remain restricted to global admins.
- **Sessions expire after 12 hours; codes remain valid until used or revoked.** Admins may
  revoke an unused code, revoke a redeemed code to end its guest session, or disable a
  department to block its sessions and prevent new codes.
- **Expired guests are retained for 30 days.** A retention sweep runs when an admin issues a
  code; there is no scheduler.
- **Guest activity never counts toward reported figures.** `/admin/attempts` can display guest
  attempts with a filter, while `/admin/users` excludes guest sessions.

## Three framework constraints this app is built around
All were found by running the app; none show up in `tsc`, `next lint`, or `next build`.
**1. `loading.tsx` above a `notFound()` route breaks its 404 status.**
A `loading.tsx` creates a Suspense boundary for its segment *and every segment below it*.
That makes Next flush the response early, committing `200 OK` before the page body runs —
so a later `notFound()` renders the not-found UI but can no longer change the status code.
The content is still correctly withheld, but the response says 200, which quietly breaks
monitoring, crawlers, and any programmatic client.

So `loading.tsx` exists only in segments with no `notFound()` descendants — student
`dashboard/` and `history/`, and admin `dashboard/`, `topics/`, `users/`, `attempts/`,
`analytics/`. **Do not add one to `subjects/` in either area**, or to any ancestor of
`results/[attemptId]` or `exam/[attemptId]`; it would silently turn their 404s into 200s.
To give one of those pages a skeleton, use a `<Suspense>` *inside* the page instead, which
scopes the boundary below the route.

**2. Nav icons cannot cross the server→client boundary.**
Every `NavItem.icon` is a Lucide component — a function. `AppShell` is a server component,
so passing the nav groups to `SidebarNav` / `MobileNav` (both client components) as a prop
throws *"Functions cannot be passed directly to Client Components"* and 500s every page in
the shell. Instead `AppShell` passes only `context: "student" | "admin"`, and the client
components call `navFor(context)` themselves — the icons are then a client-side import and
never get serialised.

**3. `middleware.ts` must live at `src/middleware.ts` in this project.**
Next.js looks for middleware next to the `app` directory. Because this repo keeps `app`
under `src/`, a root-level `middleware.ts` is **silently ignored** — it compiles, it
typechecks, `next lint` is happy, and it never runs. This repo shipped with it at the root,
so route protection was coming entirely from the `requireUser()` / `requireAdmin()` page
guards; nothing was exposed, but the middleware layer was dead code.

To confirm middleware is actually registered, build and check that
`.next/server/middleware-manifest.json` has a non-empty `middleware` key, or watch the dev
server for a `Compiling /src/middleware` line. An empty manifest means it is not running.

## Build order (steps)
1. ✅ Project scaffold + database schema
2. ✅ Auth: NextAuth credentials provider, register/login/logout, password reset, profile
   management, RBAC guards (`requireUser`/`requireAdmin` for pages, `requireApiUser`/
   `requireApiAdmin` for API routes), middleware-based route protection
3. ✅ shadcn/ui primitives + polished app shell (sidebar nav, topbar, user menu, mobile
   sheet, light/dark theming, toasts, empty/loading/error states) — auth screens, profile
   forms, landing page, and both dashboards restyled onto the component library
4. ✅ Admin: subjects, topics, questions/options CRUD + publish/activate — zod validators,
   REST route handlers under `api/admin/*`, and the admin screens (subject table with
   publish/activate/delete, subject detail with topic manager, question editor with a
   dynamic 2–8 option set and correct-answer picker)
5. ✅ Admin: CSV question import (dependency-free RFC 4180 parser, alias-tolerant headers,
   all-or-nothing row validation, find-or-create topics, duplicate skipping), users list with
   role/activation management, attempts browser, analytics (subject performance, pass rates,
   score distribution, most-missed questions) and a live admin overview
6. ✅ Student: subject browsing (published+active only), pre-exam detail screen with per-
   student attempt history, and the CBT exam runner — question palette, flag, skip,
   free navigation, arrow-key shortcuts, server-anchored countdown with auto-submit,
   debounce-free autosave with a visible save state, and a submit gate that counts
   unanswered questions
7. ✅ Server-side grading + submit flow — `gradeAndSubmitAttempt` marks answers against the
   database, writes the frozen result, and recalculates `UserProgress`; a status-guarded
   `updateMany` makes a double submit impossible
8. ✅ Results: score summary, per-question review (your answer vs correct answer vs
   explanation), mistake filter, retake and "another subject" actions
9. ✅ Dashboard + history: headline stats (average, best, pass rate, subjects attempted),
   resumable in-progress attempts, a dependency-free improvement-trend chart, per-subject
   breakdown, and a filterable full attempt history at `/history`
10. ✅ Seed data (`scripts/seed.ts` — re-runnable, grades demo attempts through the real
    grading service, and self-checks its content against the admin validator rules) +
    README rewrite covering setup, demo accounts, marking rules, and the security model
11. ✅ Landing page rebuilt as admin-editable content — a stats band counted live from the
    database, feature cards, numbered how-it-works steps, a JS-free FAQ accordion, a closing
    call to action, and an editable footer, all reorderable and individually hideable from
    `/admin/home`, plus per-page SEO title/description and a `/?preview` bypass so an admin
    can see the page they are editing

12. ✅ Department-scoped account-free access — admins group subjects by department and issue
    hashed, single-use codes; each guest can see only that department's subjects, exams, and
    results. Codes can be revoked, sessions expire after 12 hours, and guest data is swept
    after 30 days.

Each step will be delivered as working code on top of this structure.
