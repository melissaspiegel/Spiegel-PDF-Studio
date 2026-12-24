import { localEngine } from '@embedpdf/engine';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const engine = localEngine();

export class PdfEditorService {
  static async replaceText(
    file: File,
    originalText: string,
    replacementText: string
  ): Promise<File> {
    if (!originalText.trim() || !replacementText.trim()) {
      throw new Error('Both text fields are required.');
    }

    if (originalText === replacementText) {
      throw new Error('The replacement text is identical.');
    }

    const bytes = await file.arrayBuffer();

    const doc = await engine.open({
      kind: 'bytes',
      bytes: bytes.slice(0),
    });

    try {
      // 1. Find the existing text.
      const result = await doc.search.query({
        text: originalText,
        matchCase: true,
        wholeWord: true,
      });

      if (!result.matches.length) {
        throw new Error('Text not found in the PDF.');
      }

      if (
        result.matches.length !== 1 ||
        result.nextCursor
      ) {
        throw new Error(
          'Please enter a unique phrase to replace.'
        );
      }

      const match = result.matches[0];

      // 2. Find the page and text coordinates.
      const { pages } = await doc.pages.list();

      const pageIndex = pages.findIndex(
        (page) =>
          page.ref.objectNumber === match.page.objectNumber
      );

      if (pageIndex === -1) {
        throw new Error('Could not locate the PDF page.');
      }

      if (match.segments.length !== 1) {
        throw new Error(
          'Only single-line text replacement is supported.'
        );
      }

      const { rect, quad } = match.segments[0];

      if (
        Math.abs(quad.upperLeft.y - quad.upperRight.y) > 0.1 ||
        quad.upperRight.x <= quad.upperLeft.x
      ) {
        throw new Error('Rotated text is not supported.');
      }

      const originalPdf = await PDFDocument.load(bytes);
      const originalPage = originalPdf.getPage(pageIndex);

      const crop = originalPage.getCropBox();
      const media = originalPage.getMediaBox();

      if (
        originalPage.getRotation().angle !== 0 ||
        crop.x !== 0 ||
        crop.y !== 0 ||
        media.x !== 0 ||
        media.y !== 0 ||
        crop.width !== media.width ||
        crop.height !== media.height
      ) {
        throw new Error(
          'Rotated or cropped pages are not yet supported.'
        );
      }

      // 3. Remove the original text through redaction.
      const { annotation } = await doc
        .page(match.page)
        .annotations.create({
          subtype: 'redact',
          quadPoints: [quad],
          interiorColor: '#ffffff',
        });

      await doc.redaction.apply({
        annotations: [annotation.ref],
      });

      // 4. Generate a rewritten PDF.
      const redactedBytes = await doc.download({
        mode: 'rewrite',
      });

      // 5. Open it using pdf-lib.
      const pdfDoc = await PDFDocument.load(redactedBytes);

      const page = pdfDoc.getPage(pageIndex);

      const font = await pdfDoc.embedFont(
        StandardFonts.Helvetica
      );

      const fontSize = Math.min(
        11,
        rect.height / font.heightAtSize(1),
        rect.width /
          font.widthOfTextAtSize(replacementText, 1)
      );

      if (!Number.isFinite(fontSize) || fontSize < 7) {
        throw new Error(
          'Replacement text is too long for the available space.'
        );
      }

      // 6. Draw the replacement as actual PDF text.
      page.drawText(replacementText, {
        x: rect.x,
        y:
          page.getHeight() -
          rect.y -
          font.heightAtSize(fontSize, {
            descender: false,
          }),
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
      });

      // 7. Export the updated document.
      const output = await pdfDoc.save();

      return new File(
        [new Uint8Array(output)],
        file.name.replace(/\.pdf$/i, '-edited.pdf'),
        { type: 'application/pdf' }
      );
    } finally {
      await doc.close();
    }
  }
}