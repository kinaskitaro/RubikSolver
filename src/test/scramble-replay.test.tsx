import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import App from '../App';

describe('scramble replay keeps slice and rotation moves', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('applies and replays the full typed sequence including slice moves', () => {
    const { container } = render(<App />);
    const input = container.querySelector<HTMLInputElement>('input[aria-label="Scramble sequence"]')!;
    fireEvent.change(input, { target: { value: 'R U M' } });
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[title="Apply the typed moves at once"]')!);
    const code = container.querySelector('.solution code');
    expect(code).not.toBeNull();
    expect(code!.textContent).toContain('M');
    // The replay list must match the applied sequence (3 moves).
    expect(code!.textContent.trim().split(/\s+/)).toHaveLength(3);
  });
});