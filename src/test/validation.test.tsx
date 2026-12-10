import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import App from '../App';
import { createSolvedCube } from '../engine/cubeState';

describe('live cube-state validation', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  const stateValue = (container: HTMLElement) =>
    container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!.value;

  it('shows no validation message for a solved cube', () => {
    const { container } = render(<App />);
    expect(container.querySelector('.validation-box')).toBeNull();
  });

  it('names the defect when the counts break (10 white / 8 blue)', () => {
    const { container } = render(<App />);
    const ta = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!;
    const bad = createSolvedCube().split('');
    bad[0] = 'W'; // keep as W
    bad[45] = 'W'; // B-face sticker becomes white
    bad[46] = 'B'; // B-face sticker becomes blue
    fireEvent.change(ta, { target: { value: bad.join('') } });
    const box = container.querySelector('.validation-box');
    expect(box).not.toBeNull();
    expect(box!.textContent).toMatch(/white/i);
    expect(box!.textContent).toMatch(/blue/i);
  });

  it('names a defect when the centers are not distinct', () => {
    const { container } = render(<App />);
    const ta = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!;
    const bad = createSolvedCube().split('');
    bad[4] = 'R'; // U center becomes red — duplicates the R center (counts shift too)
    fireEvent.change(ta, { target: { value: bad.join('') } });
    // The engine reports whichever check fails first; with the duplicate
    // center also breaking the counts, the counts message names the colors.
    expect(container.querySelector('.validation-box')!.textContent).toMatch(/red/i);
  });

  it('names the defect when a color appears fewer than nine times', () => {
    const { container } = render(<App />);
    const ta = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!;
    const bad = createSolvedCube().split('');
    bad[0] = 'W'; // already W — replace two U stickers with blue instead
    bad[0] = 'B';
    bad[1] = 'B';
    fireEvent.change(ta, { target: { value: bad.join('') } });
    expect(container.querySelector('.validation-box')!.textContent).toMatch(/blue/i);
  });
});