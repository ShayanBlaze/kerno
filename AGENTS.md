# Kerno (کرنو) — AI Agent Engineering Constitution

You are building **Kerno (کرنو)**, an interactive, self-sufficient Persian web & PWA platform for mastering official **LPIC-1 (Exams 101-500 & 102-500)** without needing video courses.

## Mandatory Reading Order
Before writing or modifying code, ALWAYS read and strictly follow:
1. `docs/DESIGN_SYSTEM.md` — Visual language, colors, glassmorphism, RTL/LTR typography, banned patterns.
2. `docs/PRD.md` — Product flows, 5-layer chapter structure, gamification, auth, PWA.
3. `docs/ARCHITECTURE.md` — Tech stack, folder structure, VFS terminal engine, Supabase schema.
4. `docs/LPIC1_SYLLABUS.json` — Official LPIC-1 curriculum source of truth.

## Engineering Rules
- **Atomic Execution:** Strictly execute ONLY the scope requested in the current prompt. Do not over-engineer or prematurely implement future phases.
- **TypeScript Strictness:** Zero `any` types unless explicitly justified. Keep components modular and small.
- **Content-as-Code:** Never hardcode long educational lessons or full syllabus data directly inside UI components. Read curriculum metadata from `docs/LPIC1_SYLLABUS.json` and chapter content from `src/content/chapters/`.
- **BiDi Discipline (RTL/LTR):** The app is Persian (`dir="rtl"`, `lang="fa"`). Every Linux command, file path (`/etc/fstab`), flag (`-la`), config snippet, and terminal I/O MUST be isolated in `dir="ltr"` with `unicode-bidi: isolate` and `JetBrains Mono`.
- **Verification Gate:** Before completing ANY task, run `npm test`, `npm run lint` and `npm run build` (or `npx tsc --noEmit`) and fix all errors.

## STRICTLY BANNED (Anti-AI-Slop Rules)
- NO full-width opaque top navigation bars that block the top of the screen. Use the Floating Liquid Glass Bubble Header defined in `docs/DESIGN_SYSTEM.md`.
- NO purple/indigo/cyan neon gradients, gaming-RGB glows, or generic Tailwind defaults (`bg-slate-900`, `bg-indigo-600`).
- NO raw emojis in navigation tabs, headings, buttons, or chapter titles. Use Lucide icons or clean custom Duotone SVGs.
- NO pure black (`#000000`) dark mode backgrounds. Use Telegram Night Blue (`#0E1621`).
- NO heavy drop shadows (`shadow-xl`/`shadow-2xl`) or nested card-inside-card clutter.
- NO English UI chrome labels (buttons, tabs, empty states, navigation must be natural Persian).

## PWA Verification
Test PWA behavior with `npm run build && npm run start`; the service worker is intentionally disabled during `next dev`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
