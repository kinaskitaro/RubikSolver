import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import Cube3D from '../components/Cube3D';
import App from '../App';
import { createSolvedCube } from '../engine/cubeState';

describe('Cube3D view toggles', () => {
  afterEach(cleanup);

  it('adds the transparent class when transparent', () => {
    const { container } = render(<Cube3D state={createSolvedCube()} transparent />);
    expect(container.querySelector('.cube-stage')!.className).toContain('transparent');
  });

  it('pushes faces outward when exploded', () => {
    const { container } = render(<Cube3D state={createSolvedCube()} exploded />);
    const face = container.querySelector('.cube-idle .face') as HTMLElement;
    // HALF = 47px normally; exploded adds 46px.
    expect(face.style.transform).toContain('translateZ(93px)');
  });

  it('keeps the normal translate distance when not exploded', () => {
    const { container } = render(<Cube3D state={createSolvedCube()} />);
    const face = container.querySelector('.cube-idle .face') as HTMLElement;
    expect(face.style.transform).toContain('translateZ(47px)');
  });
});

describe('App 3D view toggles', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('exposes eye and layers toggles in the 3D view and they activate the modes', () => {
    const { container } = render(<App />);
    const tab3d = Array.from(container.querySelectorAll('button.tab')).find(
      (b) => b.textContent === '3D'
    )!;
    fireEvent.click(tab3d);
    const eye = container.querySelector<HTMLButtonElement>('button[aria-label="Toggle see-through"]')!;
    const layers = container.querySelector<HTMLButtonElement>('button[aria-label="Toggle layers"]')!;
    expect(eye).toBeTruthy();
    expect(layers).toBeTruthy();
    fireEvent.click(eye);
    expect(container.querySelector('.cube-stage')!.className).toContain('transparent');
    fireEvent.click(layers);
    expect(container.querySelector('.cube-stage')!.className).toContain('exploded');
  });
});