/**
 * Public API for PDF geometry calculations.
 *
 * @packageDocumentation
 */

export type {
  PdfPoint,
  PdfRect,
  PdfQuad,
} from './pdf-geometry.types';

export { quadToRect } from './quad-to-rect';

export { rectanglesOverlap } from './rectangles-overlap';

export { getAvailableWidth } from './get-available-width';