# Rubik's Cube Solver

A small React web app that accepts a 54-character cube state and returns a **shortest solution using the Kociemba two-phase algorithm** (via the pure-TS [`rubik-solver`](https://www.npmjs.com/package/rubik-solver) package).

Built with React 19 + TypeScript, bundled by Vite, tested with Vitest, linted with ESLint.

For the internal design (data model, module map, known gaps), see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Features

- **Three view tabs** — `3D` (interactive CSS-3D cube), `Flat` (clickable face-net), `Kociemba` (read-only flat net).
- **Interactive 3D cube** — drag (or arrow keys) to rotate; gently auto-spins at idle and pauses while solving, painting, or dragging. **Eye** toggle makes faces see-through; **Layers** toggle lifts the faces apart so all six can be checked at once.
- **Paint Colors (manual scramble builder)** — click "🎨 Paint Colors" swatches (W/Y/G/B/R/O) plus an eraser, then click stickers on the cube or face-net to hand-build any scrambled state. Clicking a sticker that already has the selected colour cycles it to the next palette colour. `Escape` exits input mode.
- **Face-turn buttons and keyboard** — U R F D L B plus their inverses (`'`), each with the face's home colour bar. Keyboard: `F R U B L D` turn faces clockwise, lowercase turns counterclockwise (ignored while typing in inputs). Pressing the exact next solution move auto-advances the stepper.
- **Solve ✨** — validates input (54 chars, exactly 9 of each colour, six distinct
  centers), then runs Kociemba and shows the shortest move sequence. Impossible
  states are diagnosed by their exact defect (flipped edge, twisted corner, or
  swapped pair); friendly errors for invalid stickers or already-solved cubes.
- **Scramble** — generates a random 22-move scramble, or type your own sequence in the scramble field and apply it at once (✓ button). Face turns, slice moves (`M E S`) and whole-cube rotations (`X Y Z`) are all accepted.
- **Replay stepper** — ▶ plays the loaded solution move-by-move (~320 ms/step); "Next Move →" applies one move manually.
- **Apply Move row** — type moves like `R U'` and apply them directly to the cube.
- **Raw state textarea** — the 54-char state is always visible and editable.
- **📷 Scan your cube** — camera scanning is a stub in this build; it tells you honestly and points you to manual entry.
- **Persistence** — cube state and solution moves are saved to `localStorage` and restored on reload.

## Cube representation

The state is a 54-character string; faces are in **U R F D L B** order, 9 stickers each, row-major per face.

| Letter | Colour | Home face |
|---|---|---|
| `W` | White | U (Up) |
| `R` | Red | R (Right) |
| `G` | Green | F (Front) |
| `B` | Blue | B (Back) |
| `O` | Orange | L (Left) |
| `Y` | Yellow | D (Down) |

Example solved cube:

```
WWWWWWWWWRRRRRRRRRGGGGGGGGGYYYYYYYYYYOOOOOOOOBBBBBBBBB
```

Move notation: face letter, optional `2` (half turn) or `'` (inverse). Slice/whole-cube moves are accepted by the engine but filtered out of replay lists.

## Getting started

```bash
npm install          # install dependencies
npm run dev          # dev server at http://localhost:5173 (HMR)
```

## Build / test / lint

```bash
npm run build        # tsc -b && vite build  → dist/
npm test             # vitest run --coverage
npm run lint         # eslint .
npm run preview      # serve the production build
```

## Project structure

```
src/
  main.tsx               App entry (StrictMode)
  App.tsx                Main UI: tabs, controls panel, solve/replay logic
  engine/
    cubeState.ts         State type, solved cube, validation, move application
    faceGrid.ts          Deterministic state-string → visual 3x3 grid mapping
    solverAdapter.ts     rubik-solver wrapper (colour→face mapping, solveCube)
  components/
    Cube3D.tsx           Interactive CSS-3D cube (drag-rotate, paint, idle spin)
    FaceNet.tsx          Flat cross-shaped net view (paintable stickers)
  test/                  Vitest suites (engine + App UI flow)
docs/
  ARCHITECTURE.md        Data model, module map, conventions, known gaps
  KNOWLEDGE_BASE.md      Project reference (structure, conventions, gaps)
  EGM_PLAN.md            Design specs and implementation plans record
superpowers/
  plans/                 Implementation plans (TDD task breakdowns)
specs/                   ThinkRail spec-graph sources (git-ignored, local only)
```

## Solver notes

- `rubik-solver` is a pure-TS Kociemba two-phase implementation; the original native `kociemba` package was dropped because it ships no Windows prebuild.
- `initSolver()` must run once before `solve()`, `scramble()`, and `move()` (~1.3 s table precomputation). The library docs omit this requirement for `move()`.
- A solved cube short-circuits to an empty solution list. Solve targets 20 moves
  (God's Number) with a 24-move fallback; mathematically invalid states are
  rejected by `Cube.verify()` with the specific defect named.

## Contributing

Issues and PRs welcome. Update `README.md`, `docs/ARCHITECTURE.md`, and tests together with any behaviour change.

---
© 2026 Rubik's Cube Solver Project