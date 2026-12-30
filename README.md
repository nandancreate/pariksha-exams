# Govt Exam Tracker & Year-Wise PYQ Platform (Karnataka + Central)

A minimalistic, high-utility platform for tracking **Karnataka State** and **Central Government** exams alongside a structured, year-wise **Previous Year Question (PYQ)** archive and interactive practice engine.

---

## 1. Design Philosophy: Zero AI Slop

This project follows a strict **Swiss / Editorial Utility** design system (inspired by GOV.UK, Linear, and Notion):

- **No AI Slop:** No purple/neon gradients, no glassmorphism, no glowing borders, no generic hero taglines, no bloated KPI dashboards.
- **Typography-First:** `Inter` / `Geist` for UI, `Noto Sans Kannada` for bilingual Karnataka papers, and `JetBrains Mono` (`tabular-nums`) for dates, cutoffs, marks, and countdowns.
- **Calm, High-Contrast Palette:**
  - Background: `#FAFAFA` | Surface: `#FFFFFF` | Hairline Borders: `1px solid #E5E7EB`
  - Primary Ink: `#111827` | Muted Text: `#6B7280`
  - Single Accent: `#1E3A8A` (Deep Indigo) for primary actions only.
  - Semantic Status Dots: Green (Application Open), Amber (Closing Soon), Gray (Closed / Archived).
- **Keyboard & Speed:** Global `Cmd/Ctrl + K` search across all exams, notifications, and PYQs.

---

## 2. Core Features & Scope

### A. Exam Lifecycle Tracker
- **Karnataka Exams:** KPSC (KAS, FDA, SDA, Group C), KEA (PDO, Village Accountant), KSP (PSI, Constable), Karnataka TET / GPSTR.
- **Central Exams:** UPSC (CSE, CDS, NDA, CAPF), SSC (CGL, CHSL, MTS, GD), IBPS / SBI (PO, Clerk), RRB (NTPC, Group D, ALP).
- **Stage Pipeline:** `Upcoming` → `Notification Out` → `Application Open` → `Admit Card` → `Exam Date` → `Answer Key` → `Result`.
- **Utility Tools:**
  - **Eligibility Checker:** Age limits, educational qualification, and category-wise relaxation (Karnataka `GM / 2A / 2B / 3A / 3B / SC / ST` & Central `UR / OBC / EWS / SC / ST`).
  - **Calendar Export:** One-click `.ics` download for application deadlines and exam dates.

### B. Year-Wise PYQ Engine (2015–2026)
- **Hierarchy:** `Exam` → `Stage/Tier` → `Year` → `Shift / Paper` → `Subject / Topic`.
- **Dual Modes:**
  1. **Clean Reader Mode:** Side-by-side or inline question paper with official/revised answer keys and downloadable original PDF.
  2. **Interactive Practice / Mock Mode:** Timed session with exam-accurate negative marking (e.g., `-1/3` for UPSC/KPSC, `-1/4` for SSC), question palette, and instant topic-wise accuracy breakdown.
- **Bilingual Support:** English + Kannada toggle for KPSC/KEA/KSP papers.

---

## 3. PYQ Collection & Ingestion Plan

1. **Source Registry:** Target official portals first (`kpsc.kar.nic.in`, `cetonline.karnataka.gov.in`, `upsc.gov.in`, `ssc.gov.in`, `rrbcdg.gov.in`).
2. **Download & Archive:** Fetch official question paper PDFs + official final answer keys; store raw PDFs in S3-compatible object storage (Cloudflare R2 / Supabase Storage).
3. **Extraction Pipeline (Python):**
   - Digital PDFs: Extract layout-aware text and question blocks using `PyMuPDF` (`fitz`).
   - Scanned PDFs (common in older KPSC/KEA papers): Run `Tesseract OCR` with `eng+kan` language packs.
   - Normalize into a strict JSON schema (`question_en`, `question_kn`, `options[]`, `correct_option`, `year`, `exam_slug`, `subject`, `paper_id`).
4. **Verification Queue:** Flag low-confidence OCR/parsed questions (e.g., missing options or unmatched answer key) in a lightweight admin review UI before publishing.

