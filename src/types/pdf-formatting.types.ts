/**
 * Represents the complete typography configuration
 * for a PDF text element.
 *
 * @remarks
 * Used by the formatting toolbar, PDF editing service,
 * preference storage, and document export.
 *
 * Font sizes are expressed in PDF points rather than
 * CSS pixels. Line height is a unitless multiplier.
 *
 * @see {@link PdfTextStyle}
 * @see {@link https://pdf-lib.js.org/ | pdf-lib}
 */
export interface PdfFormatting {
  /** Font family used to render the text. */
  fontFamily: string;

  /** Font size in PDF points. */
  fontSizePt: number;

  /** Numeric font weight, such as 400 or 700. */
  fontWeight: number;

  /** Normal or italic font styling. */
  fontStyle: 'normal' | 'italic';

  /** Text color represented as a hexadecimal value. */
  color: string;

  /** Unitless line-height multiplier. */
  lineHeight: number;

  /** Additional character spacing in PDF points. */
  letterSpacing: number;

  /** Whether the text is underlined. */
  underline: boolean;
}

/**
 * Represents formatting and positioning information
 * extracted from existing PDF text.
 *
 * @remarks
 * Formatting is represented using Partial<PdfFormatting>
 * because PDF extraction may not reliably identify every
 * original formatting property.
 *
 * Missing properties represent unknown values, not
 * necessarily default values.
 *
 * @see {@link PdfFormatting}
 * @see {@link https://www.typescriptlang.org/docs/handbook/utility-types.html#partialtype | Partial utility type}
 */
export interface PdfTextStyle {
  /** Original text extracted from the document. */
  text: string;

  /** Zero-based page index. */
  pageIndex: number;

  /** Formatting properties identified during extraction. */
  formatting: Partial<PdfFormatting>;

  /** Text geometry and baseline positioning. */
  position: {
    x: number;
    y: number;
    baseline: number;
    width: number;
    height: number;
  };
}