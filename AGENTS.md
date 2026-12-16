# AGENTS.md — Iron Quest

## Project Overview
**Iron Quest** is a mobile-first web app built for a 33-day self-control and habit-reset challenge (no porn, no masturbation)[cite: 1, 5]. It uses a Duolingo-inspired path, a breathing/urge shield, progress stats, streak freezes, and synthesized Web Audio sound effects[cite: 1, 2, 3, 4, 5].

## Tech Stack & Architecture
- **Frontend:** Vanilla HTML5, CSS3 (CSS custom properties, light/dark themes, responsive phone frame on desktop, full-bleed mobile layout), and vanilla JavaScript (no external framework required)[cite: 1, 2, 3, 4, 5].
- **Typography:** `Figtree` loaded via Google Fonts, with `system-ui, sans-serif` fallback[cite: 1, 2].
- **Current File Structure:**
  - `index.html` — Layout, hero panel (desktop), phone container, Path/Shield/Progress views, bottom tab bar, and lesson overlay[cite: 1, 2].
  - `css/styles.css` — Theme variables (`:root` and `body.dark`), layout, animations, and responsive rules[cite: 2].
  - `js/curriculum.js` — Campaign start date (`CAMPAIGN_START`), date helpers, `STAGES`, `TOPICS`, and `CURRICULUM_33`[cite: 5].
  - `js/audio.js` — `AudioEngine` using Web Audio API (`click`, `wrong`, `xp`, `victory`, `smash`, `playTone`)[cite: 4].
  - `js/app.js` — State (`S`), `localStorage` persistence (`KEY`), path/lesson/shield/progress rendering, breathing timer, and export/import/reset actions[cite: 3].

## Core Product Goals
1. **Immediate Urge Interception:** Make it effortless and fast to launch a cool-down when an urge hits, with active physical and cognitive distractions alongside breathing—not just passive waiting[cite: 1, 3].
2. **Daily Return Loop:** Give the user compelling reasons to open the app every day (morning/night check-ins, variable rewards, distinct 33-day content, visual streak progression, and optional reminders)[cite: 1, 3, 5].
3. **Zero-Shame Accountability:** Treat slips as data rather than moral failure—make logging triggers frictionless and keep recovery straightforward[cite: 3].

## Engineering & UX Rules for Agents
- **Preserve Existing Behavior & Data:** Migrate data cleanly from `iron_quest_v6` (or newer keys) so existing progress (`done`, `frozen`, `xp`, `freezes`, `urges`, `why`, `dark`, `muted`, etc.) is preserved whenever possible[cite: 3].
- **Defensive Browser APIs:** Always guard `AudioContext`, `navigator.vibrate`, `Notification`, `serviceWorker`, and `localStorage` so features degrade gracefully across browsers, desktop/mobile viewports, and `prefers-reduced-motion: reduce`[cite: 2, 3, 4].
- **Tone & Copy:** Keep copy direct, grounded, encouraging, and non-preachy. Avoid shame-heavy language on slips or missed days[cite: 3].
- **Accessibility & Responsiveness:** Maintain clear button labels, `focus-visible` outlines, readable contrast in both light and dark modes, and smooth layout behavior on small mobile screens (`<= 960px`) and desktop[cite: 1, 2].
- **No Unrequested Build Bloat:** Stick to plain HTML/CSS/JS that works directly over a local static server without requiring complex build steps unless clearly requested[cite: 1, 2, 3, 4, 5].

## Verification Checklist After Changes
- Confirm `index.html` loads all scripts and stylesheets in the right order with no console or runtime errors[cite: 1].
- Test Path progression, Lesson flow (quiz, true/false, mission pledge, completion), Shield cool-down modes, Progress stats/backup/reset, and Light/Dark toggle[cite: 1, 2, 3, 5].
- Verify mobile (`390x844`) and desktop (`1280x800`) layouts have no overlapping controls or clipped text[cite: 2].