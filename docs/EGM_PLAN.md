# EGM_PLAN — Correctness & diagnostics enhancement (design)

## Intent and why

Bring the solver's input handling up to the reference site's (rubiks-cube-solver.com)
correctness level: reject bad centers, name the exact defect for impossible states,
and target shorter solutions. Chosen track: **Correctness & diagnostics** only.

## Goals
1. **Center validation** — the six center stickers must be six different colors.
2. **Impossible-state diagnostics** — report the exact defect (edge flip, corner
   twist, parity swap) instead of a generic "no solution" error.
3. **Solver depth tuning** — target 20 moves (God's Number), fall back to 24.

## Non-goals
- Interaction upgrades (keyboard turns, click cycling, slice moves, eye/layers).
- Camera scanner, learning content, sharing, sibling puzzles.

## Evidence gathered (2026-12-10)
- `rubik-solver` `Cube.verify()` returns `true` for valid states and a message for
  invalid ones, measured directly:
  - edge flip → `"Invalid cube: Edge flip error (1 edge needs flipping)."`
  - corner twist → `"Invalid cube: Corner twist error (1 corner needs twisting)."`
  - parity → `"Invalid cube: Parity error (2 edges or 2 corners need swapping)."`
- `verify()` does **not** check duplicate centers (returns true) — we must add that check.
- `solve(cube, maxDepth = 22)`; `solve(hardScramble, 20)` succeeds — depth 20 is
  achievable for valid cubes (God's Number, half-turn metric).

## Approach (one sensible way; alternatives rejected)
Use the library's own primitives rather than hand-rolling invariants:
- **Rejected:** computing edge/corner orientation and parity ourselves — the
  library already exposes `verify()` with exact messages; duplicating the math
  risks divergence.
- **Rejected:** inferring defects from `solve()` failure — generic and slow.

### Design
1. `src/engine/cubeState.ts` — add `validateCenters(state)`: the six center
   facelets (indices 4, 13, 22, 31, 40, 49) must be six distinct colors; returns
   boolean or throws a friendly message.
2. `src/engine/solverAdapter.ts` — in `solveCube`:
   - after color validation, run `validateCenters`;
   - build the `Cube`, call `verify()`; if it returns a message, throw a friendly
     version (strip the `Invalid cube: ` prefix, keep the specific defect text);
   - solve with `maxDepth = 20`; if null, retry `maxDepth = 24`; if still null,
     throw "No solution found".
3. `src/App.tsx` — no logic change needed: `handleSolve` already surfaces thrown
   messages in the error box; the new messages arrive through the same path.
4. Tests (`src/test/`): duplicate centers, edge flip, corner twist, parity swap →
   each produces its specific message; valid scrambled cube still solves.
5. Docs/specs: update `docs/ARCHITECTURE.md`, `specs/engine/SPEC.md`,
   `specs/goal-and-requirements/SPEC.md`, README feature list.

## What's left to the builder
- Exact friendly wording of the center message.
- Whether to keep the 24-move fallback (kept: mirrors the reference, harmless).

## Verification
- `npm run lint`, `npm test`, `npm run build` all green after the change.
---

## Interaction upgrades (design) — approved 2026-12-10

Four features mirroring rubiks-cube-solver.com's interaction model:

1. **Keyboard face-turns** — global keydown listener: uppercase `F R U B L D` =
   clockwise, lowercase = counterclockwise; skipped while typing in INPUT/TEXTAREA;
   modifier keys ignored; arrows remain view rotation.
2. **Repeat-click color cycling** — clicking a sticker that already has the brush
   color advances it to the next palette color (W→Y→G→B→R→O); other stickers are
   painted with the brush color. Paint mode relaxes the intermediate validateCube
   gate (counts may drift while editing); full validation stays in handleSolve.
   The eraser removes the sticker (state shrinks to 53 chars).
3. **Slice & whole-cube moves** — `applyMove` accepts bases `U R F D L B M E S
   X Y Z` with `'`/`2` suffixes; whole-cube rotations normalized to lowercase
   for the library. Replay normalization keeps every accepted move so the replay
   list matches the applied sequence.
4. **Eye & layers view controls** — `Cube3D` props `transparent` (eye: faces
   see-through via CSS opacity) and `exploded` (layers: faces pushed outward
   along their normals); App toggle buttons rendered only in the 3D view.

Scope: engine validation + App keyboard/paint logic + Cube3D props/CSS. TDD per
feature; gates re-run at the end.
