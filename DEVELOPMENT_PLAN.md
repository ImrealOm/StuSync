# StuSync — Complete Development Plan & Roadmap

> **Tagline:** By Students, For Students.
> **Event Format:** 12-Hour College Hackathon
> **Core Mission:** Community-driven student-to-student academic resource sharing across colleges, courses, branches, semesters, subjects, and units.

---

## 1. Product Vision & Guardrails

StuSync enables college students to discover, upload, and organize academic materials contributed by peers:

- Lecture notes & handwritten summaries
- Previous Year Question Papers (PYQs)
- Solved & template assignments
- Practical lab manuals & viva guides
- Reference sheets & syllabus breakdowns

### Hard Architectural Constraints

1. **Zero Cost / Free-Tier Only:** Supabase Free Tier (Auth, PostgreSQL, Storage) + Vercel Free Tier (SPA static hosting).
2. **No Paid APIs or Billing:** Zero external paid services, payment gateways, or metered third-party APIs.
3. **No AI Features (Current Scope):** Purely structured peer-contributed catalog, deterministic search, and metadata filtering.
4. **One Responsive Codebase:** Mobile-first responsive web UI that works cleanly on phones, tablets, and desktops.
5. **Community-Driven Ownership:** Students are first-class contributors; no dependency on institutional admin approvals to function.

---

## 2. Database-Driven Academic Hierarchy

The platform models a strict 7-level hierarchy stored entirely in PostgreSQL so new institutions or curricula can be added via database inserts without touching frontend code:

```text
College
  └── Degree Course (e.g., B.Tech, B.Sc, BCA, M.Tech)
        └── Branch (e.g., Computer Science, Mechanical, ECE)
              └── Semester (e.g., Semester 1 .. Semester 8)
                    └── Subject (e.g., CS301 - Data Structures)
                          └── Unit (e.g., Unit 1 - Asymptotic Analysis & Arrays)
                                └── Study Material (Notes / PYQ / Assignment / Lab Manual)
```

### Planned PostgreSQL Schema (Supabase)

| Table | Key Columns | Relationships & Indexes |
| :--- | :--- | :--- |
| `colleges` | `id (uuid pk)`, `name`, `short_code (unique)`, `city`, `state`, `created_at` | Root entity |
| `degree_courses` | `id (uuid pk)`, `college_id (fk)`, `name`, `short_code`, `duration_semesters`, `created_at` | `UNIQUE (college_id, short_code)` |
| `branches` | `id (uuid pk)`, `degree_course_id (fk)`, `name`, `short_code`, `created_at` | `UNIQUE (degree_course_id, short_code)` |
| `semesters` | `id (uuid pk)`, `branch_id (fk)`, `semester_number`, `label`, `created_at` | `UNIQUE (branch_id, semester_number)` |
| `subjects` | `id (uuid pk)`, `semester_id (fk)`, `code`, `name`, `credits`, `created_at` | `UNIQUE (semester_id, code)` |
| `units` | `id (uuid pk)`, `subject_id (fk)`, `unit_number`, `title`, `description`, `created_at` | `UNIQUE (subject_id, unit_number)` |
| `profiles` | `id (uuid pk -> auth.users)`, `full_name`, `college_id`, `branch_id`, `graduation_year`, `avatar_url`, `created_at` | Student contributor profile |
| `study_materials` | `id (uuid pk)`, `unit_id (fk)`, `uploader_id (fk -> profiles)`, `title`, `description`, `category`, `file_path`, `file_name`, `file_size_bytes`, `mime_type`, `academic_year`, `download_count`, `upvote_count`, `created_at` | Indexed on `(unit_id, category)` + full-text index on `title, description` |
| `material_votes` | `material_id (fk)`, `user_id (fk)`, `created_at` | `PRIMARY KEY (material_id, user_id)` |
| `material_bookmarks` | `material_id (fk)`, `user_id (fk)`, `created_at` | `PRIMARY KEY (material_id, user_id)` |
| `material_reports` | `id (uuid pk)`, `material_id (fk)`, `reporter_id (fk)`, `reason`, `status`, `created_at` | Community moderation signal |

### Storage Bucket Layout (`study-materials`)

- **Bucket:** `study-materials` (public-read or signed-download depending on privacy rules; public-read via CDN URLs minimizes Edge/Auth overhead on the free tier).
- **Object Key Convention:**
  `{college_id}/{degree_course_id}/{branch_id}/{semester_id}/{subject_id}/{unit_id}/{material_id}_{safe_filename}`
- **File Guardrails:** Max `25 MB` (configurable via `VITE_MAX_UPLOAD_SIZE_MB`) and strict MIME allowlist (`application/pdf`, `image/png`, `image/jpeg`, `application/vnd.openxmlformats-officedocument.*`).

### Row Level Security (RLS) Strategy

