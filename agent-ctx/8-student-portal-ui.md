# Task 8 — Student Portal UI Builder

**Agent name:** student-portal-ui
**Task ID:** 8
**Worklog file:** `/home/z/my-project/worklog.md`
**Agent-ctx file:** `/home/z/my-project/agent-ctx/8-student-portal-ui.md`

## Task Description

Build the **StudentPortal** component (default export) at
`/home/z/my-project/src/components/portal/student/index.tsx`, which renders
different views based on the `view` prop. The component must handle 9 student
views: dashboard, profile, skills, resume-analyzer, opportunities,
recommendations, applications, skill-gap, assistant.

## Previous agent work read

- `worklog.md` Tasks 0–5: backend (Prisma schema, seed, auth, AI modules, API
  routes) all complete. Front-end `AppShell`, `Landing`, `AuthDialog`,
  `portal/types.ts`, `portal/shared/util.tsx` are already in place.
- Verified available APIs by reading the route handlers in
  `src/app/api/*` to match the contract documented in the task.

## Work Log

Created 10 files under `src/components/portal/student/`:

| File | Lines | Purpose |
|---|---|---|
| `index.tsx` | 41 | Router that switches on the `view` prop and renders the matching sub-view. |
| `dashboard.tsx` | 302 | Fetches `/api/dashboard`; renders 6 StatCards, recent applications table, top-3 AI recommendations, and a recharts PieChart of application status breakdown. Includes EmptyState CTA when no applications. |
| `profile.tsx` | 286 | Reads `useMe().user.student`; editable form for degree, graduationYear, cgpa, bio, phone, location, enrollmentNumber; PATCHes `/api/students/[id]` then calls `refresh()`. University & department shown read-only. |
| `skills.tsx` | 394 | Lists student skills as cards with proficiency badges (slate / sky / violet / emerald). Add-skill Dialog with catalog search + free-text. Inline proficiency Select. Delete with AlertDialog. Confidence bar. |
| `resume-analyzer.tsx` | 383 | Textarea + "Analyze with AI" button → POST `/api/ai/resume`. Renders extracted skills (with proficiency + evidence), summary, recommended roles, highlights, education. Lists past resumes in an Accordion with parsed JSON. Sample-resume helper. |
| `opportunities.tsx` | 373 | Filter bar (search + type select), card grid with skills badges, salary/stipend, deadline, applicants count, Apply / Applied button. Detail Dialog with full description + optional cover note. POST `/api/applications`. |
| `recommendations.tsx` | 323 | "Generate Fresh Recommendations" button (POST `/api/ai/recommend`). Sorted cards with radial match score, reasons, strengths (emerald), concerns (amber), Apply button. |
| `applications.tsx` | 278 | Accordion list of applications with status badges, match-score, AI explanation, cover note, and Withdraw action via PATCH `/api/applications/[id]`. |
| `skill-gap.tsx` | 333 | Target-role input with suggestions. POST `/api/ai/skill-gap`. Renders recharts RadialBarChart readiness gauge, strengths card, gaps card (severity badges), suggested actions list, estimated weeks badge. |
| `assistant.tsx` | 199 | Chat UI with markdown rendering (react-markdown), suggested-question chips, typing indicator, auto-scroll. POST `/api/ai/assistant`. |

### Conventions followed

- Every file starts with `'use client'`.
- Strict TypeScript types — no `any`. Used `StudentSkill` and other exported types from `@/lib/session`.
- Plain `fetch` with `cache: 'no-store'` for mutations and reads; `useEffect` + `useState` pattern for every async view.
- `useToast` for all mutation feedback (apply, save, add skill, run AI, withdraw).
- AI panels (`resume-analyzer`, `recommendations`, `skill-gap`, `assistant`) use a distinctive gradient (`from-emerald-50/50 via-white to-violet-50/40`) with a `Sparkles` / `Brain` / `Target` icon.
- No indigo / blue as primary accent — only neutral slate + emerald / violet / amber / rose palette.
- Loading skeletons for every async view; `EmptyState` and `ErrorState` from `@/components/portal/shared/util` reused where possible.
- Long lists use `max-h-* overflow-y-auto`.
- Mobile-first responsive grids that collapse to single column on mobile.

## Verification

1. `bun run lint` — passes cleanly with 0 errors and 0 warnings after removing one unnecessary eslint-disable directive.
2. `bunx tsc --noEmit` — no errors in any file under `src/components/portal/student/`.
3. Dev log review — only the pre-existing `Module not found` errors for the university / industry / admin portals (those are being built by other agents in parallel) appear; nothing references `@/components/portal/student`.

## API contract observations

The implemented views match the documented backend contracts. A few notes:

- **`GET /api/dashboard`** returns `recommendations` with `opportunity.company` included — used directly for the "Top Recommendations" card. The shape matches.
- **`POST /api/ai/recommend`** response sometimes carries `message` instead of `recommendations` (when no new opportunities exist). The UI handles both shapes gracefully.
- **`/api/ai/resume` GET** returns resumes with `analysisResult` as a JSON string — the view parses it defensively in a try/catch.
- **`PATCH /api/applications/[id]`** allows students to set status to `'withdrawn'` only. Other status changes are blocked server-side.
- **`/api/skills`** catalog endpoint is unauthenticated for listing — used for the autocomplete.
- **`POST /api/students/[id]/skills`** is upsert-like: if the skill exists for the student, proficiency is updated; otherwise a new entry is created. The skills view relies on this for the inline proficiency edit.

## Stage Summary

All 9 student portal views are implemented, lint-clean, and TypeScript-safe.
The StudentPortal router (`index.tsx`) is wired to the existing `page.tsx` call
site (`<StudentPortal view={...} />`) and the dev server now resolves
`@/components/portal/student` without errors. The only outstanding runtime
errors in `dev.log` are for sibling portals (`university`, `industry`, `admin`)
that other agents are still building.
