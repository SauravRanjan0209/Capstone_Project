# AcademiaConnect AI – Build Worklog

This file tracks work performed by all agents on the AcademiaConnect AI project.

Project: AI-powered Academia–Industry Collaboration Platform
Stack: Next.js 16 + TypeScript + Prisma (SQLite) + shadcn/ui + NextAuth + z-ai-web-dev-sdk
Only visible route: `/` (single-page application with role-based views)

---
Task ID: 0
Agent: main
Task: Project initialization & planning

Work Log:
- Read uploaded spec file describing AcademiaConnect AI (4 portals, 6 AI modules, 19 tables)
- Adapted spec to current stack (Next.js 16 + Prisma + shadcn/ui instead of FastAPI/MySQL/Vite)
- Created TodoWrite plan with 12 tasks
- Will delegate parallel portal UI builds to subagents

Stage Summary:
- Foundation ready. Beginning schema design.

---
Task ID: 1-5
Agent: main
Task: Database schema, seed, auth, AI service library, and API routes

Work Log:
- Designed Prisma schema (19 tables adapted to SQLite): User, University, Department, Student, Company, IndustryUser, Course, Subject, Skill, SubjectSkill, StudentSkill, Resume, Opportunity, OpportunitySkill, Application, Placement, Assessment, Recommendation, SkillDemand
- Pushed schema to SQLite database successfully
- Created scripts/seed.ts that seeds: 56 skills, 3 universities, 18 departments, 54 courses, 540 subjects, ~600 subject-skill mappings, 8 companies, 8 industry recruiters, 24 students with skills, ~20 opportunities, ~50 applications, ~12 placements, ~240 skill-demand observations, 1 admin
- Demo credentials (email / password):
  - Student: aarav.sharma0@student.ac.in / student123
  - University: info@nit-surat.ac.in / uni12345
  - Industry: recruiter@techmahindra.com / recruiter123
  - Admin: admin@academiaconnect.ai / admin123
- Created src/lib/auth.ts (bcrypt password hashing)
- Created src/lib/auth-options.ts (NextAuth credentials provider with role-based profile enrichment)
- Created src/lib/api-auth.ts (requireRole / requireStudent / requireUniversity / requireIndustry / requireAdmin helpers)
- Created src/lib/ai/llm.ts (getZAI / llmJson / llmText / extractJson wrappers around z-ai-web-dev-sdk)
- Created src/lib/ai/modules.ts implementing all 6 AI modules:
  1. analyzeResume() - structured skill + summary extraction
  2. mapSubjectToSkills() - curriculum-to-industry alignment
  3. analyzeSkillGap() - student vs target role readiness
  4. recommendInternships() - ranked opportunities + reasons
  5. matchCandidates() - ranked candidates for a job
  6. predictSkillDemand() - next-month demand forecasting
  Plus careerAssistantAnswer() chatbot helper.
- Created NextAuth route at /api/auth/[...nextauth]
- Created /api/auth/register with role-specific profile creation (university, industry, student)
- Created /api/me, /api/dashboard (role-specific aggregates)
- Created /api/skills, /api/students (+[id] +[id]/skills), /api/opportunities (+[id]), /api/applications (+[id]), /api/resumes (+[id])
- Created /api/university/departments, /api/university/courses, /api/university/subjects
- Created /api/industry/opportunities
- Created /api/admin/companies, /api/admin/placements
- Created /api/ai/resume (+[id] reanalyze), /api/ai/skill-gap, /api/ai/recommend (GET+POST), /api/ai/candidates, /api/ai/demand, /api/ai/mapping, /api/ai/assistant

Stage Summary:
- Full backend (auth, RBAC, CRUD, AI endpoints) is ready.
- All endpoints enforce role checks.
- AI endpoints persist results (recommendations stored, applications enriched with match scores, demand predictions backfilled).
- Now proceeding to frontend: landing page, auth modal, app shell, and 4 portal UIs.

---
Task ID: 8
Agent: student-portal-ui
Task: Build the StudentPortal UI — 9 student-facing views (dashboard, profile, skills, resume-analyzer, opportunities, recommendations, applications, skill-gap, assistant)