---

## 4. Tech Stack (100% Free Tier)

Every service in this stack runs on **$0/month free tiers** with no paid servers required:

| Layer | Free-Tier Choice | Free Limits & Notes |
| :--- | :--- | :--- |
| **Frontend & API** | **Next.js (App Router, TS) on Vercel Hobby** | $0/mo, native Next.js SSR/RSC & API routes (or **Cloudflare Pages** for unlimited bandwidth). |
| **Styling** | **Tailwind CSS + stripped shadcn/ui** | Open-source, zero runtime cost. |
| **Database & Search** | **Neon (or Supabase) Free PostgreSQL + Drizzle ORM** | 500 MB storage (~100k+ text PYQs easily fit in <50 MB). Uses built-in Postgres `tsvector` for search ($0). |
| **PDF Storage** | **Cloudflare R2** *(or Supabase Storage / GitHub Releases)* | R2: 10 GB free & $0 egress. No-card alternative: Supabase Storage (1 GB free) or public GitHub Releases. |
| **PYQ Ingestor & OCR** | **Python 3.12 (`httpx`, `PyMuPDF`, `pytesseract`)** | Runs locally or on **GitHub Actions** (`ubuntu-latest` with `tesseract-ocr-kan` + `tesseract-ocr-eng`). |
| **Scheduled Sync** | **GitHub Actions Cron** | 2,000 free mins/mo (private repo) or unlimited (public repo). Zero VPS cost. |
| **User Bookmarks** | **`localStorage` first** *(optional Supabase Auth later)* | Instant zero-login UX and zero auth vendor lock-in. |
| **Testing** | **Vitest + Playwright + Pytest** | Runs locally and in GitHub Actions CI for $0. |

---

## 5. Project Architecture

```text
exams/
├── apps/
│   └── web/                      # Next.js App Router application
│       ├── src/app/
│       │   ├── (tracker)/        # Exam tracker table, filters, eligibility checker
│       │   ├── pyq/              # Year-wise PYQ browser, reader & mock test engine
│       │   ├── admin/            # Low-confidence PYQ review & exam status editor
│       │   └── api/              # REST endpoints (exams, pyqs, mock-submit, ics)
│       ├── src/components/       # Minimal UI primitives (CommandPalette, DataTable, etc.)
│       └── src/lib/              # Scoring rules, date/countdown helpers, search
├── packages/
│   └── db/                       # Shared Drizzle ORM schema & migrations
│       ├── src/schema.ts         # exams, exam_cycles, pyq_papers, questions, attempts
│       └── src/seed.ts           # Initial Karnataka + Central exam catalog
├── services/
│   └── ingestor/                 # Python PYQ & notification ingestion service
│       ├── scrapers/             # Per-board adapters (kpsc.py, kea.py, upsc.py, ssc.py)
│       ├── parser/               # PyMuPDF + Tesseract (eng+kan) PDF-to-JSON pipeline
│       └── tests/                # Pytest fixtures for sample PDFs
├── tests/
│   └── e2e/                      # Playwright E2E & visual sanity tests
└── README.md
```

### Core Database Schema (`packages/db/src/schema.ts`)
- `exams`: `id`, `slug`, `name`, `board` (`KPSC | KEA | KSP | UPSC | SSC | IBPS | RRB`), `level` (`STATE_KA | CENTRAL`), `negative_marking_ratio`, `official_url`.
- `exam_cycles`: `id`, `exam_id`, `year`, `status`, `notification_date`, `apply_start`, `apply_end`, `exam_date`, `notification_pdf_url`.
- `pyq_papers`: `id`, `exam_id`, `year`, `stage` (`Prelims | Mains | Tier-1`), `shift`, `language` (`en | kn | bilingual`), `pdf_url`, `answer_key_url`.
- `questions`: `id`, `paper_id`, `q_number`, `question_en`, `question_kn`, `options_json`, `correct_option`, `subject`, `explanation`, `verified`.

---

## 6. Agent / Swarm Deployment Plan (`$swarm`)

To build and verify the platform in parallel without merge conflicts, deploy **5 specialized worker agents** (coordinated by the main agent):

