# Correctness & Diagnostics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reject duplicate center colors, name the exact defect for impossible cube
states, and target 20-move solutions with a 24-move fallback.

**Architecture:** Use `rubik-solver`'s own primitives: `Cube.verify()` for
mathematical-invalidity diagnostics, `Cube.center`/facelet indices for the center
check, and `solve(cube, maxDepth)` for depth tuning. Engine functions throw
friendly `Error`s; the existing App error path surfaces them unchanged.

**Tech Stack:** React 19 + TypeScript, Vite, Vitest, `rubik-solver` 0.1.2.

**Spec:** `docs/EGM_PLAN.md` (section "Correctness & diagnostics enhancement (design)").

## Global Constraints

- Center facelet indices are **4, 13, 22, 31, 40, 49** (row-major URFDLB).
- `verify()` message prefixes to strip: `"Invalid cube: "` — keep the defect text.
- Solve depth order: try `20`, fall back to `24`; if both null, throw
  `"No solution found"`.
- Keep the existing color validation (`validateCube`) first in the chain.
- Gates: `npm run lint`, `npm test`, `npm run build` must be green.

## Review Focus

- Duplicate-center states must fail with the center message, not a solver error.
- Impossible states (edge flip / corner twist / parity) must report the specific
  defect, never "No solution found".
- Valid scrambled cubes must still solve identically after the depth change.
- Solved cubes must still short-circuit to `[]`.
- Invalid-length/alphabet input must still produce the existing validation error.

---

### Task 1: Center validation in the engine

**Files:**
- Modify: `src/engine/cubeState.ts`
- Test: `src/test/cubeState.test.ts`

**Interfaces:**
- Produces: `validateCenters(state: CubeState): boolean` — true when the six
  center facelets are six distinct colors; false otherwise. (No throw; the
  caller composes the message.)

- [ ] **Step 1: Write the failing test**

In `src/test/cubeState.test.ts`: solved cube → `validateCenters` true; a state
with the R center replaced by W (index 13) → false.

- [ ] **Step 2: Run to verify it fails** — `npx vitest run src/test/cubeState.test.ts` → FAIL (not exported).
- [ ] **Step 3: Implement** — export `validateCenters` comparing the six
  indices above via a `Set` size check.
- [ ] **Step 4: Run to verify it passes.**
- [ ] **Step 5: Commit** — `git add src/engine/cubeState.ts src/test/cubeState.test.ts && git commit -m "Add center-sticker validation to the engine"`

### Task 2: Diagnostics and depth tuning in the adapter

**Files:**
- Modify: `src/engine/solverAdapter.ts`
- Test: `src/test/phase3.test.tsx` (or a new `src/test/solverAdapter.test.ts`)

**Interfaces:**
- Consumes: `validateCenters` (Task 1), `Cube.verify()`, `solve(cube, maxDepth)`.
- Produces: unchanged `solveCube(state): Promise<string[]>`; new throw messages:
  - centers: `"Cube centers must be six different colors — check your entry"`
  - verify messages with the `"Invalid cube: "` prefix stripped.

- [ ] **Step 1: Write the failing tests** — duplicate centers → center message;
  edge-flip state (swap `eo`-equivalent via facelet surgery or `Cube.clone()`
  mutation is not reachable from a string — build via `Cube.fromString` then
  mutate `eo`/`co`/`ep` inside the adapter test) → "Edge flip error…"; corner
  twist → "Corner twist error…"; parity swap → "Parity error…"; valid scramble
  → solves; solved → `[]`.
- [ ] **Step 2: Run to verify they fail.**
- [ ] **Step 3: Implement** — in `solveCube`: validate length/alphabet (existing)
  → `validateCenters` → build `Cube` → `verify()` (throw stripped message if
  string) → solved short-circuit `[]` → `solve(cube, 20)`; if null, `solve(cube, 24)`;
  if still null throw `"No solution found"`.
- [ ] **Step 4: Run to verify they pass.**
- [ ] **Step 5: Commit** — `git add src/engine/solverAdapter.ts src/test/ && git commit -m "Diagnose impossible states and tune solve depth to 20/24"`

### Task 3: Docs, specs, and final gates

**Files:**
- Modify: `README.md`, `docs/ARCHITECTURE.md`, `specs/engine/SPEC.md`,
  `specs/goal-and-requirements/SPEC.md`

- [ ] **Step 1:** Update the feature lists and engine contracts to describe
  center validation, diagnostics, and 20/24 depth.
- [ ] **Step 2:** Run `npm run lint && npm test && npm run build` — all green.
- [ ] **Step 3:** Commit — `git add README.md docs/ specs/ && git commit -m "Document the correctness and diagnostics enhancements"`