# AcademiaConnect AI — MERN-Style Full-Stack Platform

An AI-powered academia–industry collaboration platform connecting universities, students, industries and placement cells. Built with a MERN-style architecture (MongoDB-ready data layer, Express-style controllers/routes/middleware organisation, React frontend, Node.js runtime) running on Next.js 16.

## Features

- **Four role-based portals**: Student, University, Industry, Admin
- **Six AI modules**: Resume Analysis, Skill Mapping, Skill Gap Analysis, Internship Recommendation, Candidate Matching, Demand Prediction
- **Email verification** on registration (SMTP or dev console mode)
- **Resume upload** (PDF/DOCX/TXT) with text extraction + AI analysis
- **MySkills** management with deduplication + AI recommendation invalidation
- **Browse Opportunities** with filters (role, skills, company, location, type, experience) + bookmarking
- **AI Recommendations** connected to actual user skills + actual opportunity skills (LLM + weighted match)
- **Custom ML Model** for resume analysis — trained on Kaggle synthetic-resume dataset (11K resumes, 91.9% role accuracy)
- **JWT auth + RBAC** via NextAuth.js with bcrypt password hashing
- **Responsive UI** (mobile-first, shadcn/ui, Tailwind CSS 4)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Next.js 16 (App Router), TypeScript 5, Tailwind CSS 4, shadcn/ui |
| Backend | Node.js, Next.js Route Handlers (Express-style controllers/routes/middleware) |
| Database | SQLite (dev) → MongoDB (prod) via Prisma ORM |
| Auth | NextAuth.js v4 (JWT), bcrypt |
| AI (LLM) | z-ai-web-dev-sdk (deep resume analysis, recommendations, skill gap) |
| AI (Custom ML) | Python FastAPI + scikit-learn — TF-IDF + Logistic Regression on Kaggle dataset |
| Email | Nodemailer (SMTP or dev console) |
| File processing | pdf-parse (PDF), mammoth (DOCX) |

## Project Structure (MERN-style)

```
academiaconnect-ai/
├── prisma/
│   └── schema.prisma              # 21 Prisma models (MongoDB-portable)
├── src/
│   ├── app/
│   │   ├── api/                   # REST API routes (controllers)
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/   # NextAuth handler
│   │   │   │   ├── register/        # POST /api/auth/register
│   │   │   │   ├── verify-email/    # GET/POST /api/auth/verify-email
│   │   │   │   └── resend-verification/
│   │   │   ├── resumes/
│   │   │   │   ├── upload/          # POST /api/resumes/upload (multipart)
│   │   │   │   ├── [id]/download/   # GET /api/resumes/[id]/download
│   │   │   │   └── [id]/            # DELETE /api/resumes/[id]
│   │   │   ├── opportunities/
│   │   │   │   ├── saved/           # GET bookmarked opportunities
│   │   │   │   └── [id]/bookmark/   # POST/DELETE bookmark
│   │   │   ├── ai/{resume,skill-gap,recommend,candidates,demand,mapping,assistant}/
│   │   │   ├── students/, skills/, applications/, university/, industry/, admin/, dashboard/, me/
│   │   ├── layout.tsx
│   │   └── page.tsx                # Single-page app entry (the only visible route)
│   ├── server/                    # MERN-style backend layer
│   │   ├── controllers/           # Business logic (auth.ts, ...)
│   │   ├── services/              # Email, file extraction
│   │   │   ├── email.ts           # Nodemailer service
│   │   │   └── resume-extractor.ts # PDF/DOCX text extraction
│   │   ├── middleware/            # Auth guards, validation (via lib/api-auth.ts)
│   │   ├── models/                # Prisma model wrappers (extensible)
│   │   └── utils/                 # Tokens, errors, validation, file validation
│   ├── lib/
│   │   ├── ai/                    # AI engine (LLM wrapper + 6 modules + weighted match)
│   │   ├── auth.ts                # bcrypt password hashing
│   │   ├── auth-options.ts        # NextAuth config (credentials + RBAC)
│   │   ├── api-auth.ts            # requireRole/requireStudent/... guards
│   │   ├── db.ts                  # Prisma client singleton
│   │   └── session.tsx            # React context for current user
│   └── components/                # Frontend (student/university/industry/admin portals)
├── scripts/
│   ├── seed.ts                    # Seed demo data
│   └── mark-verified.ts           # Mark existing users as email-verified
├── uploads/resumes/               # Secure resume file storage (gitignored)
├── .env.example
└── package.json
```

