import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import App from '../App';
import { createSolvedCube, applyMove } from '../engine/cubeState';

describe('keyboard face turns', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  const stateValue = (container: HTMLElement) =>
    container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!.value;

  it('uppercase key turns the face clockwise', () => {
    const { container } = render(<App />);
    fireEvent.keyDown(window, { key: 'R' });
    expect(stateValue(container)).toBe(applyMove(createSolvedCube(), 'R'));
  });

  it('lowercase key turns the face counterclockwise', () => {
    const { container } = render(<App />);
    fireEvent.keyDown(window, { key: 'r' });
    expect(stateValue(container)).toBe(applyMove(createSolvedCube(), "R'"));
  });

  it('ignores keys typed inside the state textarea', () => {
    const { container } = render(<App />);
    const ta = container.querySelector<HTMLTextAreaElement>('textarea[aria-label="Cube state"]')!;
    fireEvent.keyDown(ta, { key: 'R' });
    expect(stateValue(container)).toBe(createSolvedCube());
  });
});