- **Hierarchy Tables (`colleges` → `units`):** Public `SELECT` for everyone so prospective or anonymous students can browse freely; controlled `INSERT` policies for authenticated contributors (or curated RPCs preventing duplicates).
- **`study_materials`:** Public `SELECT`; authenticated `INSERT` enforcing `auth.uid() = uploader_id`; `UPDATE`/`DELETE` restricted to `auth.uid() = uploader_id`.
- **`profiles`:** Public `SELECT` of contributor display name/college/branch; `INSERT`/`UPDATE` restricted to `auth.uid() = id`.
- **`material_votes` & `material_bookmarks`:** Authenticated `INSERT`/`DELETE` scoped to `auth.uid() = user_id`.

---

## 3. 12-Hour Hackathon Execution Roadmap

### Phase 1 — Project Foundation & Architecture *(Hours 0:00 – 1:30 · Completed)*
- Initialize React + TypeScript + Vite workspace.
- Install Tailwind CSS v4, Shadcn UI helpers, Lucide React, React Router, and Supabase JS client.
- Establish scalable feature-sliced directory layout (`app/`, `components/layout/`, `components/ui/`, `config/`, `features/`, `hooks/`, `lib/`, `pages/`, `types/`).
- Implement responsive accessible `AppShell`, `Header` (with native Popover mobile menu), `Footer`, and `PageContainer`.
- Configure `.env.example`, `vercel.json`, `README.md`, `DEVELOPMENT_PLAN.md`, and initialize Git.

### Phase 2 — Supabase Schema, RLS, Storage & Seed Data *(Hours 1:30 – 3:30)*
- Write idempotent SQL migrations (`supabase/migrations/`) for the 7-level hierarchy, contributor profiles, votes, bookmarks, and reports.
- Configure Row Level Security policies and Storage bucket policies for `study-materials`.
- Create RPC helpers (e.g., `increment_download_count`, vote toggle triggers).
- Seed realistic initial data (sample colleges, degree courses, branches, semesters, subjects, and units) to validate dynamic loading without frontend edits.

### Phase 3 — Student Authentication & Profile Onboarding *(Hours 3:30 – 5:30)*
- Build `AuthContext` / `useAuth` hook backed by `supabase.auth`.
- Implement Email + Password sign-up / sign-in (and optional Google OAuth if configured in Supabase free tier).
- Build student profile setup (`full_name`, home `college`, `branch`, `graduation_year`) for fast default filtering.
- Add protected route wrapper (`RequireAuth`) for `/upload` and `/profile` actions.

### Phase 4 — Database-Driven Hierarchy Browser & Search *(Hours 5:30 – 8:00)*
- Implement cascading hierarchy selectors (`College → Degree Course → Branch → Semester → Subject → Unit`) backed by Supabase queries and URL search params (`?college=...&course=...&branch=...&sem=...&subject=...&unit=...`) so links are shareable.
- Build material listing cards displaying title, category badge (`Notes`, `PYQ`, `Assignment`, `Lab Manual`), academic year, file size, contributor name, upvotes, and download count.
- Add client/Postgres keyword search and category filter chips.

### Phase 5 — Student Material Upload & File Preview *(Hours 8:00 – 10:00)*
- Build multi-step or unified upload form reusing the cascading hierarchy selector.
- Support creating missing `Unit` (or `Subject` via safe slug/code check) if needed while preventing duplicates.
- Validate file size (`<= VITE_MAX_UPLOAD_SIZE_MB`) and MIME type on client + Storage RLS.
- Upload file to Supabase Storage, insert metadata row in `study_materials`, and handle rollback if DB insert fails.
- Build inline PDF/image preview modal (`<dialog>` / viewer) and reliable download tracking.

### Phase 6 — Community Engagement & Trust Signals *(Hours 10:00 – 11:00)*
- Implement upvote toggle (`material_votes`) with optimistic UI updates.
- Implement personal saved materials (`material_bookmarks`) and contributor profile page showing uploaded materials & total helpful upvotes.
- Add lightweight broken/spam material reporting (`material_reports`).

### Phase 7 — Responsive QA, Accessibility Audit & Free-Tier Deployment *(Hours 11:00 – 12:00)*
- Verify mobile (360px+) and desktop layouts, keyboard navigation, contrast, and loading/error/empty states.
- Run `npm run typecheck`, `npm run lint`, and `npm run build`.
- Deploy frontend to **Vercel Free Tier** with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or legacy `VITE_SUPABASE_ANON_KEY`) environment variables configured.
- Smoke-test live authentication, upload, download, and deep-link routing on the deployed Vercel URL.

---

## 4. Post-Hackathon Scalability Roadmap

- **Community Hierarchy Expansion:** Peer-proposed college/branch/subject additions with threshold verification to keep taxonomy clean.
- **Duplicate Detection:** Client-side SHA-256 file hashing stored in `study_materials` to warn students before re-uploading identical PDFs (saves Supabase Free Tier storage).
- **Syllabus Packs & Collections:** Curated semester exam prep bundles linking PYQs + unit notes.
- **PWA / Offline Caching:** Cache recently viewed PDFs/notes locally for low-connectivity campus environments.
