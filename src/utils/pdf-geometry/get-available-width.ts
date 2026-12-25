import type { PdfRect } from './pdf-geometry.types';

/**
 * Calculates the horizontal space available for
 * expanding existing PDF text.
 *
 * @remarks
 * Expansion stops at the nearest obstacle on the
 * same line or at the right page margin.
 *
 * The original text width is retained as the minimum
 * available width. This function does not reflow
 * surrounding content.
 *
 * @param original - Original text bounding rectangle.
 * @param obstacles - Neighboring text and annotation rectangles.
 * @param pageWidth - Total page width in PDF points.
 * @param margin - Right page margin in PDF points.
 * @param gap - Minimum separation from neighboring content.
 *
 * @returns Available horizontal width in PDF points.
 *
 * @see {@link PdfRect}
 */
export function getAvailableWidth(
  original: PdfRect,
  obstacles: PdfRect[],
  pageWidth: number,
  margin = 48,
  gap = 2
): number {
  const originalRight = original.x + original.width;

  let rightEdge = Math.max(
    originalRight,
    pageWidth - margin
  );

  for (const obstacle of obstacles) {
    if (obstacle.width <= 0 || obstacle.height <= 0) {
      continue;
    }

    const sameLine =
      obstacle.y < original.y + original.height &&
      obstacle.y + obstacle.height > original.y;

    const extendsToRight =
      obstacle.x + obstacle.width > originalRight;

    if (!sameLine || !extendsToRight) {
      continue;
    }

    const obstacleBoundary = Math.max(
      originalRight,
      obstacle.x - gap
    );

    rightEdge = Math.min(
      rightEdge,
      obstacleBoundary
    );
  }

  return rightEdge - original.x;
}