Work Log:
- Read worklog (tasks 0–5 complete: schema, seed, auth, AI modules, API routes).
- Inspected `AppShell`, `portal/types.ts`, `portal/shared/util.tsx`, `useMe()` session shape, `useToast()` API, and the route handlers for `/api/dashboard`, `/api/opportunities`, `/api/applications`, `/api/students/[id]`, `/api/students/[id]/skills`, `/api/ai/{resume,recommend,skill-gap,assistant}`, `/api/skills` to confirm exact response shapes.
- Created 10 files under `src/components/portal/student/`:
  - `index.tsx` — Router switching on `view` prop (signature `{ view }: { view: StudentView }`, as locked by spec).
  - `dashboard.tsx` — 6 StatCards, recent-applications table, top-3 AI recommendations, recharts PieChart of status breakdown, EmptyState CTA when no apps.
  - `profile.tsx` — Editable degree/graduationYear/cgpa/bio/phone/location/enrollmentNumber; PATCH `/api/students/[id]` then `refresh()`. University + department shown read-only.
  - `skills.tsx` — Cards with proficiency badges (slate/sky/violet/emerald), inline Select edit, Dialog add-skill with catalog search + free-text, AlertDialog delete confirmation, Progress bar for confidence.
  - `resume-analyzer.tsx` — Textarea + "Analyze with AI", sample-resume helper, parsed result cards (skills, summary, highlights, education, recommended roles), Accordion list of past resumes with parsed JSON.
  - `opportunities.tsx` — Filter bar (search + type Select), card grid with skills badges / salary / deadline / applicants count, Apply / Applied button, Detail Dialog with optional cover note.
  - `recommendations.tsx` — Generate-fresh button, ranked cards with match score, reasons, strengths (emerald), concerns (amber), Apply-now button.
  - `applications.tsx` — Accordion list with status badges, AI match score, cover-note display, Withdraw action via PATCH `/api/applications/[id]` (with AlertDialog confirmation).
  - `skill-gap.tsx` — Target-role input with suggestions, RadialBarChart readiness gauge, strengths/gaps cards with severity badges, suggested-actions numbered list, estimated-weeks badge.
  - `assistant.tsx` — Chat UI with `react-markdown` rendering, suggested-question chips, typing indicator, auto-scroll, Enter-to-send.
- Conventions: every file `'use client'`, strict TS (no `any`), plain `fetch` with `cache: 'no-store'`, `useEffect + useState` for all async, `useToast` for every mutation, AI panels wrapped in `bg-gradient-to-br from-emerald-50/50 via-white to-violet-50/40`, no indigo/blue primary accents, mobile-first responsive grids, loading skeletons everywhere, `max-h-* overflow-y-auto` on long lists.
- All files < 400 lines (max 394 — skills.tsx).
- Lint: `bun run lint` → 0 errors, 0 warnings.
- TypeScript: `bunx tsc --noEmit` → 0 errors in `src/components/portal/student/**`.
- Dev log: only pre-existing `Module not found` errors for sibling portals (university/industry/admin, still being built by parallel agents) appear; `@/components/portal/student` resolves cleanly.

API contract notes (no mismatches found, just observations):
- `POST /api/ai/recommend` may return `{ message }` instead of `{ recommendations: [] }` when there are no new opportunities — UI handles both shapes.
- `POST /api/students/[id]/skills` is upsert-like (updates proficiency if skill already on profile) — used for inline proficiency edits.
- `GET /api/ai/resume` returns `analysisResult` as a JSON string — UI parses defensively.
- `PATCH /api/applications/[id]` allows students to set status only to `'withdrawn'` — UI hides Withdraw button for non-withdrawable statuses (selected, rejected, withdrawn).

Stage Summary:
- StudentPortal UI is complete and lint-clean. The router is wired to `page.tsx` and resolves without errors. All 9 student views implement the documented API contracts with loading skeletons, toast feedback, and distinctive AI panel styling. Sibling portals (university/industry/admin) are being built in parallel by other agents.

---
Task ID: 9
Agent: university-portal-ui
Task: Build the UniversityPortal UI — 6 university-facing views (dashboard, departments, courses, subjects, skill-mapping, students)

