# Technical Architecture — Kerno (کرنو)

## 1. Tech Stack
- **Framework:** Next.js (App Router) + React + TypeScript (Strict)
- **Styling & Motion:** Tailwind CSS + Framer Motion + Lucide React
- **Backend & Auth:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) — Email & Password Auth + PostgreSQL with Row Level Security (RLS)
- **PWA:** `@serwist/next` + `serwist` + Web App Manifest
- **Hosting:** Vercel

## 2. Directory Structure
```text
kerno/
├── AGENTS.md
├── docs/
│   ├── PRD.md
│   ├── DESIGN_SYSTEM.md
│   ├── ARCHITECTURE.md
│   └── LPIC1_SYLLABUS.json
├── public/
│   ├── manifest.json
│   └── icons/                  # PWA icons (192x192, 512x512, maskable)
└── src/
    ├── app/
    │   ├── layout.tsx          # RTL root, Vazirmatn + JetBrains Mono, ThemeProvider
    │   ├── globals.css         # CSS Variables from DESIGN_SYSTEM.md
    │   ├── page.tsx            # Main Learning Path & Folder Dashboard
    │   ├── chapter/[id]/       # 5-Layer Chapter Workspace (e.g., /chapter/103.1)
    │   ├── auth/               # Email/Password Login & Register pages
    │   └── sw.ts               # Serwist PWA service worker
    ├── components/
    │   ├── layout/             # FloatingBubbleHeader, TelegramFolderTabs, MobileGlassDock
    │   ├── ui/                 # GlassButton, GlassCard, CodePill, TerminalBlock, DuotoneIcons
    │   ├── path/               # ChapterMap, TopicGroupCard, ProgressRing, StreakPill
    │   ├── learning/           # LessonRenderer, FlashcardDeck, InterviewPanel, ChapterCompleteModal
    │   └── terminal/           # InteractiveTerminal, MissionSidebar
    ├── content/
    │   └── chapters/           # Modular TypeScript/JSON chapter content files (e.g., 103.1.ts)
    ├── lib/
    │   ├── vfs/                # Simulated Linux Virtual File System & Command Engine
    │   ├── supabase/           # client.ts, server.ts, middleware.ts
    │   └── progress/           # LocalStorage + Supabase sync adapter
    └── types/
        └── curriculum.ts       # Core TypeScript schemas
```

## 3. Content-as-Code Schema (`src/types/curriculum.ts`)
Each LPIC-1 objective file (`src/content/chapters/<id>.ts`) exports a strongly typed `ChapterContent` object containing:
- `objectiveId`: string (matches `docs/LPIC1_SYLLABUS.json`, e.g., `"103.1"`)
- `estimatedMinutes`: number
- `lesson`: structured sections (`concept`, `commands`, `configFiles`, `examTips`, `pitfalls`)
- `lab`: initial VFS filesystem snapshot + ordered `missions[]` (prompt, hint, command validator / VFS state validator, xpReward)
- `flashcards`: array of `{ id, front, back, commandExample?, tag }`
- `interviewQuestions`: array of `{ id, type: "interview" | "scenario", question, difficulty, answer, keyTakeaway }`
- `goldenSummary`: `{ keyCommands: { cmd, desc }[], examTraps: string[], quickRecap: string[] }`

## 4. Simulated Linux Terminal Engine (`src/lib/vfs/`)
A lightweight, instant-loading TypeScript engine (zero WebAssembly cold-start on mobile):
- **Virtual File System (VFS):** Tree structure supporting directories, files, permissions (`rwxr-xr-x`), owners, timestamps, symlinks, and simulated `/proc`, `/etc`, `/var/log` files per lab.
- **Shell Parser:** Supports pipes (`|`), output redirection (`>`, `>>`), environment variables (`$PATH`, `$HOME`), and command history (`ArrowUp`/`ArrowDown`) + `Tab` autocomplete.
- **Supported Core Commands (Expandable per topic):** `pwd`, `ls`, `cd`, `cat`, `head`, `tail`, `grep`, `find`, `mkdir`, `touch`, `rm`, `cp`, `mv`, `chmod`, `chown`, `ln`, `echo`, `env`, `export`, `ps`, `kill`, `tar`, `gzip`, `man`, `help`, `clear`.
- **Validator:** Checks both command syntax/output and resulting VFS state after each command to automatically mark mission steps as completed.

## 5. Supabase Database Schema (Phase 2)
All tables use RLS (`auth.uid() = user_id`):
- `profiles`: `id (uuid PK)`, `display_name`, `xp (int)`, `streak_days (int)`, `last_active_date (date)`, `current_objective_id (text)`
- `objective_progress`: `user_id`, `objective_id`, `lesson_done (bool)`, `lab_done (bool)`, `flashcards_done (bool)`, `interview_done (bool)`, `completed_at`, `best_accuracy (int)`
- `flashcard_state`: `user_id`, `card_id`, `objective_id`, `status ('new' | 'review' | 'mastered')`, `next_review_at`
- `xp_logs`: `id`, `user_id`, `amount`, `source`, `objective_id`, `created_at`