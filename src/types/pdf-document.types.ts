import type { PdfFormatting } from './pdf-formatting.types';

/**
 * Identifies the semantic purpose of an editable
 * document block.
 */
export type PdfBlockType =
  | 'title'
  | 'subtitle'
  | 'heading'
  | 'paragraph'
  | 'contact'
  | 'list';

/**
 * Represents an independently editable section
 * extracted from a PDF document.
 *
 * @see {@link PdfBlockType}
 * @see {@link PdfFormatting}
 */
export interface PdfEditableBlock {
  id: string;
  type: PdfBlockType;
  content: string;
  pageIndex: number;
  formatting: PdfFormatting;
}

/**
 * Represents the editable document independently
 * of its original PDF file.
 *
 * @see {@link PdfEditableBlock}
 */
export interface PdfEditableDocument {
  id: string;
  fileName: string;
  blocks: PdfEditableBlock[];
}