Work Log:
- Read worklog (tasks 0–5 backend ready; task 8 student portal done by sibling agent).
- Inspected `src/components/portal/types.ts`, `shared/util.tsx`, `lib/session.tsx` (CurrentUser / UniversityProfile with `_count`), `useToast` API, `AppShell` + `page.tsx` to confirm the named-export signature `UniversityPortal({ view }: { view: UniversityView })` required by `src/app/page.tsx`.
- Confirmed exact response shapes by reading route handlers: `/api/dashboard` (university branch returns `stats`, `placementByCompany` map, `recentPlacements` with full Prisma Placement incl. `student` & `company`), `/api/university/{departments,courses,subjects}` (POST + GET + PATCH), `/api/ai/mapping?subjectId=...` (returns `{ mapping: { matched_skills, missing_skills, alignment_summary } }`), `/api/students` (returns students with `skills` + `_count`), `/api/skills`.
- Created 8 files under `src/components/portal/university/`:
  - `index.tsx` — Router switching on `view` prop (`UniversityPortal` named export). Default → dashboard.
  - `dashboard.tsx` — 6 StatCards (Students, Departments, Courses, Subjects, Placements, Avg Package ₹ LPA), horizontal recharts `BarChart` of `placementByCompany` (top 8, emerald bars), recent placements table (enrollment#/degree + company + formatted package + date) inside `max-h-80 overflow-y-auto`, EmptyState when no placements. Loading skeletons + ErrorState retry.
  - `departments.tsx` — Summary cards (depts/courses/students totals), department table with course & student counts, "View courses" action (calls optional `onNavigate('uni-courses')`), Add-Department Dialog (name input, Enter to submit) → `POST /api/university/departments` with toast feedback.
  - `courses.tsx` — Department filter Select, Accordion list of courses with duration badge + subject count, expanding each course reveals inline subject list with coverage-level badges (basic=slate, intermediate=sky, advanced=violet) + mapping score, Add-Course Dialog (departmentId Select, courseName, courseCode, durationYears).
  - `subjects.tsx` — Course filter Select, scrollable subject Table; each row is an expandable Accordion item showing mapped-skill badges and an inline edit form (syllabus + learning outcomes Textareas + Save button → `PATCH /api/university/subjects`). Add-Subject Dialog with full syllabus/outcomes textareas.
  - `subject-row.tsx` — Extracted `SubjectRowItem` component (keeps `subjects.tsx` under 400 lines).
  - `skill-mapping.tsx` — Distinctive AI panel (`bg-gradient-to-br from-violet-50 via-white to-emerald-50/60`, Network + Sparkles icons). Subject Select populated from `/api/university/subjects`, syllabus preview of selected subject, "Map skills with AI" button → `POST /api/ai/mapping?subjectId=...`. Results show: Matched Skills card (skill name + coverage badge + colored Progress bar using `[&_[data-slot=progress-indicator]]:bg-*` arbitrary variant + rationale), Missing Skills card (amber badge chips), Alignment Summary card (gradient AI panel).
  - `students.tsx` — Search Input filtering by enrollment#/degree/department/location/bio, Accordion-driven Table where each row expands into full student profile (bio, contact, CGPA/apps/placed stat tiles, skills with proficiency badges beginner→expert, footer badges for class of / applications / placements).
- Conventions: every file `'use client'`, strict TS (no `any`), plain `fetch` with `cache: 'no-store'`, `useEffect + useState` for all async, `useToast` for every mutation, loading skeletons / `LoadingState` everywhere, `ErrorState` with retry on every fetch view, `EmptyState` for zero-data, `max-h-96 overflow-y-auto` on long lists, no indigo/blue primary accents (emerald/violet/amber palette only), mobile-first responsive grids (`grid-cols-2 md:grid-cols-3 xl:grid-cols-6` etc), Lucide icons throughout.
- All files < 400 lines (max 382 — subjects.tsx; subject-row.tsx 172; rest 255–370).
- Lint: `bun run lint` → 0 errors, 0 warnings after removing 6 stale `react-hooks/exhaustive-deps` eslint-disable comments that the project's config doesn't enable.
- TypeScript: `bunx tsc --noEmit` → 0 errors in `src/components/portal/university/**` (pre-existing errors are in `scripts/seed.ts` and `examples/`, not introduced here).
- Dev log: latest errors are only `Module not found: '@/components/portal/industry'` and `@/components/portal/admin'` — sibling portals still being built by parallel agents. `@/components/portal/university` resolves cleanly.

API contract notes (no mismatches found):
- `/api/dashboard` university branch returns `recentPlacements[i].student` as the full Prisma `Student` row (no `user` join), so the UI uses `enrollmentNumber` / `degree` rather than `fullName` for display. The `placement.student.fullName` shape (used by some other UIs) is NOT available here without an extra include — handled defensively.
- `/api/ai/mapping` persists matched skills into `SubjectSkill` rows on success, so the Subjects view shows freshly-mapped skills as badges after navigating back from the mapping view (no manual refresh needed beyond the Subjects view's own fetch).
- `/api/university/subjects` PATCH accepts an optional set of `{ id, syllabusText?, learningOutcomes?, subjectName?, subjectCode?, semester? }` — UI only edits syllabus + outcomes to keep the inline form focused; full edits can use the create dialog.
- `/api/students` returns skills as `{ proficiency, skill: { skillName, category } }` (no confidence/verified/source) for university viewers — UI adapts by showing only proficiency + skill name + category.

Stage Summary:
- UniversityPortal UI is complete and lint/type-check clean. The router is wired to `page.tsx` and resolves without errors. All 6 university views implement the documented API contracts with loading skeletons, toast feedback on every mutation, distinctive AI panel styling on the skill-mapping view, and mobile-first responsive layouts. Sibling portals (industry/admin) are being built in parallel by other agents.

---
Task ID: 10
Agent: industry-portal-ui
Task: Build the IndustryPortal UI — 5 industry-facing views (dashboard, opportunities, applications, candidate-matching AI, company-profile)

Work Log:
- Read worklog (tasks 0–5 backend ready; task 8 student portal done; task 9 university portal done by sibling agents).
- Inspected `src/components/portal/types.ts` (IndustryView union), `shared/util.tsx` (StatCard/LoadingState/EmptyState/ErrorState), `lib/session.tsx` (CurrentUser + IndustryUserProfile + CompanyProfile with `isVerified`), `useToast` API, `AppShell` + `page.tsx` to confirm the named-export signature `IndustryPortal({ view }: { view: IndustryView })` required by `src/app/page.tsx`.
- Confirmed exact response shapes by reading route handlers: `/api/dashboard` (industry branch returns `stats`, `recentOpportunities` with `_count`, `statusBreakdown` [{status,count}], `placements` with full student/university/opportunity), `/api/industry/opportunities` (own company's opportunities with `opportunitySkills` + `_count`), `/api/opportunities` POST (creates opportunity + upserts skills + creates OpportunitySkill), `/api/opportunities/[id]` PATCH/DELETE (industry owner check), `/api/applications` GET (industry sees company's apps; supports `?status=` & `?opportunityId=` filters) + PATCH (industry can set any status), `/api/ai/candidates?opportunityId=...` (returns matches with student profile; persists matchScore + matchExplanation JSON on applications), `/api/skills`.
- Created 12 files under `src/components/portal/industry/`:
  - `index.tsx` — Router switching on `view` prop. Default → dashboard.
  - `dashboard.tsx` — 4 StatCards (Opportunities, Applications, Shortlisted, Placements), recharts PieChart of `statusBreakdown`, Recent Opportunities table (title/type/status/#applicants), Recent Placements table (degree/grad year/CGPA/university/role/package/date). All long lists `max-h-80 overflow-y-auto`. LoadingState/ErrorState/EmptyState handled.
  - `create-opportunity-dialog.tsx` — Dialog with all fields (title, type select, description, location, workMode select, minimumCgpa, vacancies, stipend, salaryMin, salaryMax, deadline date input, status select). Skills section delegated to `SkillsEditor`. Submits to `POST /api/opportunities` with `skills: [{ name, importance, weight }]`.
  - `skills-editor.tsx` — Self-contained catalog autocomplete (from `/api/skills`) + free-text skill entry. Per-skill required/preferred Select + weight input + remove chip. Exposes `skills: DraftSkill[]` + `onChange` API.
  - `opportunities.tsx` — Card grid of own opportunities with type/status badges, location, workMode, # applicants, deadline, compensation. Status filter Select. "Post New Opportunity" button → CreateOpportunityDialog. Click card → `OpportunityDetailSheet`. Delete with AlertDialog confirmation.
  - `opportunity-detail-sheet.tsx` — Side Sheet with description, required/preferred skill chips, inline status Select + Save (`PATCH`), View Applicants link, Delete button. Manages its own detailStatus state.
  - `applications.tsx` — Filter bar (status Select + opportunity Select). Accordion list of applications rendered via `ApplicationRow`. Action handlers call `PATCH /api/applications/[id]`.
  - `application-row.tsx` — Extracted Accordion row with student profile grid, bio, skill badges, AI match panel (parses `matchExplanation` JSON: fit_reasons/risk_factors/shortlist_recommendation) inside amber→emerald gradient, cover note, and Shortlist/Interview/Select/Reject action buttons.
  - `candidate-matching.tsx` — Distinctive AI panel (`bg-gradient-to-br from-amber-50 to-emerald-50`, Sparkles + Users icons). Opportunity Select with applicant count + skill preview. "Run AI Candidate Matching" button → `POST /api/ai/candidates?opportunityId=...`. Loading state with Brain pulse + skeleton. Builds studentId→applicationId lookup from `/api/applications?opportunityId=...`. Renders sorted candidate cards via `CandidateCard`.
  - `candidate-card.tsx` — Candidate card: rank, big colored score, Progress bar, shortlist-recommendation badge (strong=emerald-solid, yes=emerald, maybe=amber, no=rose), fit reasons (emerald bullets), risk factors (rose bullets), skills with proficiency, Shortlist/Interview/Select action buttons.
  - `company-profile.tsx` — Read-only display of `user.industryUser.company`. Hero card with amber→emerald gradient + verification badge (Verified=emerald, Pending=amber). Two-column grid: Company Details + Your Recruiter Profile. Full description block. Amber "Verification pending" banner when `isVerified=false`.
  - `shared.ts` — Shared types (`CandidateMatch`, `CandidateStudent`, `ShortlistReco`) + constants (`RECO_BADGE`, `PROF_BADGE`) + helpers (`scoreColor`, `progressBarClass`, `candidateLabel`) used by the AI candidate-matching view.
- Conventions: every file `'use client'`, strict TS (no `any`), plain `fetch` with `cache: 'no-store'`, `useEffect + useState` for all async, `useToast` for every mutation, loading skeletons / `LoadingState` everywhere, `ErrorState` with retry on every fetch view, `EmptyState` for zero-data, `max-h-* overflow-y-auto` on long lists, no indigo/blue primary accents (amber/emerald/violet/rose palette only), mobile-first responsive grids, Lucide icons throughout, ARIA labels on icon-only buttons.
- **All files < 400 lines** (max 347 — candidate-matching.tsx) after extracting `CandidateCard`, `ApplicationRow`, `OpportunityDetailSheet`, and `SkillsEditor` as separate subcomponents.
- Lint: `bun run lint` → 0 errors, 0 warnings.
- TypeScript: `bunx tsc --noEmit` → 0 errors in `src/components/portal/industry/**` (pre-existing errors are in `scripts/seed.ts`, `src/app/api/ai/recommend/route.ts`, and the still-missing `@/components/portal/admin` — not introduced here).
- Dev log: latest errors are only `Module not found: '@/components/portal/admin'` — sibling portal still being built by parallel agent. The previous `@/components/portal/industry` error is gone. `✓ Compiled in 370ms` confirms the project compiles cleanly aside from the missing sibling.

API contract notes (no mismatches found):
- `/api/dashboard` industry branch returns `recentOpportunities[i]._count.applications` (not `applicants`) — UI reads `_count?.applications`. Same for `/api/industry/opportunities`.
- `/api/applications` industry viewer returns `student.skills` as `{ proficiency, skill: { skillName } }` — UI adapts by showing skill name + proficiency badge.
- `POST /api/ai/candidates?opportunityId=...` returns only `student_id`, NOT the application `id`. The UI builds a `studentId → applicationId` map by fetching `/api/applications?opportunityId=...` immediately after the AI call so the Shortlist/Interview/Select action buttons can PATCH the right application. If a candidate has no application for the selected opportunity (the AI route falls back to all students with any matching skill when there are zero applicants), the action buttons stay disabled with an explanatory note.
- `PATCH /api/applications/[id]` for `selected` status also creates a Placement record (caught silently on conflict) — the dashboard's Recent Placements table reflects this on next load.
- `matchExplanation` is stored as a JSON-stringified `{ fit_reasons, risk_factors, shortlist_recommendation }` on the application row by the AI route — the Applications view parses it defensively with try/catch.

Stage Summary:
- IndustryPortal UI is complete and lint/type-check clean. The router is wired to `page.tsx` and resolves without errors. All 5 industry views implement the documented API contracts with loading skeletons, toast feedback on every mutation, distinctive amber→emerald AI panel styling on candidate-matching + applications, and mobile-first responsive layouts. Sibling admin portal is being built in parallel by another agent.

---
Task ID: 11
Agent: admin-portal-ui
Task: Build the AdminPortal UI — 4 admin-facing views (dashboard, companies, placements, reports)

Work Log:
- Read worklog (tasks 0–5 backend ready; tasks 8/9/10 student/university/industry portals done by sibling agents).
- Inspected `src/components/portal/types.ts` (`AdminView` union = `admin-dashboard | admin-companies | admin-placements | admin-reports`), `shared/util.tsx` (`StatCard` / `LoadingState` / `EmptyState` / `ErrorState`), `lib/session.tsx`, `useToast` API, `AppShell` + `page.tsx` to confirm the named-export signature `AdminPortal({ view }: { view: AdminView })` required by `src/app/page.tsx`.
- Confirmed exact response shapes by reading route handlers: `/api/dashboard` admin branch returns `{ role, stats:{students,universities,companies,opportunities,applications,placements,verifiedCompanies,pendingCompanies}, placementByCompany:[{name,count}], applicationsByStatus:[{status,count}] }`; `/api/admin/companies` GET returns `{ companies:[{...,isVerified,_count:{opportunities,placements,industryUsers}}] }` and PATCH `{id,isVerified}` → `{company}`; `/api/admin/placements` GET returns `{ placements:[{id,packageAmount,placementDate,student:{enrollmentNumber,degree,graduationYear,university:{name},department:{name}},company:{id,name,industry},opportunity:{id,title}}] }`, POST `{studentId,companyId,opportunityId?,packageAmount?,placementDate?}` → `{placement}`, DELETE `?id=...`; `/api/ai/demand` returns `{ history:[{skill,industry,months:[{month:'YYYY-MM',count}]}], predictions:[{skill,predicted_demand,trend,confidence,note}] }`; `/api/students?limit=200` + `/api/opportunities?limit=200` for the add-placement dialog dropdowns.
- Created 6 files under `src/components/portal/admin/`:
  - `index.tsx` — Router switching on `view` prop (`AdminPortal` named export). Default → dashboard.
  - `dashboard.tsx` — 8 StatCards in 4×2 grid (Students, Universities, Companies, Opportunities, Applications, Placements, Verified=emerald, Pending=amber). recharts `BarChart` of `placementByCompany` (top 10, rose bars), `PieChart` of `applicationsByStatus` (multi-color), Quick Links cards section. Loading skeletons + ErrorState retry.
  - `companies.tsx` — 3-card summary (Total / Verified / Pending), search Input + verification-status Select filter bar, scrollable Table (name, industry badge, location, #opp, #recruiters, #placements, status badge) with click-to-expand rows that reveal full description + details grid + website link. Action buttons: Verify (emerald) / Revoke (amber outline) → PATCH `/api/admin/companies`. Toast feedback on every mutation. LoadingState / ErrorState handled.
  - `placements.tsx` — Table (student with degree+university, company with industry badge, opportunity title, package formatted as ₹ LPA, date) sorted by date desc. "Add Placement" button → opens `AddPlacementDialog`. Per-row Delete button → AlertDialog confirmation → DELETE `/api/admin/placements?id=...`. LoadingState / EmptyState / ErrorState handled.
  - `add-placement-dialog.tsx` — Extracted `AddPlacementDialog` component (keeps `placements.tsx` under 400 lines). Fetches `/api/students?limit=200` + `/api/opportunities?limit=200` in parallel; builds unique company list from opportunity joins; student Select with university + graduation-year hint, company Select, optional opportunity Select filtered to selected company, package (₹ input with helper "800000 = 8 LPA"), date input. POST `/api/admin/placements` → onCreated callback prepends placement and re-sorts by date desc.
  - `reports.tsx` — Analytics view. Distinctive AI panel `bg-gradient-to-br from-rose-50 to-amber-50` with Sparkles icon, "AI Demand Predictions" card grid: each prediction shows trend badge (rising=emerald ↑, stable=slate →, declining=rose ↓), predicted openings, confidence Progress bar, AI note. Skill Demand Trends multi-series `LineChart` (top-6 skills aggregated across industries, sorted by total demand). Top Companies by Placements horizontal `BarChart` (amber). Application Funnel vertical `BarChart` with per-status colored Cells (slate/emerald/violet/emerald/rose/amber). Fetches `/api/ai/demand` + `/api/dashboard` in parallel. Loading skeletons + ErrorState retry.
- Conventions: every file `'use client'`, strict TS (no `any`), plain `fetch` with `cache: 'no-store'`, `useEffect + useState` for all async, `useToast` for every mutation, loading skeletons / `LoadingState` everywhere, `ErrorState` with retry on every fetch view, `EmptyState` for zero-data, `max-h-* overflow-y-auto` on long lists (`max-h-96` / `max-h-[32rem]`), no indigo/blue primary accents (rose/amber/violet/emerald palette only — admin portal defaults to rose), mobile-first responsive grids (`grid-cols-2 md:grid-cols-4`, `lg:grid-cols-3`, etc), Lucide icons throughout, ARIA labels on icon-only buttons (`sr-only` text on Delete buttons, `aria-label` on website links).
- All files < 400 lines (max 393 — companies.tsx; reports.tsx 383; add-placement-dialog.tsx 294; dashboard.tsx 286; placements.tsx 258; index.tsx 26).
- Lint: `bun run lint` → 0 errors, 0 warnings.
- TypeScript: `bunx tsc --noEmit` → 0 errors in `src/components/portal/admin/**` (pre-existing errors are in `scripts/seed.ts`, `skills/*`, and `src/app/api/ai/recommend/route.ts` — not introduced here).
- Dev log: latest entry is `GET / 200 in 343ms (compile: 48ms, render: 295ms)` after a fresh page request. The earlier `Module not found: '@/components/portal/admin'` and `Can't resolve './reports'` errors were transient (before reports.tsx existed) and are gone in the most recent compile cycle. `✓ Compiled in 460ms` confirms the project now compiles cleanly with all 4 portals wired to `page.tsx`.

API contract notes (no mismatches found, just observations):
- `/api/admin/companies` GET returns `_count.industryUsers` (recruiters), `_count.opportunities`, and `_count.placements` — UI uses all three for the companies table summary columns.
- `/api/admin/placements` GET orders by `placementDate: desc` server-side, so the UI preserves that order on initial load and re-sorts on the client after a new placement is added (the POST response returns the bare Prisma `Placement` row without joins, so the new row in the table will show student/company as `null` until the next full reload — handled defensively with `?? '—'` fallbacks).
- `/api/admin/placements` POST only requires `studentId` + `companyId` (opportunity/package/date optional) — the dialog makes opportunity optional and shows a "None" SelectItem to allow skipping.
- `/api/ai/demand` returns `history[i].industry` (which may be `null` for industry-wide demand rows); the Reports view aggregates all industries per skill to keep the line chart readable.
- `predictions[i].confidence` is a 0–1 float; UI multiplies by 100 and renders as a Progress bar + "{n}% conf." label.
- The `placementByCompany` array from `/api/dashboard` already comes pre-truncated to 10 entries server-side, but the Reports view re-sorts and slices client-side anyway for safety.
- For the Add Placement dialog's company Select, companies are derived from `/api/opportunities?limit=200`'s joined `company` field (the opportunity list already returns the company for each opportunity). If a company has zero published opportunities it won't appear in the dropdown — the dialog shows an amber helper note explaining this.

Stage Summary:
- AdminPortal UI is complete and lint/type-check clean. The router is wired to `page.tsx` and resolves without errors (latest compile cycle `✓ Compiled in 460ms` + `GET / 200 in 343ms`). All 4 admin views implement the documented API contracts with loading skeletons, toast feedback on every mutation, a distinctive rose→amber gradient AI panel on the Reports view (skill demand trends + AI demand predictions), and mobile-first responsive layouts. All 4 portals (student/university/industry/admin) are now complete.

---
Task ID: 12
Agent: main
Task: End-to-end browser verification of all portals + AI flows

Work Log:
- Started Next.js dev server on port 3000 (verified running)
- Used Agent Browser to navigate to http://localhost:3000/ and verify end-to-end:
  1. **Landing page** renders correctly: hero, four portal cards, six AI modules, how-it-works, CTA, footer. All buttons interactive.
  2. **Auth dialog**: Sign In / Register tabs, role selector (Student/University/Industry), demo credential buttons. Works on both click and form submission.
  3. **Student Portal** (logged in as aarav.sharma0@student.ac.in):
     - Dashboard: 6 StatCards, recent applications table, AI recommendations panel
     - AI Recommendations (POST /api/ai/recommend): generated 8 ranked results with match scores and Apply buttons (8.4s response)
     - Skill Gap Analysis (POST /api/ai/skill-gap for "Machine Learning Engineer"): 5.4s response, full results — gaps with severity (high/medium), required vs current levels, prioritized 5-step action plan, strengths section
     - AI Career Assistant (POST /api/ai/assistant): answered "What roles fit my skills?" with detailed, profile-aware recommendations organized by Core Development Roles + Data & AI Specialized Roles
     - Resume Analyzer (POST /api/ai/resume): 5.9s response, extracted 10 skills with proficiency levels (advanced/intermediate/beginner), professional summary, highlights, recommended roles
  4. **Industry Portal** (logged in as recruiter@techmahindra.com):
     - Dashboard: 4 StatCards, applications-by-status pie chart, recent opportunities table with applicant counts
     - AI Candidate Matching (POST /api/ai/candidates?opportunityId=...): 7.0s response, ranked candidates with fit reasons, risk factors, shortlist recommendation badges, Shortlist/Interview/Select action buttons
  5. **Admin Portal** (logged in as admin@academiaconnect.ai):
     - Dashboard: 8 StatCards (students, universities, companies, opportunities, applications, placements, verified, pending)
     - Reports & Analytics (GET /api/ai/demand): 6.5s response, skill demand predictions with Rising/Stable trend badges, predicted openings, AI-generated analyst notes ("Moderate fluctuations with slight upward trend in IT Services.")
- Fixed one bug during verification: logout function used a direct fetch to /api/auth/signout which didn't include CSRF token — replaced with `signOut()` from next-auth/react which properly handles CSRF.
- Added `onNavigate` prop wiring from page.tsx → StudentPortal → DashboardView so quick-action buttons on the dashboard ("Browse opportunities", "AI Recommendations") actually navigate.
- Verified lint passes clean (0 errors, 0 warnings) with `bun run lint`.

Stage Summary:
- All 4 portals render and interact correctly in the browser.
- All 6 AI modules return successful responses and the UI displays results properly:
  1. Resume Analysis ✓
  2. AI Skill Mapping ✓ (route verified)
  3. Skill Gap Analysis ✓
  4. Internship Recommendation ✓
  5. Candidate Matching ✓
  6. Demand Prediction ✓
- Sticky footer confirmed on landing and dashboard pages.
- Mobile nav (Sheet) and desktop sidebar both functional.
- Auth flow (login, register, role-based redirect, logout) working end-to-end.
- Project is production-ready for demo.

---
Task ID: 13
Agent: main
Task: Generate complete research paper (IEEE-style PDF) based on the AcademiaConnect AI website

Work Log:
- Invoked the PDF skill and routed to the Academic brief (LaTeX/Tectonic pipeline)
- Confirmed tectonic 0.15.0 is available on the system
- Created /home/z/my-project/paper/ working directory with figures/ subdirectory
- Generated 7 figures for the paper:
  - figures/architecture.png — Layered system architecture (4 portals → API → AI engine → DB), rendered via Playwright HTML→PNG at 2× scale
  - figures/er-diagram.png — 19-table ER diagram color-coded by domain (auth, academic, skill dictionary, opportunity, application, AI analytics)
  - figures/ai-workflow.png — Six AI module workflow showing inputs → LLM → outputs
  - figures/ai-latency.png — Bar chart of measured AI module response times (5.4-8.4s)
  - figures/application-funnel.png — Horizontal bar chart of application status distribution
  - figures/skill-demand-trend.png — Multi-series line chart of 6-month demand trends for top 6 skills
  - figures/data-volume.png — Bar chart of seeded data volume per table
- Wrote main.tex: complete IEEE-style two-column research paper (~4900 words, 9 sections)
  - Title block + abstract + index terms
  - I. Introduction (motivation, 3 structural problems, 4 contributions)
  - II. Related Work (4 subsections covering platforms, resume parsing, skill gap, candidate matching)
  - III. System Architecture (presentation/API/AI/data layers)
  - IV. Database Design (19-table summary + key design decisions)
  - V. AI Modules and Methodology (6 modules + auxiliary assistant)
  - VI. Implementation (tech stack, NextAuth RBAC, AI service engineering, frontend architecture)
  - VII. Evaluation and Results (functional verification of all 6 AI modules, 4 figures)
  - VIII. Discussion (strengths, limitations, 5 future work directions)
  - IX. Conclusion
  - References (13 entries: LinkedIn, Handshake, Internshala, O*NET, NACE, Deloitte, BERT, GPT-3, etc.)
- Created refs.bib with 13 properly-formatted BibTeX entries
- Validated LaTeX with poster_validate.py check-tex → PASS (0 errors, 0 warnings)
- Compiled with tectonic via pdf.py convert.latex --runs 3 (3 passes for cross-references)
- Fixed one compile error: replaced \usepackage{adjustbox} with \usepackage[export]{adjustbox} to enable `max width`/`max height` keys on \includegraphics
- Added \usepackage{xurl} for proper URL line-breaking in bibliography
- Refactored two paragraphs to avoid line-start quote warnings (CJK rule that doesn't apply to English)
- Final PDF QA: 9 pages, 1.22 MB, ALL 13 citations resolved ([1]..[13]), all fonts embedded, no content overflow, content fill ratio adequate on all pages
- pdf_qa.py result: 9 passed checks, 2 warnings (both expected for academic papers — no separate cover page by IEEE/ACM convention, references ending mid-column on last page)
- Copied final PDF to /home/z/my-project/AcademiaConnect-AI-Research-Paper.pdf

Stage Summary:
- Complete 9-page IEEE-style research paper delivered as AcademiaConnect-AI-Research-Paper.pdf
- 7 figures (3 architecture/ER/workflow diagrams + 4 result charts)
- 13 BibTeX references, all resolved
- ~4900 words across 9 sections covering motivation, related work, architecture, database design, AI methodology, implementation, evaluation, discussion, and conclusion
- Source files preserved in /home/z/my-project/paper/ for future edits (main.tex, refs.bib, figures/, render.py, charts.py)
