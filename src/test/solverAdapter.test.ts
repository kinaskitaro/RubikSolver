import { describe, it, expect } from 'vitest';
import { Cube, initSolver } from 'rubik-solver';
import { solveCube } from '../engine/solverAdapter';
import { createSolvedCube, applyMoves, faceToColor } from '../engine/cubeState';

initSolver();

// Solved facelet string in face letters (U R F D L B order).
const SOLVED_FACELETS =
  'UUUUUUUUU' + 'RRRRRRRRR' + 'FFFFFFFFF' + 'DDDDDDDDD' + 'LLLLLLLLL' + 'BBBBBBBBB';

/** Build a colour state from a solver Cube whose internals were mutated. */
function colourFromMutatedCube(mutate: (c: Cube) => void): string {
  const c = Cube.fromString(SOLVED_FACELETS);
  mutate(c);
  return c.asString().split('').map((f) => faceToColor[f]).join('');
}

describe('solveCube correctness diagnostics', () => {
  it('rejects duplicate center colors', async () => {
    const bad = createSolvedCube().split('');
    bad[13] = 'W'; // R center becomes the U center color
    await expect(solveCube(bad.join(''))).rejects.toThrow(
      /centers must be six different colors/i
    );
  });

  it('reports an edge flip', async () => {
    const state = colourFromMutatedCube((c) => {
      c.eo[0] = (c.eo[0] + 1) % 2;
    });
    await expect(solveCube(state)).rejects.toThrow(/Edge flip error/i);
  });

  it('reports a corner twist', async () => {
    const state = colourFromMutatedCube((c) => {
      c.co[0] = (c.co[0] + 1) % 3;
    });
    await expect(solveCube(state)).rejects.toThrow(/Corner twist error/i);
  });

  it('reports a parity swap', async () => {
    const state = colourFromMutatedCube((c) => {
      const t = c.ep[0];
      c.ep[0] = c.ep[1];
      c.ep[1] = t;
    });
    await expect(solveCube(state)).rejects.toThrow(/Parity error/i);
  });

  it('solves a valid scramble', async () => {
    const state = applyMoves(createSolvedCube(), ['R', 'U', "R'", 'U\'']);
    const seq = await solveCube(state);
    expect(seq.length).toBeGreaterThan(0);
  });

  it('returns an empty list for a solved cube', async () => {
    expect(await solveCube(createSolvedCube())).toEqual([]);
  });
});