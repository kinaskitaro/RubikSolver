# EGM_PLAN — Fix review findings in cube-solver

## Phase 1 — The Elephant (spec, no feature code)

**Goal:** resolve the four review findings recorded in `docs/ARCHITECTURE.md` §5
without changing any other behaviour. Gates (`npm run lint`, `npm test`,
`npm run build`) must stay green.

### Fix 1 — 3D paint callback arity (behaviour bug)
`Cube3D` declares `onStickerClick?: (faceIndex: number, cellIndex: number) => void`
and calls it with two args; `App.handlePaintSticker(index)` expects the flat
54-char index, and `FaceNet` already passes `faceIndex*9 + row*3 + col`.
**Decision:** change `Cube3D`'s prop to `(flatIndex: number) => void` and call
`onStickerClick(faceIndex * 9 + cellIndex)`. This matches the existing contract
used by FaceNet and App; no App change needed.
**Rejected alternative:** computing the index inside App — duplicates layout
knowledge in the UI layer and diverges from FaceNet's contract.

### Fix 2 — dead placeholder
Delete `src/components/cube/Cube3D.tsx` and `src/test/Cube3D.test.tsx`.
Verified: nothing in `src/` imports `components/cube/Cube3D` except that test.

### Fix 3 — duplicate colour↔face mapping
`cubeState.ts` has `colorToFace`/`faceToColor`; `solverAdapter.ts` re-declares
`COLOR_TO_FACE`. **Decision:** export `colorToFace` and `faceToColor` from
`cubeState.ts` and import them in `solverAdapter.ts`, deleting its private copy.
`VALID_COLORS` stays derived from the imported map's keys. Behaviour identical.

### Fix 4 — redundant INVERSE_FACES
`INVERSE_FACES` pairs every face with `true`. **Decision:** derive it from
`FACES`: `const INVERSE_FACES = FACES.map(f => [f, true] as const)`.

## Phase 2 — The Goldfish (hidden flaws / edge cases, found before coding)

1. **Eraser + flat-index fix interaction:** erasing writes `''`, which
   `validateCube` rejects (9-per-colour invariant), so erasing the last sticker
   of a colour is a no-op. Must remain a no-op after the arity fix — the fix
   changes *which* index is written, not validation.
2. **Back-face double flip:** `slotFor` flips the back face for *display*, but
   the click handler passes the flat in-face `idx`, so `faceIndex*9 + idx` is
   correct with no extra flip. A naive "fix" that also flips row/col would
   corrupt back-face painting.
3. **Test-count shift:** deleting the placeholder test removes one suite; the
   remaining suites must still pass unmodified (no App imports of the placeholder).
4. **`verbatimModuleSyntax`:** the new imports in `solverAdapter.ts` are value
   imports (maps), not types — no `import type` needed; keep existing import
   style valid.

**Isolation:** this chat is already a ThinkRail workspace on its own branch
(`project-review-docs`), satisfying the worktree requirement natively.

## Execution order
Fix 1 → Fix 2 → Fix 3 → Fix 4, then run lint + test + build once, review the
diff, and commit each fix separately (repo style: prose subjects).