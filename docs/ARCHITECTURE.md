# Architecture — cube-solver

Internal design reference for the Rubik's Cube Solver app. Covers the data model,
module map, key invariants, and known gaps found during the 2026 project review.

## 1. Stack

| Concern | Choice |
|---|---|
| UI | React 19 + TypeScript (~6.0), JSX `react-jsx`, no emit |
| Bundler / dev server | Vite 8 (`@vitejs/plugin-react`) |
| Tests | Vitest 5, `happy-dom` environment, `@testing-library/react`, v8 coverage |
| Lint | ESLint 10 flat config (js + typescript-eslint + react-hooks + react-refresh) |
| Solver | `rubik-solver` — pure-TS Kociemba two-phase (MIT) |

`tsconfig.json` is a solution file referencing `tsconfig.app.json` (src) and
`tsconfig.node.json` (vite.config.ts). App config: ES2023, `bundler` module
resolution, `verbatimModuleSyntax`, `noUnusedLocals/Parameters`,
`erasableSyntaxOnly`.

## 2. Cube data model

- **Canonical representation**: a 54-character string of colours. Faces in
  **U R F D L B** order; each face's 9 stickers are row-major.
- **Colour ↔ face mapping** (defined in `engine/cubeState.ts` and
  `engine/solverAdapter.ts`):
  `W→U` (white/up), `R→R` (red/right), `G→F` (green/front),
  `Y→D` (yellow/down), `O→L` (orange/left), `B→B` (blue/back).
- **Move notation**: face letter + optional `2` (double) or `'` (inverse).
  `applyMove` validates the base letter and suffix; unknown tokens throw.
- **Validity rules** (`validateCube`): length 54, only the six colour letters,
  exactly 9 of each colour.
- **Solved** (`isSolved`): every face uniform **and** equal to its home colour.

## 3. Module map

### `src/engine/`

