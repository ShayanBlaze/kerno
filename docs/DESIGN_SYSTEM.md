# Design System — Kerno (کرنو)

## 1. Visual Identity & Aesthetic Direction
**Formula:** iOS Liquid Glass Chrome + Telegram Color Harmony & Folder UX + Duolingo Tactile Reward Polish.
The interface must feel calm, spacious, tactile, and bespoke—never like a boilerplate SaaS dashboard.

## 2. Color Tokens (CSS Custom Properties)

### Soft Light Mode (Default — Zero Eye Strain)
```css
:root {
  --bg-canvas: #F4F6F9;           /* Soft cool-paper canvas, never harsh white */
  --bg-surface: #FFFFFF;          /* Clean cards & content sheets */
  --bg-elevated: #EAEFF5;         /* Subtle secondary pills & inputs */
  --text-primary: #18222D;        /* Deep slate ink */
  --text-secondary: #5B6B7C;      /* Muted readable metadata */
  --border-subtle: rgba(24, 34, 45, 0.08);
  --border-strong: rgba(24, 34, 45, 0.14);

  /* Telegram Signature Blue */
  --accent-primary: #229ED9;
  --accent-hover: #1B8BC2;
  --accent-soft: rgba(34, 158, 217, 0.12);

  /* iOS Liquid Glass */
  --glass-bg: rgba(255, 255, 255, 0.72);
  --glass-border: rgba(255, 255, 255, 0.85);
  --glass-shadow: 0 8px 28px rgba(24, 34, 45, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);

  /* Gamification Semantic (Refined, Non-Neon) */
  --xp-green: #22C55E;
  --xp-green-soft: rgba(34, 197, 94, 0.12);
  --streak-amber: #F59E0B;
  --streak-amber-soft: rgba(245, 158, 11, 0.14);
  --danger-red: #EF4444;
  --terminal-bg: #111923;
  --terminal-text: #E6EDF3;
}
```

### Telegram Night Blue Dark Mode (Low-Fatigue Night Reading)
```css
.dark {
  --bg-canvas: #0E1621;           /* Telegram Night Blue base */
  --bg-surface: #17212B;          /* Elevated card surface */
  --bg-elevated: #232E3C;         /* Hover states & secondary containers */
  --text-primary: #F3F6FA;        /* Crisp off-white */
  --text-secondary: #8A9BAD;      /* Soft muted slate */
  --border-subtle: rgba(255, 255, 255, 0.07);
  --border-strong: rgba(255, 255, 255, 0.14);

  /* Telegram Blue (Dark-Optimized) */
  --accent-primary: #2AABEE;
  --accent-hover: #47B9F4;
  --accent-soft: rgba(42, 171, 238, 0.16);

  /* iOS Liquid Glass (Dark) */
  --glass-bg: rgba(23, 33, 43, 0.72);
  --glass-border: rgba(255, 255, 255, 0.12);
  --glass-shadow: 0 10px 32px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.12);

  /* Gamification Semantic */
  --xp-green: #34D399;
  --xp-green-soft: rgba(52, 211, 153, 0.15);
  --streak-amber: #FBBF24;
  --streak-amber-soft: rgba(251, 191, 36, 0.16);
  --danger-red: #F87171;
  --terminal-bg: #0A1018;
  --terminal-text: #E6EDF3;
}
```

## 3. Signature UI Patterns
1. **Floating Liquid Glass Bubble Header (CRITICAL):**
   - NEVER render a full-width solid bar across the top edge.
   - Instead, float a sleek pill/capsule container (`position: sticky; top: 14px; z-index: 40`) centered or nicely inset with `backdrop-filter: blur(22px) saturate(180%)`, `background: var(--glass-bg)`, `border: 1px solid var(--glass-border)`, and `box-shadow: var(--glass-shadow)`.
   - Inside: Page title bubble on the right (RTL start), compact status pills (XP, Streak, Theme Toggle, Profile) in separate matching glass capsules or cleanly grouped without consuming the full viewport width.
2. **Tactile Liquid Glass Buttons:**
   - Primary actions: Soft Telegram Blue fill with subtle top inner specular highlight and spring press animation (`whileTap={{ scale: 0.97 }}`).
   - Secondary/Chrome actions: Translucent glass pills with `1px` crisp specular border.
3. **Telegram Folder Tabs:**
   - Clean horizontal tab strip with an animated pill background (`framer-motion` `layoutId="activeFolderTab"`) and subtle unread/remaining chapter counters.
4. **Custom Duotone SVGs:**
   - All brand emblems, chapter badges, and achievement icons MUST be clean geometric Duotone SVGs using `--accent-primary` and subtle opacity fills (`0.18`). No raster AI images or noisy clip-art.

## 4. Typography & RTL/LTR Discipline
- **UI & Lessons:** `Vazirmatn` via `next/font/google` (weights 400–800).
  - Lesson body text: `16px–17px`, `line-height: 1.9`, max width `68ch` for fatigue-free reading.
- **Code, Paths & Terminal:** `JetBrains Mono` via `next/font/google`.
  - Inline code pills (e.g., `/etc/passwd`, `chmod 644`) MUST use `dir="ltr"` and `unicode-bidi: isolate` with subtle tinted background (`--bg-elevated`) and `1px` border.
  - Multi-line terminal blocks always render in a dark Mac/Linux-style window (`--terminal-bg`), strictly `dir="ltr"`, with a one-click copy button and optional line-by-line Persian flag tooltips.

## 5. Motion Guidelines (Framer Motion)
- Use spring physics (`type: "spring", stiffness: 380, damping: 30`) for tabs, bubble headers, buttons, and flashcard flips.
- Duolingo-style chapter completion: Confetti/particle burst using subtle brand colors (`--accent-primary`, `--xp-green`, `--streak-amber`), animated XP counter roll-up, and smooth reveal of the Golden Summary card.