# Interaction Upgrades Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native inline execution, the established method for this session). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add keyboard face-turns, repeat-click color cycling, slice/whole-cube moves,
and eye/layers view controls — mirroring rubiks-cube-solver.com's interaction model.

**Architecture:** Engine validation extension (`applyMove`), App-level keyboard listener
and paint-cycling logic, and prop-driven `Cube3D` view toggles with CSS. TDD per feature.

**Tech Stack:** React 19 + TypeScript, Vitest (happy-dom + RTL), `rubik-solver` 0.1.2.

**Spec:** `docs/EGM_PLAN.md` (section "Interaction upgrades (design)" — approved 2026-12-10).

## Global Constraints

- Keyboard: uppercase `F R U B L D` = clockwise, lowercase = counterclockwise; skip
  events targeting INPUT/TEXTAREA; ignore modifier keys; arrows remain view rotation.
- Palette cycle order: `W Y G B R O`.
- Paint mode accepts intermediate invalid states (counts may drift while cycling);
  full validation remains in `handleSolve` (existing `validateCube`).
- `applyMove` bases: `U R F D L B M E S X Y Z`; suffixes `'` or `2` allowed.
- Gates: `npm run lint`, `npm test`, `npm run build` green at the end.

## Review Focus

- Keys typed inside the move/scramble/textarea fields must NOT trigger face turns.
- Cycling must never corrupt the state string length (always 54 chars).
- Slice moves applied via the scramble field must not break replay normalization.
- Eye/layers toggles must be inert outside the 3D view and must not affect solving.
- Eraser still produces an empty sticker (`''`) in paint mode.

---

### Task 1: Slice & whole-cube moves in the engine

**Files:** Modify `src/engine/cubeState.ts`; test `src/test/cubeState.test.ts`.

**Interfaces:** Produces: `applyMove` accepting bases `U R F D L B M E S X Y Z`
(+ `'`/`2` suffixes); all existing behavior unchanged.

- [ ] Step 1 (RED): tests — `applyMove(solved,'M')` returns a valid 54-char state
  ≠ solved; `applyMove(solved,"X")` valid; `applyMove(solved,'Q')` throws.
- [ ] Step 2: run → FAIL (throws Unknown move).
- [ ] Step 3 (GREEN): widen the base list; keep suffix validation.
- [ ] Step 4: run → PASS; run full suite.
- [ ] Step 5: commit "Accept slice and whole-cube moves in applyMove".

### Task 2: Keyboard face-turn keys

**Files:** Modify `src/App.tsx`; test `src/test/phase3.test.tsx` (or new `keyboard.test.tsx`).

**Interfaces:** Produces: window keydown handler in App applying face turns;
`handleFaceTurn(letter, inverse)` reused.

- [ ] Step 1 (RED): test — render App, `fireEvent.keyDown(window,{key:'R'})` →
  textarea value equals `applyMove(createSolvedCube(),'R')`; `{key:'r'}` → `R'`;
  keydown on the state textarea target → state unchanged.
- [ ] Step 2: run → FAIL.
- [ ] Step 3 (GREEN): add a keydown effect guarded by target tag + modifier keys.
- [ ] Step 4: run → PASS; full suite.
- [ ] Step 5: commit "Add keyboard face-turn keys".

### Task 3: Repeat-click color cycling

**Files:** Modify `src/App.tsx` (`handlePaintSticker`); test new `src/test/paint.test.tsx`.

**Interfaces:** Consumes palette cycle `['W','Y','G','B','R','O']`; produces:
click on a sticker with the brush color advances it to the next cycle color;
click on a different sticker paints the brush color; eraser sets `''`.

- [ ] Step 1 (RED): tests — paint a sticker with brush W (W sticker) → becomes Y;
  paint a G sticker with brush W → becomes W; eraser → `''`. State length stays 54.
- [ ] Step 2: run → FAIL.
- [ ] Step 3 (GREEN): implement cycling; drop the intermediate `validateCube` gate
  (validation stays in `handleSolve`).
- [ ] Step 4: run → PASS; full suite.
- [ ] Step 5: commit "Cycle sticker colors on repeat clicks in paint mode".

### Task 4: Eye & layers view controls

**Files:** Modify `src/components/Cube3D.tsx`, `src/components/Cube3D.css`, `src/App.tsx`;
test `src/test/cube3d-view.test.tsx`.

**Interfaces:** Produces: `Cube3D` props `transparent?: boolean`, `exploded?: boolean`;
stage classes `transparent`/`exploded`; App toggle buttons rendered only in the 3D view.

- [ ] Step 1 (RED): tests — `Cube3D` with `transparent` → stage has class `transparent`;
  with `exploded` → face transform translate distance grows; App 3D view shows two
  toggle buttons, clicking adds the class to the stage.
- [ ] Step 2: run → FAIL.
- [ ] Step 3 (GREEN): add props + CSS + App buttons/state.
- [ ] Step 4: run → PASS; full suite.
- [ ] Step 5: commit "Add eye and layers view controls to the 3D cube".

### Task 5: Docs, specs, final gates

**Files:** Modify `README.md`, `docs/ARCHITECTURE.md`, specs (git-ignored).

- [ ] Step 1: document the four features.
- [ ] Step 2: `npm run lint && npm test && npm run build` → all green.
- [ ] Step 3: commit "Document the interaction upgrades".