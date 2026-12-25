/** Semantic roles supported by the resume editor. */
export type PdfBlockType =
  | 'title'
  | 'subtitle'
  | 'heading'
  | 'paragraph'
  | 'contact'
  | 'list';

/**
 * Normalized typography for the reflowable document.
 * This intentionally does not reuse the PDF patch editor's saved preferences.
 */
export interface PdfBlockFormatting {
  fontSizePt: number;
  bold: boolean;
  /** Defaults to regular when source metadata is unavailable. */
  italic?: boolean;
  /** sRGB hex color, for example #244c64. */
  color?: string;
  /** Unitless multiplier of fontSizePt. */
  lineHeight?: number;
}

/** Best-effort typography detected in the source PDF. */
export interface PdfSourceStyle {
  bold?: boolean;
  italic?: boolean;
  color?: string;
}

/** A text fragment in source PDF coordinates (origin at bottom left). */
export interface PdfSourceRun {
  text: string;
  x: number;
  y: number;
  width: number;
  fontSizePt: number;
  style?: PdfSourceStyle;
}

/** External hyperlink annotation in source PDF coordinates. */
export interface PdfSourceLink {
  rect: [number, number, number, number];
  url: string;
}

/** A detected line, before semantic section classification. */
export interface PdfSourceLine {
  text: string;
  pageIndex: number;
  y: number;
  fontSizePt: number;
  urls: string[];
  style?: PdfSourceStyle;
}

/**
 * An independently editable block; pageIndex refers to the source,
 * not the exported page, because the content can reflow.
 */
export interface PdfEditableBlock {
  id: string;
  type: PdfBlockType;
  content: string;
  pageIndex: number;
  formatting: PdfBlockFormatting;
}

/** Single source of truth for the structured editor. */
export interface PdfEditableDocument {
  id: string;
  fileName: string;
  blocks: PdfEditableBlock[];
}
