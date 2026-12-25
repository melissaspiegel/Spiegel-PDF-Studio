import { PDFDocument, PDFString, StandardFonts, rgb } from 'pdf-lib';
import type { PDFFont, PDFPage } from 'pdf-lib';
import type { PdfEditableDocument } from '../types/pdf-document.types';
import { wrapDocumentText } from '../utils/pdf-document/wrap-document-text';
import { normalizeColor, normalizeLineHeight } from '../utils/pdf-document/source-typography';
import type { WrappedLine } from '../utils/pdf-document/wrap-document-text';

const LETTER: [number, number] = [612, 792];
const MARGIN = 48;

/**
 * Rebuilds a single-column US Letter PDF from editable blocks.
 * Text is written in document order, never rasterized.
 *
 * @remarks Standard Helvetica supports WinAnsi, not arbitrary Unicode.
 * Unsupported characters cause a clear error instead of being discarded.
 * This does not create a PDF/UA-tagged document.
 */
export class PdfDocumentExportService {
  static async export(document: PdfEditableDocument): Promise<File> {
    const pdf = await PDFDocument.create();
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);
    const boldItalic = await pdf.embedFont(StandardFonts.HelveticaBoldOblique);
    pdf.setTitle(document.blocks.find((block) => block.type === 'title')?.content ?? document.fileName);
    pdf.setLanguage('en-US');

    let page = pdf.addPage(LETTER);
    let y = LETTER[1] - MARGIN;

    const newPage = () => {
      page = pdf.addPage(LETTER);
      y = LETTER[1] - MARGIN;
    };

    for (const block of document.blocks) {
      if (!block.content.trim()) continue;

      const font = block.formatting.italic
        ? (block.formatting.bold ? boldItalic : italic)
        : (block.formatting.bold ? bold : regular);
      const size = block.formatting.fontSizePt;
      if (!Number.isFinite(size) || size < 8 || size > 32) {
        throw new Error('Choose a font size between 8 and 32 points.');
      }

      const measure = (text: string) => font.widthOfTextAtSize(text, size);
      let lines: WrappedLine[];

      try {
        lines = wrapDocumentText(block.content, LETTER[0] - MARGIN * 2, measure);
      } catch (error) {
        throw new Error(`Unable to render block "${block.content.slice(0, 40)}": ${error instanceof Error ? error.message : String(error)}`);
      }

      const lineHeight = size * normalizeLineHeight(block.formatting.lineHeight);
      const spacing = block.type === 'heading' ? 7 : 4;
      const hex = normalizeColor(block.formatting.color);
      const color = rgb(
        parseInt(hex.slice(1, 3), 16) / 255,
        parseInt(hex.slice(3, 5), 16) / 255,
        parseInt(hex.slice(5, 7), 16) / 255,
      );

      // Keep a section heading with at least one following line where possible.
      const minimum = lineHeight * (block.type === 'heading' ? 2 : 1) + spacing + (block.type === 'heading' ? 14 : 0);
      if (y - minimum < MARGIN) newPage();
      y -= spacing;

      for (const line of lines) {
        if (y - lineHeight < MARGIN) newPage();
        const baseline = y - size;

        if (line.text) {
          page.drawText(line.text, { x: MARGIN, y: baseline, font, size, color });

          for (const link of line.links) {
            const left = MARGIN + measure(line.text.slice(0, link.start));
            const right = MARGIN + measure(line.text.slice(0, link.end));
            this.addLink(pdf, page, font, size, left, right, baseline, link.url);
          }
        }

        y -= lineHeight;
      }
      y -= 4;
    }

    const bytes = await pdf.save();
    return new File(
      [new Uint8Array(bytes)],
      document.fileName.replace(/\.pdf$/i, '') + '-edited.pdf',
      { type: 'application/pdf' },
    );
  }

  /**
   * Registers a URI annotation without replacing existing annotations.
   * Uses pdf-lib's low-level PDF object API.
   */
  private static addLink(
    pdf: PDFDocument, page: PDFPage, font: PDFFont, size: number,
    left: number, right: number, baseline: number, url: string,
  ): void {
    const height = font.heightAtSize(size, { descender: false });
    const annotation = pdf.context.obj({
      Type: 'Annot',
      Subtype: 'Link',
      Rect: [left, baseline - size * 0.2, right, baseline + height],
      Border: [0, 0, 0],
      A: { S: 'URI', URI: PDFString.of(url) },
    });
    page.node.addAnnot(pdf.context.register(annotation));
  }
}
