# Task 10 — Industry Portal UI Builder

**Agent name:** industry-portal-ui
**Task ID:** 10
**Worklog file:** `/home/z/my-project/worklog.md`
**Agent-ctx file:** `/home/z/my-project/agent-ctx/10-industry-portal-ui.md`

## Task Description

Build the **IndustryPortal** component (named export) at
`/home/z/my-project/src/components/portal/industry/index.tsx`, which renders
different views based on the `view` prop. The component must handle 5 industry
views: dashboard, opportunities, applications, candidate-matching (AI),
company-profile (read-only).

## Previous agent work read

- `worklog.md` Tasks 0–5: backend (Prisma schema, seed, auth, AI modules, API
  routes) all complete.
- `worklog.md` Task 8 (student-portal-ui) & Task 9 (university-portal-ui):
  sibling portal UIs are complete and lint-clean. `AppShell`, `Landing`,
  `AuthDialog`, `portal/types.ts`, `portal/shared/util.tsx` are all in place.
- `page.tsx` already imports `IndustryPortal` from `@/components/portal/industry`
  and was failing to compile because the directory did not yet exist.

## Work Log

Created 12 files under `src/components/portal/industry/`:

| File | Lines | Purpose |
|---|---|---|
| `index.tsx` | 29 | Router that switches on the `view` prop (`IndustryPortal` named export). Default → dashboard. |
| `dashboard.tsx` | 296 | Fetches `/api/dashboard` (industry branch). Renders 4 StatCards (Opportunities, Applications, Shortlisted, Placements), a recharts `PieChart` of `statusBreakdown`, a Recent Opportunities table (title, type badge, status badge, # applicants), and a Recent Placements table (degree + graduation year + CGPA + university + role + package + date). All long lists use `max-h-80 overflow-y-auto`. LoadingState / ErrorState with retry / EmptyState handled. |
| `create-opportunity-dialog.tsx` | 231 | Dialog with all fields: title, opportunityType select, description, location, workMode select, minimumCgpa, vacancies, stipend, salaryMin, salaryMax, applicationDeadline (date input), status select (draft/published/closed). Skills section is delegated to the `SkillsEditor` subcomponent. Submits to `POST /api/opportunities` with the documented `skills: [{ name, importance, weight }]` body. Reset on close. |
| `skills-editor.tsx` | 168 | Self-contained catalog autocomplete + free-text skill entry. Per-skill required/preferred Select + weight input + remove chip. Loads `/api/skills` once on mount. Exposes `skills: DraftSkill[]` + `onChange` API. |
| `opportunities.tsx` | 295 | Card grid of own opportunities (`GET /api/industry/opportunities`): title, type badge, status badge, location, workMode, # applicants, deadline, compensation. Status filter Select (All/Draft/Published/Closed). "Post New Opportunity" button opens `CreateOpportunityDialog`. Click a card → opens `OpportunityDetailSheet` with description, required/preferred skill chips, inline status editor (PATCH), "View Applicants" link, and a Delete button with `AlertDialog` confirmation (`DELETE /api/opportunities/[id]`). |
| `opportunity-detail-sheet.tsx` | 227 | Side `Sheet` with full opportunity details. Inline status Select + Save button (`PATCH /api/opportunities/[id]`), an applicants link, and a Delete button. Manages its own `detailStatus` state synced via `useEffect` on `detail.id`. |
| `applications.tsx` | 177 | Filter bar with status Select + opportunity Select (populated from `/api/industry/opportunities`). Renders an Accordion list of applications using `ApplicationRow`. Action handlers call `PATCH /api/applications/[id]`. |
| `application-row.tsx` | 267 | Accordion row that expands to show a full student profile grid (degree, CGPA, graduation year, university), bio, skill badges (with proficiency sub-badges), the AI match panel (parses `matchExplanation` JSON: `fit_reasons`/`risk_factors`/`shortlist_recommendation`) inside a distinctive amber→emerald gradient, cover note, and Shortlist / Interview / Select / Reject action buttons. If no `matchScore` yet, prompts the user to run AI Candidate Matching. |
| `candidate-matching.tsx` | 347 | Distinctive AI panel (`bg-gradient-to-br from-amber-50 to-emerald-50`, Sparkles + Users icons). Opportunity Select from `/api/industry/opportunities` (with applicant count + skill preview). "Run AI Candidate Matching" button → `POST /api/ai/candidates?opportunityId=...`. Loading state with Brain pulse + skeleton. Renders sorted candidate cards via the `CandidateCard` subcomponent. Builds a `studentId → applicationId` lookup from `/api/applications?opportunityId=...` so status updates work even though the AI endpoint returns only `student_id`. |
| `candidate-card.tsx` | 176 | Single candidate card: rank, big colored score, Progress bar, shortlist-recommendation badge (strong=emerald-solid, yes=emerald, maybe=amber, no=rose), fit reasons (emerald bullets), risk factors (rose bullets), skills with proficiency, and Shortlist/Interview/Select action buttons. |
| `company-profile.tsx` | 237 | Read-only display of `user.industryUser.company`. Hero card with amber→emerald gradient + company initial icon + name + verification badge (Verified=emerald, Pending=amber). Two-column grid: Company Details (name, industry, website link, location, verification) and Your Recruiter Profile (name, email, designation, phone). Full company description block. Amber "Verification pending" banner shown when `isVerified=false`. Read-only notice at bottom. |
| `shared.ts` | 57 | Shared types (`CandidateMatch`, `CandidateStudent`, `ShortlistReco`) + constants (`RECO_BADGE`, `PROF_BADGE`) + helpers (`scoreColor`, `progressBarClass`, `candidateLabel`) for the AI candidate-matching view. Kept separate so the card component and the main view can both import without a circular dependency. |

Conventions:
- Every `.tsx` file begins with `'use client'`; `shared.ts` is a plain TS module.
- Strict TS throughout — explicit interfaces for every API response payload, no `any`.
- Plain `fetch` with `cache: 'no-store'` for all reads and mutations; `useEffect + useState` for all async flows.
- `useToast()` for every mutation (create/update/delete/status change).
- LoadingState / Skeleton + ErrorState with retry + EmptyState on every async view.
- Long lists use `max-h-80 overflow-y-auto` / `max-h-96 overflow-y-auto` / viewport-based `max-h-[calc(100vh-260px)] overflow-y-auto`.
- No indigo or blue primary accents — palette is amber (industry default), emerald, violet, rose, slate.
- AI panels use distinctive gradients:
  - candidate-matching input panel: `from-amber-50 to-emerald-50`.
  - candidate-matching summary banner: `from-emerald-50/40 to-amber-50/30`.
  - applications AI match panel: `from-amber-50 to-emerald-50`.
- Mobile-first responsive: grids collapse from `md:grid-cols-2` / `xl:grid-cols-4` down to single column; filter bars stack; score columns reflow horizontally on mobile.
- Lucide icons throughout; ARIA labels on icon-only buttons (e.g. skill chip remove).
- **All files < 400 lines** (max 347 — candidate-matching.tsx) after extracting `CandidateCard`, `ApplicationRow`, `OpportunityDetailSheet`, and `SkillsEditor` as separate subcomponents.

## Verification

- `bun run lint` → 0 errors, 0 warnings.
- `bunx tsc --noEmit` → 0 errors in `src/components/portal/industry/**`. Pre-existing errors elsewhere (in `scripts/seed.ts`, `src/app/api/ai/recommend/route.ts`, and the still-missing `@/components/portal/admin`) are not introduced here.
- `dev.log` after writing the new files shows the `Module not found: '@/components/portal/industry'` error is gone. The only remaining module error is `@/components/portal/admin` (Task 11, sibling agent). `✓ Compiled in 370ms` confirms the project compiles cleanly aside from that missing sibling.
- All imports resolve: `@/components/portal/types`, `@/components/portal/shared/util`, `@/components/ui/*`, `@/lib/session`, `@/hooks/use-toast`, `recharts`, `lucide-react`.

## API contract notes (no mismatches found)

- `/api/dashboard` industry branch returns `{ role, stats: { opportunities, applications, shortlisted, placements }, recentOpportunities: [{ id, title, opportunityType, status, _count: { applications } }], statusBreakdown: [{ status, count }], placements: [{ student: { degree, cgpa, graduationYear, university: {name} }, opportunity: {title}, packageAmount, placementDate }] }` — exactly as documented. Used as-is.
- `POST /api/opportunities` accepts `skills: [{ name, importance, weight }]` (and silently `category` if provided). The route upserts skills by `skillName` and creates `OpportunitySkill` rows; duplicates are swallowed via `.catch(() => null)`. The dialog body matches this shape.
- `PATCH /api/opportunities/[id]` accepts a subset of fields; we only send `status` for the inline status editor.
- `GET /api/applications` for industry returns applications across all of the company's opportunities; filtering by `?status=` and `?opportunityId=` is supported. Response includes `student.university` and `student.skills` (with `proficiency` + `skill.skillName`).
- `PATCH /api/applications/[id]` allows industry to set any `applicationStatus`; we send `shortlisted`, `interview`, `selected`, `rejected`. When `selected`, the route also upserts a Placement record (caught silently on conflict).
- `POST /api/ai/candidates?opportunityId=...` returns `{ matches: [{ student_id, match_score, fit_reasons, risk_factors, shortlist_recommendation, student: { id, degree, cgpa, graduationYear, bio, university: 'name', skills: [{name, proficiency}] } }] }`. The route also persists `matchScore` + `matchExplanation` (JSON-stringified `{ fit_reasons, risk_factors, shortlist_recommendation }`) on the underlying applications — so the Applications view's AI panel reuses the same payload after running matching once.
- The AI candidates route returns only `student_id`, NOT the application `id`. To wire up "Shortlist / Interview / Select" actions on matched candidates we fetch `/api/applications?opportunityId=...` immediately after the AI call and build a `studentId → applicationId` map. If a candidate has no application for the selected opportunity (the AI route falls back to all students with any matching skill when there are zero applicants), the action buttons stay disabled with a small explanatory note — matches the spec's instruction to "Allow updating application status from here too" while degrading gracefully.
- `/api/industry/opportunities` returns `{ opportunities: [{ ..., opportunitySkills: [{ skill, importance, weight }], _count: { applications } }] }` — used both for the opportunities grid and the dropdowns in the applications + candidate-matching views.

## Stage Summary

The IndustryPortal UI is complete and lint-clean. The router is wired to
`page.tsx` (which already imports `IndustryPortal`) and resolves without errors.
All 5 industry views implement the documented API contracts with loading
skeletons, toast feedback on every mutation, distinctive amber→emerald AI panel
styling on candidate-matching + applications, and mobile-first responsive
layouts. The sibling admin portal is still being built by a parallel agent
(Task 11).
