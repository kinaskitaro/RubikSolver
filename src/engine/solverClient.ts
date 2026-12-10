// src/engine/solverClient.ts
//
// Main-thread client for the solver Web Worker. It owns the worker lifecycle
// (one reusable worker keeps the precomputed Kociemba tables warm) and falls
// back to the direct solver when workers are unavailable (e.g. test
// environments) or the worker transport fails.

import { solveCube } from './solverAdapter';
import type { SolveRequest, SolveResult, StatusMessage } from './solverWorker';

type Pending = {
  resolve: (moves: string[]) => void;
  reject: (err: Error) => void;
};

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

/** Test hook: drop the cached worker so each test starts clean. */
export function resetSolverClient(): void {
  worker?.terminate();
  worker = null;
  pending.clear();
  nextId = 1;
}

function ensureWorker(factory?: () => Worker | null): Worker | null {
  if (worker) return worker;
  const w =
    factory
      ? factory()
      : (() => {
          try {
            return new Worker(new URL('./solverWorker.ts', import.meta.url), {
              type: 'module',
            });
          } catch {
            return null;
          }
        })();
  if (!w) return null;
  worker = w;
  w.onmessage = (e: MessageEvent) => {
    const msg = e.data as SolveResult | StatusMessage;
    if (msg.type === 'status') return;
    const result = msg as SolveResult;
    const p = pending.get(result.id);
    if (!p) return;
    pending.delete(result.id);
    if (result.ok) p.resolve(result.moves ?? []);
    else p.reject(new Error(result.error ?? 'Solver failed'));
  };
  w.onerror = () => {
    // Transport failed: reject everything in flight and allow a fresh attempt.
    worker = null;
    for (const p of pending.values()) p.reject(new Error('Solver worker failed'));
    pending.clear();
  };
  return w;
}

/**
 * Solve a cube state through the Web Worker, falling back to the direct
 * solver when no worker is available. `onStatus` receives progress texts.
 */
export async function solveCubeAsync(
  state: string,
  opts?: {
    workerFactory?: () => Worker | null;
    onStatus?: (text: string) => void;
    /** Target solution length; clamped to 16–24, default 20. */
    maxDepth?: number;
  },
): Promise<string[]> {
  const depth = Math.min(24, Math.max(16, Math.round(opts?.maxDepth ?? 20)));
  // Under Vitest (and any environment without worker support) use the
  // direct path unless a factory is explicitly supplied. Vitest replaces
  // `Worker` with a stub that never posts back, so the default factory
  // (creating a real Worker) would hang the suite.
  const workerAvailable =
    typeof Worker !== 'undefined' && /Worker\s*\{/.test(String(Worker));
  if (!workerAvailable && !opts?.workerFactory) return solveCube(state, depth);

  const w = ensureWorker(opts?.workerFactory);
  if (!w) return solveCube(state, depth);

  return new Promise<string[]>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    opts?.onStatus?.('Calculating the solution…');
    const req: SolveRequest = { type: 'solve', id, state, maxDepth: depth };
    w.postMessage(req);
  });
}