/**
 * Measures the rendered width of text in PDF points.
 *
 * @param text - Text to measure.
 * @returns The measured width in PDF points.
 */
export type TextWidthMeasurer = (text: string) => number;

/**
 * Configuration for wrapping text within a PDF layout.
 *
 * @see {@link TextWidthMeasurer}
 */
export interface TextWrapOptions {
  /** Maximum available width in PDF points. */
  maxWidth: number;

  /** Function used to measure rendered text. */
  measureText: TextWidthMeasurer;
}