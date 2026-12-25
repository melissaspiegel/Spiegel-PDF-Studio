import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { PdfDocumentExportService } from './pdf-document-export.service';
import type { PdfEditableDocument } from '../types/pdf-document.types';

function makeDocument(content: string): PdfEditableDocument {
  return {
    id: 'test',
    fileName: 'resume.pdf',
    blocks: [{
      id: 'content', type: 'paragraph', content, pageIndex: 0,
      formatting: { fontSizePt: 11, bold: false },
    }],
  };
}

describe('PdfDocumentExportService', () => {
  it('creates a valid PDF with external link annotations', async () => {
    const file = await PdfDocumentExportService.export(
      makeDocument('https://example.com/profile'),
    );
    const pdf = await PDFDocument.load(await file.arrayBuffer());
    expect(file.name).toBe('resume-edited.pdf');
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).node.Annots()?.size()).toBe(1);
  });

  it('adds pages instead of drawing beyond the bottom margin', async () => {
    const file = await PdfDocumentExportService.export(
      makeDocument(Array.from({ length: 150 }, (_, index) => `Line ${index}`).join('\n')),
    );
    const pdf = await PDFDocument.load(await file.arrayBuffer());
    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });

  it('rejects unsupported Unicode instead of silently losing text', async () => {
    await expect(PdfDocumentExportService.export(makeDocument('Hello 🐴')))
      .rejects.toThrow(/Unable to render block/);
  });
});
