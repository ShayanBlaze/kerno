# Product Requirements Document (PRD) — Kerno (کرنو)

## 1. Product Vision
Kerno is a high-craft, mobile-first web & installable PWA learning platform for **LPIC-1 (101-500 & 102-500)** in Persian. Users should be able to learn Linux deeply from scratch purely through Kerno—combining self-contained lessons, an in-browser Linux terminal simulator, spaced-repetition flashcards, interview preparation, and Duolingo-inspired progression—deployed on Vercel with Supabase persistence.

## 2. Target Experience & Aesthetic Pillars
- **iOS Liquid Glass Elegance:** Floating glass bubble headers, tactile translucent buttons, smooth spring physics.
- **Telegram-Grade Fluidity:** Folder-tab organization for instant switching between modes, eye-friendly Soft Light and Night Blue Dark palettes.
- **Duolingo-Grade Satisfaction:** Clear visual path showing exactly where the user is, rewarding micro-animations, XP, daily streaks, and celebratory chapter summaries—tasteful and clean, never cluttered or childish.

## 3. Core Navigation (Telegram Folder Paradigm)
Top/primary folder tabs with fluid animated indicator:
1. `مسیر یادگیری` (Learning Path — visual chapter progression map with current-position pin)
2. `آزمون ۱۰۱` (Exam 101-500 chapters — Topics 101 to 104)
3. `آزمون ۱۰۲` (Exam 102-500 chapters — Topics 105 to 110)
4. `فلش‌کارت` (Global & per-chapter spaced-repetition flashcard deck)
5. `مصاحبه و سناریو` (Real-world Linux troubleshooting & interview Q&A bank)
6. `آزمایشگاه` (Quick access to interactive simulated Linux terminal labs)

On mobile viewports, primary navigation adapts into a compact floating glass bottom dock plus horizontally scrollable folder pills.

## 4. The 5-Layer Chapter Experience
Every LPIC-1 objective (e.g., `103.1`) follows a structured, progressive workspace:
1. **درسنامه خودکفا (Self-Contained Persian Lesson):**
   - Deep conceptual explanation ("mental model" first, no shallow summaries).
   - Key commands with line-by-line flag explanations and copyable LTR terminal blocks.
   - Important config files, LPI exam notes, and common pitfalls.
2. **آزمایشگاه تعاملی (Interactive Terminal Sandbox):**
   - In-browser simulated Linux terminal (TypeScript VFS + command engine) with guided hands-on missions tied directly to the lesson.
   - Instant mission validation with helpful Persian hints and XP reward upon completion.
3. **فلش‌کارت‌های مرور (Chapter Flashcards):**
   - Smooth 3D flip cards covering commands, file paths, and concepts from the chapter.
   - Users rate each card (`بلدم` / `نیاز به مرور`) to schedule reviews.
4. **مصاحبه و سناریوهای واقعی (Interview & Real-World Scenarios):**
   - Practical job-interview questions and production failure scenarios related to the chapter, with expandable structured answers and diagnostic reasoning.
5. **کارت پایان فصل (Duolingo-Style Completion & Summary):**
   - Triggered when completing a chapter: celebratory animation + **Session Stats** (XP gained, mission accuracy, streak status, chapter mastery %) + **خلاصه طلایی فصل** (concise takeaway cheat-sheet of key commands & exam traps).

## 5. Accounts, Gamification & Persistence
- **Authentication:** Supabase Email & Password sign-up / sign-in (no OAuth/Google dependency). Allow guest preview mode locally before prompting to save progress to an account.
- **Gamification System:**
  - **XP Points:** Awarded for reading a lesson (+20 XP), completing a terminal mission (+40 XP), finishing flashcard review (+15 XP), and mastering a chapter (+50 bonus XP).
  - **Daily Streak:** Tracks consecutive study days with a crisp amber flame counter.
  - **Visual Progress:** Chapter completion rings, overall Exam 101 / Exam 102 readiness percentage, and clear "ادامه از آخرین نقطه" (Continue where you left off) anchor.

## 6. PWA & Deployment
- Deployed on **Vercel**.
- Full **PWA** support (`manifest.json`, app icons, service worker via Serwist) installable on iOS and Android home screens, supporting offline reading of lessons and flashcard review.