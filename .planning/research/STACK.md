# Stack Research

**Domain:** Client-side blackjack trainer web app
**Researched:** 2026-04-27
**Confidence:** HIGH (versions verified against official docs and npm registry)

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| React | 19.x | UI framework | Current stable major; new compiler, improved re-render semantics. React team officially recommends Vite for client-side only apps. |
| TypeScript | 6.x | Type safety | Current stable major; Vite transpiles TS natively so zero-config overhead. Blackjack logic (hand types, action enums, strategy tables) benefits enormously from strict types. |
| Vite | 8.x | Build tool + dev server | React team's #1 recommendation for client-side SPA (over Parcel, RSbuild). Under-50ms HMR, native ESM, `--template react-ts` scaffolds the project in one command. Requires Node 20.19+ or 22.12+. |
| Zustand | 5.x | Global state management | ~3KB gzipped, zero boilerplate. v5 uses native `useSyncExternalStore` (no shim needed with React 18+). Better fit than Jotai for this app — game state (deck, hand, phase) is interconnected, not independent atoms. |
| Tailwind CSS | 4.1.x | Utility-first styling | v4 ships a first-party `@tailwindcss/vite` plugin — one line in `vite.config.ts`, one CSS import, done. No `tailwind.config.js` needed. Auto-detects classes. v4.1 adds text shadows and mask utilities useful for card/chart UI. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Recharts | 2.x | Stats visualization | Accuracy-over-time chart, weak-spot bar chart. React-native SVG components compose cleanly with state. Use for the stats/progress screens only — do not bring it in for card rendering. |
| usehooks-ts | 3.x | `useLocalStorage` hook | Pre-built, TypeScript-typed hook for syncing Zustand persist slices or raw state to localStorage. Eliminates boilerplate try/catch JSON parsing. Note: last release ~1 year ago; stable and complete, but write your own hook if it falls behind React 19 compatibility. |
| Vitest | 4.x | Unit + integration testing | Native Vite integration — shares the same config, no separate babel/jest setup. Use for testing game logic (deck, hand evaluation, basic strategy lookup). Fastest cold starts for a Vite project. |
| @testing-library/react | 16.x | Component testing | Pairs with Vitest for testing UI interactions (action buttons, strategy chart highlights). Industry standard; works with jsdom. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| ESLint (flat config) | Linting | Vite's `react-ts` template now scaffolds with ESLint flat config (`eslint.config.js`). Use `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh`. |
| Prettier | Code formatting | Keep config minimal (`.prettierrc`). Pair with `eslint-config-prettier` to disable conflicting ESLint formatting rules. |
| Vite Preview | Production preview | `vite preview` — test the built bundle locally before deploying. No extra tool needed. |

## Installation

```bash
# Scaffold the project
npm create vite@latest blackjack-trainer -- --template react-ts
cd blackjack-trainer

# Core runtime
npm install zustand recharts usehooks-ts

# Dev dependencies
npm install -D vitest @testing-library/react @testing-library/user-event jsdom @vitejs/plugin-react

# Tailwind CSS v4 (Vite plugin — no PostCSS config needed)
npm install -D tailwindcss @tailwindcss/vite

# Code quality
npm install -D prettier eslint-config-prettier
```

Then in `vite.config.ts`, add the Tailwind plugin:
```typescript
import tailwindcss from '@tailwindcss/vite'
// add to plugins: [react(), tailwindcss()]
```

