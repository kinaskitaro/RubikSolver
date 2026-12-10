import { describe, it, expect, beforeEach } from 'vitest';
import { solveCubeAsync, resetSolverClient } from '../engine/solverClient';
import { createSolvedCube } from '../engine/cubeState';

// Minimal fake Worker that answers every request with a canned solution.
class FakeWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  postMessage(msg: { id: number }) {
    setTimeout(() => {
      this.onmessage?.({ data: { id: msg.id, ok: true, moves: ['R', 'U'] } } as never);
    }, 0);
  }
  terminate() {}
}

describe('solverClient', () => {
  beforeEach(() => resetSolverClient());

  it('routes a solve request through the worker and resolves with its moves', async () => {
    const moves = await solveCubeAsync(createSolvedCube(), {
      workerFactory: () => new FakeWorker() as unknown as Worker,
    });
    expect(moves).toEqual(['R', 'U']);
  });

  it('falls back to the direct solver when no worker is available', async () => {
    const moves = await solveCubeAsync(createSolvedCube(), {
      workerFactory: () => null,
    });
    expect(moves).toEqual([]); // solved cube short-circuits
  });

  it('reports status through onStatus while a worker solve is in flight', async () => {
    const seen: string[] = [];
    await solveCubeAsync(createSolvedCube(), {
      workerFactory: () => new FakeWorker() as unknown as Worker,
      onStatus: (t) => seen.push(t),
    });
    expect(seen.length).toBeGreaterThan(0);
  });
});