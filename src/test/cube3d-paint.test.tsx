import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Cube3D from '../components/Cube3D';
import { createSolvedCube } from '../engine/cubeState';

// Regression guard for the 2026 paint-arity fix: Cube3D must report the FLAT
// 54-char index (faceIndex*9 + cellIndex), matching FaceNet/App's contract.
// Before the fix it passed (faceIndex, cellIndex) and App wrote to indices 0-5.
describe('Cube3D paint callback', () => {
  it('reports the flat index of the clicked sticker', () => {
    const onStickerClick = vi.fn();
    const { container } = render(
      <Cube3D state={createSolvedCube()} inputMode onStickerClick={onStickerClick} />
    );
    // Stickers render face-by-face in URFDLB order: 9 buttons per face.
    const stickers = container.querySelectorAll('button.sticker');
    expect(stickers.length).toBe(54);

    // First sticker of the F face (face index 2 in URFDLB) → flat index 18.
    fireEvent.click(stickers[2 * 9 + 0]);
    expect(onStickerClick).toHaveBeenCalledTimes(1);
    expect(onStickerClick).toHaveBeenCalledWith(18);

    // A sticker on the back face (index 5) → flat index 45 + offset, proving
    // the flattening is not disturbed by the back-face display flip.
    fireEvent.click(stickers[5 * 9 + 4]);
    expect(onStickerClick).toHaveBeenLastCalledWith(49);
  });
});