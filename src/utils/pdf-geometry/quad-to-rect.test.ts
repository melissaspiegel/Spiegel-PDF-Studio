import { describe, expect, it } from 'vitest';

import { quadToRect } from './quad-to-rect';

import type { PdfQuad } from './pdf-geometry.types';

describe('quadToRect', () => {
  it('converts a quadrilateral into a bounding rectangle', () => {
    const quad: PdfQuad = {
      upperLeft: { x: 10, y: 20 },
      upperRight: { x: 110, y: 20 },
      lowerLeft: { x: 10, y: 50 },
      lowerRight: { x: 110, y: 50 },
    };

    const result = quadToRect(quad);

    expect(result).toEqual({
      x: 10,
      y: 20,
      width: 100,
      height: 30,
    });
  });
});