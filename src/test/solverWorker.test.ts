import { describe, it, expect } from 'vitest';
import { handleSolveMessage } from '../engine/solverWorker';
import { createSolvedCube, applyMoves } from '../engine/cubeState';

describe('solverWorker.handleSolveMessage', () => {
  it('returns moves for a valid scrambled state', async () => {
    const state = applyMoves(createSolvedCube(), ['R', 'U', "R'", 'U\'']);
    const result = await handleSolveMessage(state);
    expect(result.ok).toBe(true);
    expect(result.moves!.length).toBeGreaterThan(0);
  });

  it('returns an error for an invalid state', async () => {
    const result = await handleSolveMessage('too-short');
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/54/);
  });
});