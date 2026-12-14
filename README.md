# GLITCH

### BREAK THE RULES OF REALITY

**GLITCH** is an experimental browser gaming platform where reality's rules are systems to bend, break, and master. It combines a cyberpunk launcher with original puzzle and arcade games.

[![Deploy GLITCH](https://github.com/Itsahoora/GLITCH/actions/workflows/deploy.yml/badge.svg)](https://github.com/Itsahoora/GLITCH/actions/workflows/deploy.yml)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.180-000000?logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

## Play

**Live demo:** [Itsahoora.github.io/GLITCH](https://itsahoora.github.io/GLITCH/)

GLITCH is a local-first web experience.
No account, server, or API key is required.

## SHIFT

The first playable experiment is **SHIFT**, a first-person gravity puzzle built on a real-time physics simulation.

Rewrite the chamber. Rotate gravity in four directions, walk across walls and ceilings, cross hazardous fields, recover data fragments, and reach the exit portal.

| Chamber | Codename | Objective |
| --- | --- | --- |
| Origin | First Inversion | Learn the four gravity states |
| Crosswind | Broken Ground | Chain wall and ceiling transitions |
| Vertigo | The Climb | Navigate a vertical ion-field corridor |
| Event Horizon | Final Inversion | Combine every movement system |


| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `W` `A` `S` `D` or arrow keys | On-screen directional controls |
| Jump | `Space` | On-screen jump |
| Shift gravity | `Q` | On-screen gravity control |
| Pause | `Esc` | Pause button |
| Restart chamber | `R` | Restart option in menu |

The gravity cycle is:

```text
Down  ->  Left  ->  Up  ->  Right  ->  Down
  0         1        2         3
```

## Games

| Game | Status | Modes |
| --- | --- | --- |
| **SHIFT** | `PLAYABLE` | Campaign, Time Attack, Precision, Chaos, Survival, Speedrun, One Life, Mirror, Exploration |
| **REWIND** | `PLAYABLE · EXPERIMENTAL` | Campaign, Time Trial, Echo Challenge |
| **GLITCH RUN** | `PLAYABLE · EXPERIMENTAL` | Endless, Distance Challenge, Daily Run, Hardcore |

REWIND and GLITCH RUN are playable experimental builds. Their mechanics and content may change as they are tested and refined.

### REWIND — Experimental

Solve eight authored rooms by recording movement, rewinding time, and deploying deterministic echoes. Rooms combine pressure plates, switches, doors, moving platforms, hazards, checkpoints, and data fragments.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` `D` | On-screen directional controls |
| Jump | `Space` | On-screen jump |
| Rewind | Hold `R` | On-screen rewind |
| Deploy echo | `E` | On-screen echo control |

### GLITCH RUN — Experimental

Race across a seeded three-lane track. Change lanes, jump, and slide to avoid validated obstacle patterns, collect fragments, and react to telegraphed reality glitches.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lane | `A` `D` | On-screen lane controls |
| Jump | `W` or `Space` | On-screen jump |
| Slide | `S` | On-screen slide |
| Pause | Pause button | Pause button |

## Platform Features

- Local player profile and recent-game history
- Zod-validated versioned saves
- 12-chamber SHIFT campaign with checkpoints
- Per-chamber best times and clean-clear tracking
- Data fragments and achievement progression
- Pause, restart, result, and chamber-selection screens
- Low, medium, and high graphics-quality modes
- Master, music, and effects volume controls
- Reduced-motion and screen-shake preferences
- Responsive desktop and touch-friendly interfaces

## Technology

| Area | Technology |
| --- | --- |
| UI | React 19, React Router 7 |
| Language | TypeScript 5.9 |
| 3D | Three.js 0.180, React Three Fiber 9 |
| Physics | React Three Rapier 2.2 |
| State | Zustand 5 |
| Validation | Zod 4 |
| Build | Vite 7 |
| Icons | Lucide React |
| Deployment | GitHub Actions + GitHub Pages |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 22 or newer
- npm 10 or newer
- A modern browser with WebGL support

### Installation

```bash
git clone https://github.com/Itsahoora/GLITCH.git
cd GLITCH
npm ci
npm run dev
```

Open the local URL printed by Vite, typically `http://localhost:5173/GLITCH/`.

### Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run deterministic gameplay-engine tests |
| `npm run typecheck` | Run the TypeScript project typecheck |
| `npm run build` | Typecheck and create the production bundle |
| `npm run preview` | Preview the production build locally |

## Project Structure

```text
.
├── src/
│   ├── app/          Application shell and route configuration
│   ├── components/   Shared layout, UI, cards, and effects
│   ├── games/
│   │   ├── glitch-run/  GLITCH RUN engine, generator, renderer, and UI
│   │   ├── rewind/      REWIND engine, rooms, renderer, and UI
│   │   └── shift/       SHIFT game, levels, systems, components, and styles
│   ├── hooks/        Browser and launch hooks
│   ├── lib/          Achievements and formatting utilities
│   ├── pages/        Home, Library, Profile, and Settings screens
│   ├── services/     Audio and other runtime services
│   ├── store/        Zustand persistence and application state
│   ├── styles/       Global tokens and component styles
│   └── types/        Shared game and player types
└── tests/            Deterministic gameplay-engine tests
```

## Persistence

GLITCH stores all progress locally in the browser.

| Storage key | Contents |
| --- | --- |
| `glitch.player.v1` | Profile, statistics, chamber progress, best times, fragments, and achievements |
| `glitch.settings.v1` | Volume, graphics quality, reduced motion, and screen-shake preferences |

Save data is checked against Zod schemas and migrated between supported player-save versions. Clearing site data will reset GLITCH progress.

## Deployment

The repository uses GitHub Pages and a Vite base path for the `/GLITCH/` subdirectory.

Every push to `main` or `master` triggers `.github/workflows/deploy.yml`, which:

1. Checks out the repository.
2. Installs Node.js 22.
3. Runs `npm ci`.
4. Runs the TypeScript typecheck.
5. Builds the production bundle.
6. Publishes `dist/` to GitHub Pages.

## Development Notes

- Run `npm run typecheck` before opening a pull request.
- Keep new routes compatible with the `/GLITCH/` Vite base path.
- Use the existing Zustand stores for persisted player and settings state.
- Keep game-specific runtime code inside `src/games/<game-id>/`.
- Preserve the global reduced-motion preference in animation and visual effects.

## Contributing

Contributions are welcome. Please open an issue before submitting a large gameplay or architecture change, and include reproducible steps for bugs.

1. Fork the repository.
2. Create a focused feature branch.
3. Make the implementation and documentation changes.
4. Run `npm run typecheck` and `npm run build`.
5. Open a pull request describing the behavior and verification.

## License

No license file is currently included in this repository. The project license should be added before distributing or reusing the source.
