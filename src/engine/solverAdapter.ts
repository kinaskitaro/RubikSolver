// src/engine/solverAdapter.ts
import { Cube, initSolver, solve } from 'rubik-solver';
import { colorToFace as COLOR_TO_FACE, validateCenters } from './cubeState';

/**
 * Our app stores cube state as 54 color characters in U R F D L B order:
 *   W=White(U)  R=Red(R)  G=Green(F)  Y=Yellow(D)  O=Orange(L)  B=Blue(B)
 * rubik-solver expects face letters (U R F D L B) in the same order, so we
 * map each color to its face letter before parsing. The mapping is shared
 * with cubeState.ts (single source of truth).
 */

const VALID_COLORS = Object.keys(COLOR_TO_FACE);

function toFaceletString(state: string): string {
  if (state.length !== 54) {
    throw new Error(`Invalid cube state: expected 54 characters, got ${state.length}`);
  }
  let out = '';
  for (const ch of state) {
    const face = COLOR_TO_FACE[ch];
    if (!face) {
      throw new Error(`Invalid sticker "${ch}" — expected one of ${VALID_COLORS.join(', ')}`);
    }
    out += face;
  }
  return out;
}

/**
 * Solve a cube state string (54 colors, U R F D L B order) using the
 * Kociemba two-phase algorithm (via `rubik-solver`).
 * @param maxDepth target solution length (clamped to 16–24, default 20);
 *                 a 24-move fallback is attempted when the target fails.
 * @returns list of moves (e.g. ["R","U","R'","U'"]) or [] when already solved.
 * @throws on invalid input, duplicate center colors, mathematically invalid
 *         states (names the defect: edge flip, corner twist, parity swap),
 *         or when no solution is found within the depth limit.
 */
export async function solveCube(state: string, maxDepth = 20): Promise<string[]> {
  const depth = Math.min(24, Math.max(16, Math.round(maxDepth)));
  const facelet = toFaceletString(state);
  if (!validateCenters(state)) {
    throw new Error('Cube centers must be six different colors — check your entry');
  }
  const cube = Cube.fromString(facelet);
  // Mathematical-invalidity diagnostics (edge flip, corner twist, parity swap).
  const verdict = cube.verify();
  if (typeof verdict === 'string') {
    throw new Error(verdict.replace(/^Invalid cube:\s*/, ''));
  }
  // One-time table precomputation (~1-2 s); later calls are no-ops.
  // Also required before move()/scramble() (library docs omit this).
  initSolver();
  if (cube.isSolved()) return [];
  // Target the requested depth; fall back to 24 for slow/edge cases.
  let seq = solve(cube, depth);
  if (seq === null) seq = solve(cube, 24);
  if (seq === null) {
    throw new Error('No solution found');
  }
  return seq.split(' ').filter(Boolean);
}
