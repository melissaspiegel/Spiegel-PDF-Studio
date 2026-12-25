import type { PdfRect } from './pdf-geometry.types';

/**
 * Determines whether two axis-aligned rectangles
 * share a positive area.
 *
 * @remarks
 * Rectangles that only touch at an edge or corner
 * are not considered overlapping.
 *
 * @param first - The first rectangle.
 * @param second - The second rectangle.
 * @returns True when the rectangles overlap.
 *
 * @see {@link PdfRect}
 */
export function rectanglesOverlap(
  first: PdfRect,
  second: PdfRect
): boolean {
  if (
    first.width <= 0 ||
    first.height <= 0 ||
    second.width <= 0 ||
    second.height <= 0
  ) {
    return false;
  }

  const horizontalOverlap =
    first.x < second.x + second.width &&
    first.x + first.width > second.x;

  const verticalOverlap =
    first.y < second.y + second.height &&
    first.y + first.height > second.y;

  return horizontalOverlap && verticalOverlap;
}