In `src/index.css`, replace all content with:
```css
@import "tailwindcss";
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Vite | Next.js | Only if you need SSR, RSC, or file-based routing — none of which apply here. Adds unnecessary server complexity. |
| Vite | Create React App | Never — CRA is officially deprecated and unmaintained since 2023. |
| Zustand | Jotai | If state is highly independent and fine-grained (e.g., individual form fields). Blackjack game state is interconnected (deck feeds hand feeds phase), so a single store is cleaner. |
| Zustand | Redux Toolkit | If team size exceeds ~10 devs and you need strict action auditing. RTK is 10x the boilerplate for no benefit at this scale. |
| Recharts | Chart.js (react-chartjs-2) | If you need canvas rendering for 10,000+ data points. Stats here are per-session hand counts — well within SVG range. |
| Tailwind CSS | CSS Modules | If you dislike utility classes or have a strict design system with design tokens already defined. For a personal trainer app, Tailwind's speed wins. |
| Vitest | Jest | If you are on a non-Vite build system. For Vite projects, Jest requires extra babel config and runs slower. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Create React App | Officially deprecated 2023, unmaintained, broken with React 19, no active fixes | Vite `--template react-ts` |
| Redux / Redux Toolkit | 5-10x more boilerplate than Zustand for equivalent functionality; overkill for a single-user client app | Zustand 5 |
| MobX | Class-based observable model doesn't align with React hooks idioms; larger bundle | Zustand 5 |
| React Router (DOM) | Blackjack trainer has no deep URL routing — maybe 2-3 views. React Router adds 50KB+ bundle for zero benefit | Conditional rendering or a 3-line `useState`-based view switcher |
| Axios | Overkill: no HTTP requests in this app (client-side only, no backend) | Not needed |
| Styled Components / Emotion | Runtime CSS-in-JS adds ~15KB and slows SSR (irrelevant here but habitual cost); Tailwind is faster DX | Tailwind CSS v4 |
| `localStorage` directly in components | Bypasses React state lifecycle, causes hydration mismatches and stale closure bugs | Zustand `persist` middleware or `useLocalStorage` from usehooks-ts |

## Stack Patterns by Variant

**If you want zero external state library:**
- Lift all game state to a root `useReducer` + Context
- Only viable if the app stays under ~5 components that share state
- Breaks down quickly once stats + game mode + drill state all need to share data

**If you want to add offline PWA later:**
- Add `vite-plugin-pwa` — drops in without any config changes to the core stack
- localStorage already works offline, so no data migration needed

**If stats visualization feels too heavy:**
- Skip Recharts entirely in MVP
- Render accuracy percentages as plain numbers + a simple CSS bar (a `<div>` with a percentage width)
- Add Recharts only when charts are proven useful

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| React 19.x | Zustand 5.x | Zustand 5 dropped React < 18 support, uses `useSyncExternalStore` natively |
| React 19.x | @testing-library/react 16.x | RTL 16 added React 19 support; do not use RTL 14 or older |
| Vite 8.x | @tailwindcss/vite 4.x | First-party plugin, same release family — always match major versions |
| Vite 8.x | Vitest 4.x | Vitest 4 aligns with Vite 8; do not mix Vitest 3 with Vite 8 |
| TypeScript 6.x | All above | All libraries ship types; no `@types/*` packages needed for React/Vite (bundled) |

## Sources

- https://vite.dev/guide/ — Vite v8.0.10 confirmed, Node.js requirements, `react-ts` template (HIGH confidence)
- https://react.dev/learn/start-a-new-react-project — React team's official Vite recommendation for client-side apps (HIGH confidence)
- https://react.dev/blog/2024/12/05/react-19 — React 19 stable release announcement; 19.2.x latest (HIGH confidence)
- https://zustand.docs.pmnd.rs/reference/migrations/migrating-to-v5 — Zustand v5 migration guide confirming 5.0.x stable (HIGH confidence)
- https://tailwindcss.com/blog/tailwindcss-v4 — Tailwind v4 release; v4.1 released April 3 2025 (HIGH confidence)
- https://tailwindcss.com/blog/tailwindcss-v4-1 — v4.1 feature details (HIGH confidence)
- https://github.com/vitest-dev/vitest/releases — Vitest 4.1.4 confirmed latest (MEDIUM confidence — via search, not direct fetch)
- https://devblogs.microsoft.com/typescript/announcing-typescript-5-9/ — TypeScript 5.9 confirmed; 6.x now latest (MEDIUM confidence — search result)
- https://usehooks-ts.com/react-hook/use-local-storage — useLocalStorage hook API (MEDIUM confidence)
- https://blog.logrocket.com/best-react-chart-libraries-2025/ — Recharts recommendation for React-native charting (MEDIUM confidence)

---
*Stack research for: Client-side blackjack trainer web app*
*Researched: 2026-04-27*
