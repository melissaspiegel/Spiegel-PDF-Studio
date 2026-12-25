import { describe, expect, it } from 'vitest';

import { rectanglesOverlap } from './rectangles-overlap';

import type { PdfRect } from './pdf-geometry.types';

describe('rectanglesOverlap', () => {
  const rectangle: PdfRect = {
    x: 10,
    y: 10,
    width: 100,
    height: 50,
  };

  it('detects overlapping rectangles', () => {
    expect(
      rectanglesOverlap(rectangle, {
        x: 50,
        y: 30,
        width: 100,
        height: 50,
      })
    ).toBe(true);
  });

  it('returns false for horizontally separated rectangles', () => {
    expect(
      rectanglesOverlap(rectangle, {
        x: 200,
        y: 10,
        width: 50,
        height: 50,
      })
    ).toBe(false);
  });

  it('returns false for vertically separated rectangles', () => {
    expect(
      rectanglesOverlap(rectangle, {
        x: 10,
        y: 200,
        width: 50,
        height: 50,
      })
    ).toBe(false);
  });

  it('returns false when rectangles only touch edges', () => {
    expect(
      rectanglesOverlap(rectangle, {
        x: 110,
        y: 10,
        width: 50,
        height: 50,
      })
    ).toBe(false);
  });

  it('detects a rectangle contained within another rectangle', () => {
    expect(
      rectanglesOverlap(rectangle, {
        x: 20,
        y: 20,
        width: 10,
        height: 10,
      })
    ).toBe(true);
  });

  it('detects identical rectangles', () => {
    expect(
      rectanglesOverlap(rectangle, rectangle)
    ).toBe(true);
  });

  it('returns false for a zero-width rectangle', () => {
    expect(
      rectanglesOverlap(rectangle, {
        x: 20,
        y: 20,
        width: 0,
        height: 10,
      })
    ).toBe(false);
  });
});