| Agent ID | Role | Owned Paths | Responsibilities |
| :--- | :--- | :--- | :--- |
| **`db-core`** | Database & Monorepo Architect | `package.json`, `pnpm-workspace.yaml`, `packages/db/` | Initialize monorepo, Drizzle schema, Postgres setup, and seed Karnataka + Central exam metadata. |
| **`pyq-ingestor`** | Python Scraper & OCR Engineer | `services/ingestor/` | Build official portal scrapers (KPSC, KEA, UPSC, SSC), PyMuPDF + Tesseract (`eng+kan`) parser, and Pydantic JSON validator. |
| **`api-server`** | Backend & Scoring Engineer | `apps/web/src/app/api/`, `apps/web/src/lib/` | Build exam filter APIs, category/age eligibility engine, year-wise PYQ queries, negative-marking mock scorer, and `.ics` generator. |
| **`ui-minimal`** | Minimalist Frontend Engineer | `apps/web/src/app/`, `apps/web/src/components/` | Build the zero-AI-slop UI: `Cmd+K` palette, Exam Tracker table, Year-Wise PYQ Explorer, Distraction-Free Mock/Reader, and EN/KN toggle. |
| **`qa-tester`** | Testing & Verification Agent | `tests/e2e/`, `apps/web/**/*.test.ts`, `services/ingestor/tests/` | Write & run Vitest (unit/API), Pytest (PDF parser), and Playwright E2E tests continuously as features land; verify mobile layout & zero console errors. |

### Execution Order
1. **Phase 1 (Foundation):** `db-core` sets up the monorepo + DB schema while `pyq-ingestor` builds the Python PDF parser in parallel.
2. **Phase 2 (Core Features):** `api-server` and `ui-minimal` build backend endpoints and minimalist UI against the shared `packages/db` contract.
3. **Phase 3 (Continuous QA):** `qa-tester` runs Vitest, Pytest, and Playwright E2E suites after each feature drop and blocks release on any failing test or layout regression.

---

## 7. Free-Tier Deployment & Local Run

### Local Development ($0, No DB Required to Start)
The web app automatically falls back to the typed seed catalog in `packages/db/src/seed.ts` when `DATABASE_URL` is unset:

```bash
pnpm install
pnpm build
pnpm dev
```

To connect a local or free-tier PostgreSQL database:
```bash
cp .env.example .env
# Set DATABASE_URL in .env
pnpm db:push
pnpm db:seed
```

### Free-Tier Production Stack ($0/month)
1. **Database (Neon or Supabase Free):** Create a free PostgreSQL database, copy `DATABASE_URL`, and run `pnpm db:push && pnpm db:seed`.
2. **Frontend & API (Vercel Hobby):** Import the repository, set Root Directory to `apps/web`, and add `DATABASE_URL` (plus optional `ADMIN_SECRET` for `/admin`) in Environment Variables.
3. **Scheduled Sync (GitHub Actions):** Add `DATABASE_URL` to repository Secrets; `.github/workflows/sync-exams.yml` runs daily with `tesseract-ocr-eng` and `tesseract-ocr-kan`, and `.github/workflows/ci.yml` verifies builds and tests on every push.

### PYQ Ingestor & Live DB Sync (`services/ingestor/`)
```bash
cd services/ingestor
pip install -r requirements.txt

# 1. Verify Neon / Supabase / local Postgres schema readiness (safe dry-run if DATABASE_URL is unset)
python cli.py check-db

# 2. Scrape official exam portals (KPSC, KEA, UPSC, SSC)
python cli.py scrape --board all --output scraped.json

# 3. Parse a PYQ PDF + answer key into structured JSON (PyMuPDF + Tesseract eng+kan OCR)
python cli.py parse --pdf samples/kpsc_kas_2024_sample.pdf --exam-slug kpsc-kas --year 2024 --stage Prelims --answer-key samples/kpsc_kas_2024_answer_key.txt --output parsed.json

# 4. Dry-run or apply to Postgres
python cli.py push-db --input parsed.json --dry-run
python cli.py push-db --input parsed.json
```
