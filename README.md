# Blackjack Trainer

Browser-based blackjack basic-strategy trainer with drill mode, full game mode, virtual bankroll, and chip visualization.

## Live

Live URL: _to be added after first Vercel deploy_

## Features

- Drill mode — random hand, pick the correct basic-strategy action, instant feedback with strategy explanation
- Full game mode — multi-hand play with split, double, surrender, dealer reveal animation, and outcome banner
- Virtual bankroll — place bets per hand, see chip stacks, win/lose money on resolved hands (no real money — virtual only)
- Chip stack visualization — per-hand stacked chip graphics that reflect actual bet amounts
- Strategy chart reference — live highlight of the cell that matches the current hand

## Tech Stack

- React 19
- Vite
- Zustand 5
- Tailwind CSS 4
- TypeScript
- Vitest

## Getting Started

```bash
npm install
npm run dev
npm test
```

Then open the dev URL Vite prints (default http://localhost:5173).

## Deploy

Deployed via Vercel from the master branch. Vercel auto-deploys on every push — no `vercel.json` is required because Vercel auto-detects Vite projects.

To deploy your own copy: fork this repo, then import it at vercel.com/new. Vercel will detect Vite, run `npm run build`, and serve `dist/`.

## What's Saved Locally

Some preferences persist across browser reloads via localStorage:

- Settings (starting bankroll, min/max bet) — persisted
- Last bet amount — persisted
- Current bankroll — NOT persisted; resets to your starting bankroll on every page load (clean-slate per session)
- In-flight bet during a hand — NOT persisted; refreshing mid-hand forfeits the current bet

## License

MIT — see code for details