## Setup & Installation

### Prerequisites
- Node.js 20+ (or Bun 1.3+)
- A MongoDB instance (optional — defaults to SQLite for zero-config dev)

### Step 1: Install dependencies
```bash
bun install
# or: npm install
```

### Step 2: Configure environment
```bash
cp .env.example .env
# Edit .env — set NEXTAUTH_SECRET to a long random string
# Optional: set SMTP_URL for email verification (otherwise dev console mode)
```

### Step 2b: Configure the Z.ai SDK (REQUIRED for LLM features)

The `z-ai-web-dev-sdk` reads its config from a **`.z-ai-config`** JSON file (not from `.env`). This is required for LLM-powered features (resume deep analysis, AI recommendations, skill gap analysis, career assistant).

```bash
cp .z-ai-config.example .z-ai-config
# Edit .z-ai-config — replace placeholder values with your real Z.ai API credentials
```

The `.z-ai-config` file format:
```json
{
  "baseUrl": "https://internal-api.z.ai/v1",
  "apiKey": "YOUR_ZAI_API_KEY",
  "chatId": "YOUR_CHAT_ID",
  "userId": "YOUR_USER_ID",
  "token": "YOUR_JWT_TOKEN"
}
```

The SDK searches for this file in this order:
1. `{project_root}/.z-ai-config` ← create it HERE
2. `{home_directory}/.z-ai-config`
3. `/etc/.z-ai-config`

> **Without this file**: LLM features will be unavailable, but the app still works — the custom Python ML model (port 8001) handles skill extraction and role classification independently. Resume analysis will show "limited mode" with model-predicted role + skills, but without LLM-generated improvement suggestions or missing skills.

### Step 3: Set up the database

**Option A — SQLite (default, zero-config):**
```bash
bun run db:push
```

**Option B — MongoDB (production MERN):**
1. Edit `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "mongodb"            # was "sqlite"
     url      = env("DATABASE_URL")
   }
   ```
2. Edit `.env`:
   ```
   DATABASE_URL="mongodb+srv://<user>:<password>@<cluster>/academiaconnect?retryWrites=true&w=majority"
   ```
3. Push schema:
   ```bash
   bun run db:push
   ```

### Step 4: Seed demo data
```bash
bun run scripts/seed.ts
```

This creates:
- 56 skills, 3 universities, 8 companies, 24 students, 22 opportunities
- Demo accounts (all pre-verified for convenience):

| Role | Email | Password |
|---|---|---|
| Student | `aarav.sharma0@student.ac.in` | `student123` |
| University | `info@nit-surat.ac.in` | `uni12345` |
| Industry | `recruiter@techmahindra.com` | `recruiter123` |
| Admin | `admin@academiaconnect.ai` | `admin123` |

### Step 5: Run the dev server
```bash
bun run dev
# App runs on http://localhost:3000
```

### Step 6: Configure email (optional, for verification)

**Dev mode (default):** When `SMTP_URL` is empty, verification emails are logged to the server console and the verification link is returned in the register/resend API response as `devPreviewUrl`. The frontend shows this link as "Dev mode: click to verify".

**Production:** Set these in `.env`:
```
SMTP_URL="smtps://your.email@gmail.com:your-app-password@smtp.gmail.com:465"
SMTP_FROM="AcademiaConnect AI <no-reply@yourdomain.com>"
```
For Gmail, use an App Password (not your regular password): https://support.google.com/accounts/answer/185833

## API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register + send verification email |
| POST | `/api/auth/verify-email` | Verify email with token (body: `{token}`) |
| GET | `/api/auth/verify-email?token=...` | Verify email via link |
| POST | `/api/auth/resend-verification` | Resend verification email (body: `{email}`) |
| GET/POST | `/api/auth/[...nextauth]` | NextAuth sign in / sign out |

