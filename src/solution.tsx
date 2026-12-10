import { useEffect, useState } from 'react';
import { validateStateMessage } from './engine/cubeState';
import { solveCube } from './engine/solverAdapter';

/** Reads the cube state once from the URL (initial state, not an effect). */
function initialCube(): string {
  return new URLSearchParams(window.location.search).get('cube') ?? '';
}

/**
 * Standalone solution view opened in a new tab (mirroring the reference
 * site's solution.php?cube= flow). The cube state is read from the URL so
 * the scramble on the main page stays untouched.
 */
function Solution() {
  const [cube] = useState(initialCube);
  const [moves, setMoves] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!cube) return;
    let cancelled = false;
    solveCube(cube)
      .then((seq) => { if (!cancelled) setMoves(seq); })
      .catch((e) => { if (!cancelled) setError(String(e)); });
    return () => { cancelled = true; };
  }, [cube]);

  const validation = cube ? validateStateMessage(cube) : 'No cube state in the URL.';

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 style={{ fontSize: 20, margin: 0 }}>Solution</h1>
      </header>
      <main className="app-main" style={{ gridTemplateColumns: '1fr' }}>
        <section className="cube-area">
          {(validation || error) && <pre className="error-box">{error || validation}</pre>}
          {moves && (
            <div className="solution">
              <h2>Solution ({moves.length})</h2>
              <code>{moves.join(' ')}</code>
            </div>
          )}
          {!validation && !error && !moves && <p className="flat-label">Calculating the solution…</p>}
        </section>
      </main>
      <footer className="app-footer">
        <p>This tab shows the solution for the cube state copied from the solver page.</p>
      </footer>
    </div>
  );
}

export default Solution;