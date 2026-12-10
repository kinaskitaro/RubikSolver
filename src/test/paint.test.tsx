import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import App from '../App';
import { createSolvedCube } from '../engine/cubeState';

describe('paint-mode color cycling', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  const stickers = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('button.net-sticker'));
  const stateValue = (container: HTMLElement) =>
    container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!.value;

  it('repeat-clicking a sticker with the brush color cycles to the next palette color', () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[aria-label="Paint W"]')!);
    // Re-query after the re-render: first sticker (U face, index 0) is W = brush → cycles to Y.
    fireEvent.click(stickers(container)[0]);
    expect(stateValue(container)[0]).toBe('Y');
    expect(stateValue(container).length).toBe(54);
  });

  it('clicking a different sticker paints the brush color', () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[aria-label="Paint W"]')!);
    // F face center (green, flat index 22) → painted white.
    fireEvent.click(stickers(container)[22]);
    expect(stateValue(container)[22]).toBe('W');
  });

  it('the eraser removes a sticker (state shrinks to 53 chars)', () => {
    const { container } = render(<App />);
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[aria-label="Paint W"]')!);
    fireEvent.click(container.querySelector<HTMLButtonElement>('button[aria-label="Eraser"]')!);
    fireEvent.click(stickers(container)[0]);
    const v = stateValue(container);
    expect(v.length).toBe(53);
    expect(v).toBe(createSolvedCube().slice(1)); // first sticker removed, rest shifted
  });
});