- **`cubeState.ts`** — the single source of truth for the state model:
  `createSolvedCube`, `cloneCube` (identity — strings are immutable),
  `applyMove` / `applyMoves` (delegate to `rubik-solver`'s `Cube`),
  `isSolved`, `validateCube`, `validateCenters` (the six center facelets —
  indices 4, 13, 22, 31, 40, 49 — must be six distinct colors),
  `serializeCube` / `deserializeCube`.
  Colour↔face conversion happens at the solver boundary.
- **`faceGrid.ts`** — deterministic mapping between the state string and the
  visual 3×3 grids. `slotFor(faceIndex, flatIndex)` returns `[row, col]`;
  the back face is flipped because it is viewed from behind.
  `getFaceGrid` renders; `buildPaintMap` is the inverse used by paint
  interactions. Both views consume this so rendering stays coherent.
- **`solverAdapter.ts`** — async `solveCube(state, maxDepth = 20)`: validates
  length and stickers, checks centers via `validateCenters`, maps colours→face
  letters, builds `Cube.fromString`, runs `Cube.verify()` (throws the named
  defect for edge flips, corner twists, and parity swaps), calls `initSolver()`
  once, returns `[]` for solved cubes, solves at the requested depth (clamped
  to 16–24) with a 24-move fallback, and splits the solution into `string[]`.
- **`solverWorker.ts`** — the Web Worker script. Exports the pure
  `handleSolveMessage(state, maxDepth?)` handler (unit-testable outside a
  worker context); the worker wiring is guarded by a `document`-undefined
  check so test imports stay side-effect free.
- **`solverClient.ts`** — main-thread client. `solveCubeAsync(state, opts)`
  owns the worker lifecycle (one reusable worker keeps the tables warm),
  carries `maxDepth` through the request, and falls back to the direct
  `solveCube` path when no Worker is available (detected via a Worker-stub
  fingerprint) or the transport fails.
- **`Solution.tsx` / `solution.tsx` / `solution.html`** — the standalone
  solution page opened in a new tab (`solution.html?cube=…`). It reads the
  cube state from the URL via a lazy initializer (not an effect) and re-solves
  independently; the main page keeps the scramble editable.

### `src/components/`

- **`Cube3D.tsx`** — CSS-3D cube. Six faces positioned via rotate+translateZ
  transforms; stickers placed through `faceGrid.slotFor`. Drag-to-rotate via
  pointer events (disabled while painting, for click precision), arrow-key
  nudges for accessibility, idle spin composed inside the user rotation and
  paused via the `paused` prop. `transparent` (eye mode) and `exploded`
  (layers mode) props add stage classes and push faces outward.
- **`FaceNet.tsx`** — the cross-shaped flat net (U above F; L/F/R/B band; D
  below). Fixed pixel positions; stickers are buttons wired to `onStickerClick`
  with the flat index `faceIndex*9 + row*3 + col`.
- **`cube/Cube3D.tsx`** — removed after the 2026 fix pass (was a test-only
  placeholder div, `data-testid="cube-3d"`, rendered only by its own test).

### `src/App.tsx`

Owns all UI state: cube, moves, stepIndex, error, loading, input (paint) mode,
paint colour, view mode (`3D` / `Flat` / `Kociemba`), replay playing flag,
scan notice. Key behaviours:

- **Persistence**: `cubeState` and `solutionMoves` are hydrated via lazy state
  initializers and written back in effects (`localStorage`).
- **Solve flow**: validate → `solveCubeAsync` (worker) → set moves/stepIndex;
  a "Max moves" input (16–24, default 20, persisted) sets the depth; an
  "Open solution in new tab" button opens `solution.html?cube=…`.
- **Live validation**: `validateStateMessage(cube)` runs on every state change
  and renders a `.validation-box` indicator naming the first defect
  (counts, centers, length) — mirroring the reference site's live checks.
- **Replay**: a `setTimeout` loop (320 ms) advances `stepIndex`; playback stops
  from within a state updater, not an effect. Face-turn buttons auto-advance
  when the pressed move equals the active solution move.
- **Paint mode**: palette swatches + eraser; clicking a sticker writes the
  colour into the state string, rejected by `validateCube` if it would break
  the 9-per-colour invariant. `Escape` exits input mode.
- **Scramble**: `rubik-solver`'s `scramble(22)` applied to a solved cube; typed
  sequences are applied from a solved baseline and normalised to single-face
  moves for replay.
- **Scan**: honest stub — camera scanning is not wired up; the button just
  explains that and clears after 3.5 s.

## 4. Invariants worth preserving

1. **One representation**: everything downstream of the engine is the 54-char
   colour string in URFDLB order. Never store face letters in React state.
2. **`initSolver()` must precede `move()`, `scramble()`, and `solve()`** — the
   library docs omit this for `move()`; `cubeState.ts` and `solverAdapter.ts`
   each guard it with a module-level flag.
3. **Every state mutation goes through `applyMove`** (real permutation), not by
   editing rendered grids; `faceGrid.ts` only decides screen layout.
4. **Paint edits are rejected unless the state stays valid** (54 chars, 9 of
   each colour) — erasing the last sticker of a colour is a no-op.
5. **Solver tests get a 30 s timeout** because `initSolver()`'s one-time table
   build (~1.3 s) plus coverage instrumentation can exceed the default 5 s.

## 5. Known gaps / review findings (2026 review, updated after fixes)

- ~~**`Cube3D` paint callback arity mismatch**~~ — **FIXED**: `Cube3D` now calls
  `onStickerClick(faceIndex * 9 + cellIndex)`, matching FaceNet's flat-index
  contract; painting on the 3D view edits the correct sticker.
- ~~**Dead placeholder**~~ — **FIXED**: `src/components/cube/Cube3D.tsx` and its
  test deleted (nothing imported them).
- **Scan button is a stub** by design (honest message, no camera). *Open.*
- **Scaffold leftovers**: `src/index.css` still carries unused Vite boilerplate
  classes; `src/assets/` was already removed. *Open (cosmetic).*
- ~~**Duplicate colour mapping**~~ — **FIXED**: `colorToFace`/`faceToColor` are
  exported from `cubeState.ts`; `solverAdapter.ts` imports the shared map.
- ~~**`INVERSE_FACES` is redundant**~~ — **FIXED**: derived from `FACES` in
  `App.tsx`.

Gates re-verified after the fixes: lint clean, 71/71 tests pass, build green.

## 6. Verification commands

```bash
npm run lint          # ESLint gate
npm test              # Vitest + coverage gate
npm run build         # tsc -b && vite build
npm run dev           # manual end-to-end check at http://localhost:5173
```

All three gates (lint/test/build) were re-verified after the fix pass: lint
clean, 71/71 tests pass, build green.