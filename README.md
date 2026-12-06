# StuSync

> **By Students, For Students.**

StuSync is a community-driven academic resource sharing platform where college students share **notes**, **previous year question papers (PYQs)**, **assignments**, **practical lab manuals**, and other study materials. Students are the primary contributors and consumers — independent of teachers or college authorities.

---

## Core Technology Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling & UI:** Tailwind CSS v4, Shadcn UI (`new-york` conventions), Lucide React icons
- **Routing:** React Router v7 (`createBrowserRouter`)
- **Backend / Data / Auth / Storage:** Supabase (PostgreSQL, Auth, Storage — Free Tier)
- **Deployment:** Vercel (Free Tier static SPA with `vercel.json` rewrite)

---

## Architecture & Constraints

- **Zero additional development cost:** Free-tier services only (`Supabase` + `Vercel`).
- **No paid APIs or billing** and **no AI integrations** at this stage.
- **Single responsive codebase** targeting mobile and desktop browsers.
- **Database-driven academic hierarchy:**
  ```text
  College → Degree Course → Branch → Semester → Subject → Unit → Study Material
  ```
  Adding new colleges, degree courses, branches, semesters, subjects, or units is managed in PostgreSQL without modifying frontend code.

---

## Project Structure

```text
├── .env.example              # Environment variable template (copy to .env.local)
├── .gitignore                # Excludes node_modules, dist, and local .env files
├── components.json           # Shadcn UI CLI configuration
├── DEVELOPMENT_PLAN.md       # Complete 12-hour hackathon & post-hackathon roadmap
├── index.html                # Application document shell
├── package.json              # Scripts and dependencies
├── public/favicon.svg        # StuSync icon
├── src/
│   ├── app/
│   │   ├── AppProviders.tsx  # Top-level provider composition boundary
│   │   └── router.tsx        # React Router route table
│   ├── components/
│   │   ├── layout/           # AppShell, BrandLogo, Header, Footer, PageContainer, ThemeToggle
│   │   └── ui/               # Reusable UI primitives (Accordion, Badge, Button, Card, Input)
│   ├── config/
│   │   ├── env.ts            # Typed environment variable loader
│   │   └── site.ts           # Site metadata, tagline, nav items, hierarchy labels
│   ├── features/             # Feature-sliced domain modules
│   │   ├── auth/
│   │   ├── hierarchy/
│   │   ├── landing/          # Landing page sections (Hero, Problem, HowItWorks, Features, Preview, FAQ)
│   │   ├── materials/
│   │   └── profile/
│   ├── hooks/
│   │   └── useTheme.ts       # Dark/Light/System theme hook (Dark Mode default)
│   ├── lib/
│   │   ├── supabase.ts       # Safe Supabase client initialization
│   │   ├── theme.ts          # Theme resolution, persistence, and DOM sync helpers
│   │   └── utils.ts          # Tailwind class merging helper (cn)
│   ├── pages/                # Route pages (Home, Explore, Communities, Auth, Upload, 404)
│   ├── types/
│   │   └── academic.ts       # Domain interfaces for the 7-level hierarchy
│   ├── App.tsx               # Root router composition
│   ├── index.css             # Tailwind v4 setup, theme tokens, and accessible nav CSS
│   └── main.tsx              # Entry point with conditional Popover polyfill
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vercel.json               # SPA fallback rewrite for React Router
└── vite.config.ts            # Vite + React + Tailwind v4 + @/* path alias
```

---

## Getting Started

### 1. Prerequisites

- **Node.js** 20+ (tested on Node v24.19.0)
- **npm** 10+

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the template file and populate your free-tier Supabase credentials when ready:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

> **Note:** The foundation shell starts cleanly even before `.env.local` is configured (`src/lib/supabase.ts` guards against placeholder values).

### 4. Run the Development Server

```bash
npm run dev
```

Vite starts locally (typically at `http://localhost:5173`).

### 5. Useful Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Run TypeScript project build (`tsc -b`) and production bundle (`vite build`) |
| `npm run typecheck` | Type-check the TypeScript project without emitting output |
| `npm run lint` | Lint codebase with ESLint |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npm run test:supabase` | Run a real read-only connectivity check against Supabase (`public.colleges`) |

---

## Roadmap

See [DEVELOPMENT_PLAN.md](./DEVELOPMENT_PLAN.md) for the complete database schema plan, RLS security model, storage structure, and 12-hour hackathon milestone breakdown.