### Resumes
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/resumes/upload` | Upload PDF/DOCX/TXT (multipart, max 5MB) |
| POST | `/api/resumes` | Paste resume text directly |
| GET | `/api/resumes` | List user's resumes |
| GET | `/api/resumes/[id]/download` | Download original file |
| DELETE | `/api/resumes/[id]` | Delete resume + file + orphan skills |

### Opportunities
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/opportunities?q=&type=&location=&experience=&skills=&sort=&limit=` | List with filters |
| POST | `/api/opportunities` | Industry creates opportunity |
| GET | `/api/opportunities/[id]` | Get one |
| PATCH/DELETE | `/api/opportunities/[id]` | Update / delete |
| POST | `/api/opportunities/[id]/bookmark` | Save (bookmark) |
| DELETE | `/api/opportunities/[id]/bookmark` | Remove bookmark |
| GET | `/api/opportunities/saved` | List bookmarked |

### Student Skills
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/students/[id]/skills` | List student's skills |
| POST | `/api/students/[id]/skills` | Add/update skill (dedup + invalidates recs) |
| DELETE | `/api/students/[id]/skills?skillId=...` | Remove skill (invalidates recs) |

### AI Modules
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/resume` | Paste-text resume analysis |
| POST | `/api/ai/skill-gap` | Skill gap analysis (body: `{targetRole}`) |
| GET/POST | `/api/ai/recommend` | Get/generate AI recommendations |
| POST | `/api/ai/candidates?opportunityId=...` | AI candidate matching |
| GET | `/api/ai/demand` | Demand prediction |
| POST | `/api/ai/mapping?subjectId=...` | AI skill mapping |
| POST | `/api/ai/assistant` | Career Q&A chatbot |

## Security Features

- **Password hashing**: bcrypt with 10 salt rounds
- **JWT auth**: NextAuth.js HTTP-only cookies
- **RBAC**: Role-based access control enforced at every API route via `requireRole/requireStudent/requireUniversity/requireIndustry/requireAdmin` guards
- **Email verification**: Time-limited tokens (24h expiry), one-time use, audit trail
- **File upload validation**: Type (pdf/docx/txt), size (5MB max), sanitised filenames
- **Input sanitization**: All string inputs sanitised via `sanitizeString()` (null-byte stripping, length capping)
- **Authorisation checks**: Students can only access their own resumes/skills/applications
- **Secrets via env**: All secrets in `.env`, never exposed to frontend
- **SQL injection prevention**: Prisma parameterised queries throughout

## Migrating to True MERN (Express + MongoDB)

The codebase is structured so the migration to a standalone Express backend is mechanical:

1. **Database**: Already MongoDB-ready — see Step 3B above.
2. **Controllers**: `src/server/controllers/*.ts` are pure functions taking plain inputs and returning plain objects. Move them to an Express project as-is.
3. **Routes**: Each `src/app/api/*/route.ts` file maps directly to an Express route. Example:
   ```ts
   // Next.js route handler
   export async function POST(req: Request) { ... }
   // becomes:
   router.post('/resumes/upload', uploadMiddleware, controller.uploadResume)
   ```
4. **Middleware**: `src/lib/api-auth.ts` guards translate to Express middleware:
   ```ts
   // Next.js
   const r = await requireStudent(); if ('error' in r) return r.error
   // becomes:
   router.post('/skills', requireAuth, requireRole('student'), controller.addSkill)
   ```
5. **Frontend**: Update `fetch('/api/...')` to `fetch('${API_BASE}/...')` where `API_BASE` is your Express server URL.

## Scripts

```bash
bun run dev          # Start dev server (port 3000)
bun run lint         # ESLint check
bun run db:push      # Push schema to database
bun run db:generate  # Regenerate Prisma client
bun run db:migrate   # Create migration
bun run db:reset     # Reset database
bun run scripts/seed.ts           # Seed demo data
bun run scripts/mark-verified.ts  # Mark all users as email-verified (admin utility)
```

## License

MCA Final-Year Project — academic use.
