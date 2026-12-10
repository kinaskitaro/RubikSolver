// src/engine/solverWorker.ts
//
// Web Worker that runs Kociemba table generation and solving off the main
// thread (mirroring the reference site's worker-based table generation).
// The message logic is extracted as a pure handler so it is unit-testable
// outside a worker context.

import { solveCube } from './solverAdapter';

export interface SolveRequest {
  type: 'solve';
  id: number;
  state: string;
  maxDepth?: number;
}

export interface SolveResult {
  type: 'result';
  id: number;
  ok: boolean;
  moves?: string[];
  error?: string;
}

export interface StatusMessage {
  type: 'status';
  text: string;
}

/** Pure handler shared by the worker context and the tests. */
export async function handleSolveMessage(
  state: string,
  maxDepth?: number,
): Promise<{ ok: boolean; moves?: string[]; error?: string }> {
  try {
    const moves = await solveCube(state, maxDepth);
    return { ok: true, moves };
  } catch (e) {
    return { ok: false, error: String(e instanceof Error ? e.message : e) };
  }
}

// Wire the worker only inside a real worker context (no `document` there),
// so importing this module in tests (DOM environment) stays side-effect free.
if (typeof document === 'undefined') {
  const workerSelf = self as unknown as {
    onmessage: ((e: MessageEvent) => void) | null;
    postMessage: (msg: SolveResult | StatusMessage) => void;
  };

  workerSelf.onmessage = async (e: MessageEvent) => {
    const msg = e.data as SolveRequest;
    if (!msg || msg.type !== 'solve') return;
    const result = await handleSolveMessage(msg.state, msg.maxDepth);
    workerSelf.postMessage({ id: msg.id, ...result });
  };

  workerSelf.postMessage({ type: 'status', text: 'Solver ready' });
}