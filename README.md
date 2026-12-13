# GLITCH — BREAK THE RULES OF REALITY

**GLITCH** is an experimental browser-based gaming platform built with React, Three.js, and Rapier Physics. It's a cyberpunk-inspired universe where gravity is a suggestion, not a law.

## 🎮 Features

| Feature | Status |
| --------- | -------- |
| **SHIFT** — Gravity-bending physics puzzle (4 chambers) | ✅ Playable |
| **Launcher** — Home, Library, Profile, Settings pages | ✅ Complete |
| **Design System** — #08090D, violet #A855F7, cyan #38D9FF, lime #C7FF4A | ✅ Styled |
| **Persistence** — Zod-validated localStorage saves | ✅ Working |
| **Responsive Layout** — Desktop and mobile support | ✅ Mobile-ready |
| **Accessibility** — Reduced motion support | ✅ Enforced |
| **Achievements** — 4 unlockable achievements | ✅ Tracking |
| **Pause/Resume** — Full pause with timer freeze | ✅ Working |
| **Checkpoints** — Per-chamber progress saving | ✅ Working |

## 🚀 Quick Start

```bash
# Install
npm install

# Development
npm run dev

# TypeCheck
npm run typecheck

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📁 Project Structure

```
src/
  app/              # React Router routes, App shell
  games/shift/      # SHIFT chamber prototype
  components/       # UI components (TouchControls, ToastHost, etc.)
  games/shift/levels/ # Chamber definitions (4 chambers)
  store/            # Zustand stores (persist, settings, player, toast)
  types/            # TypeScript type definitions
  styles/           # Design tokens and component styles
services/           # Audio synthesis and utilities
lib/                # Helpers (achievements, format, etc.)
```

## 🛠 Technologies

- **React 19** + **TypeScript 5.9** (strict mode)
- **Vite 7** — Fast HMR and production builds
- **React Three Fiber 9** — Three.js integration for React
- **React Three Rapier 2.2** — Physics engine
- **Zustand 5** — State management with localStorage persistence
- **Zod 4** — Schema validation for saves
- **React Router 7** — Client-side routing
- **Lucide React** — Icon set
- **Font: Space Grotesk / Inter / JetBrains Mono**

## 🌐 GitHub Pages Deployment

This project is configured for GitHub Pages deployment at `username.github.io/GLITCH/`.

The Vite config sets `base: "/GLITCH/"` so asset paths are correct after deployment.

A GitHub Actions workflow `.github/workflows/deploy.yml` handles automatic deployment on push to `main` or `master`.

## 💾 LocalStorage Savings

All game progress, settings, and achievements are saved to localStorage under these keys:

- `glitch.player.v1` — Player name, stats, chamber progress, achievements
- `glitch.settings.v1` — Volume, graphics quality, reduced motion, screen shake

> **Warning**: Clearing browser data or using incompatible schema versions will reset progress. The persistence system includes migration hooks for graceful handling.

## 🎯 SHIFT Gameplay

**Controls (Keyboard):**

- **W/A/S/D** — Move (direction depends on current gravity)
- **Space** — Jump
- **Q** — Cycle gravity (0→1→2→3)
- **Esc** — Pause/Resume
- **R** — Restart chamber

**Gravity States:**

- **0** — Down (-Y), move forward is W=-Z
- **1** — Left (-X), move forward is W=+Y (climb)
- **2** — Up (+Y), move forward is W=+Z (fall)
- **3** — Right (+X), move forward is W=-Y (climb other wall)

**Objective:** Reach the exit portal in each chamber. Chambers feature checkpoints, hazards, and fragments to collect.

## 🏆 Achievements

| Achievement | Unlock Condition |
| ------------- | ------------------ |
| **FIRST_CONTACT** | Clear your first SHIFT chamber |
| **GRAVITY_BREAKER** | Shift gravity for the first time |
| **CLEAN_SIGNAL** | Clear a chamber without dying |
| **SUB_SIXTY** | Clear a chamber in under 60 seconds |

## 📦 Build Artifacts

- `dist/index.html` — HTML with `/GLITCH/` base prefix
- `dist/assets/` — JS and CSS bundles with content hashes
- `dist/favicon.svg` — Project favicon

## 🛡 GitHub Actions

The `.github/workflows/deploy.yml` workflow:

1. Checks out the repository
2. Installs Node.js 22
3. Runs `npm ci` and `npm run typecheck`
4. Builds with `npm run build`
5. Uploads `dist/` as a GitHub Pages artifact
6. Deploys to `github.io/GLITCH/`

## 📜 License

MIT — local, experimental, no account required.
