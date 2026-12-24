import { describe, expect, it } from 'vitest';

import { getAvailableWidth } from './get-available-width';

import type { PdfRect } from './pdf-geometry.types';

describe('getAvailableWidth', () => {
  const original: PdfRect = {
    x: 100,
    y: 50,
    width: 40,
    height: 20,
  };

  const pageWidth = 600;

  it('expands to the page margin when no obstacles exist', () => {
    expect(
      getAvailableWidth(original, [], pageWidth)
    ).toBe(452);
  });

  it('stops before neighboring text', () => {
    const obstacles: PdfRect[] = [
      {
        x: 200,
        y: 50,
        width: 50,
        height: 20,
      },
    ];

    expect(
      getAvailableWidth(original, obstacles, pageWidth)
    ).toBe(98);
  });

  it('ignores obstacles on another line', () => {
    const obstacles: PdfRect[] = [
      {
        x: 200,
        y: 100,
        width: 50,
        height: 20,
      },
    ];

    expect(
      getAvailableWidth(original, obstacles, pageWidth)
    ).toBe(452);
  });

  it('ignores obstacles to the left', () => {
    const obstacles: PdfRect[] = [
      {
        x: 20,
        y: 50,
        width: 50,
        height: 20,
      },
    ];

    expect(
      getAvailableWidth(original, obstacles, pageWidth)
    ).toBe(452);
  });

  it('uses the nearest obstacle regardless of array order', () => {
    const obstacles: PdfRect[] = [
      {
        x: 400,
        y: 50,
        width: 50,
        height: 20,
      },
      {
        x: 180,
        y: 50,
        width: 30,
        height: 20,
      },
    ];

    expect(
      getAvailableWidth(original, obstacles, pageWidth)
    ).toBe(78);
  });

  it('supports a custom page margin', () => {
    expect(
      getAvailableWidth(original, [], pageWidth, 60)
    ).toBe(440);
  });

  it('supports a custom obstacle gap', () => {
    const obstacles: PdfRect[] = [
      {
        x: 200,
        y: 50,
        width: 50,
        height: 20,
      },
    ];

    expect(
      getAvailableWidth(
        original,
        obstacles,
        pageWidth,
        48,
        10
      )
    ).toBe(90);
  });

  it('does not reduce the original available width', () => {
    const obstacles: PdfRect[] = [
      {
        x: 140,
        y: 50,
        width: 50,
        height: 20,
      },
    ];

    expect(
      getAvailableWidth(original, obstacles, pageWidth)
    ).toBe(original.width);
  });
});