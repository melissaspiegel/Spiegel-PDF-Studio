import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import type { PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  PdfSourceLine, PdfSourceLink, PdfSourceRun,
} from '../types/pdf-document.types';
import { groupSourceLines } from '../utils/pdf-document/group-source-lines';
import { readFontStyle, sampleInkColor } from '../utils/pdf-document/source-typography';
import { safeLink } from '../utils/pdf-document/safe-link';

GlobalWorkerOptions.workerSrc = workerUrl;

/**
 * Extracts source text, approximate font sizes, line geometry
 * and safe external hyperlink destinations using PDF.js.
 *
 * @see https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html
 */
export class PdfExtractionService {
  static async extract(file: File): Promise<PdfSourceLine[]> {
    const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), fontExtraProperties: true });

    try {
      const document = await task.promise;
      const lines: PdfSourceLine[] = [];

      for (let index = 0; index < document.numPages; index++) {
        const page = await document.getPage(index + 1);

        if (page.rotate % 360 !== 0) {
          throw new Error('Rotated pages are not supported in document mode.');
        }

        const content = await page.getTextContent();
        const runs: PdfSourceRun[] = [];
        const raster = await this.renderForStyle(page);

        for (const item of content.items) {
          if (!('str' in item) || !item.str) continue;
          const [a, b, c, d, x, y] = item.transform;
          if (Math.abs(b) > 0.1 || Math.abs(c) > 0.1 || a <= 0 || d <= 0 ||
              item.dir !== 'ltr') {
            if (item.str.trim()) {
              throw new Error('Rotated, vertical or right-to-left text is not supported.');
            }
            continue;
          }

          const fontSizePt = Math.hypot(c, d);
          if (!Number.isFinite(fontSizePt) || fontSizePt <= 0) continue;

          const style = this.fontStyle(page, item.fontName);
          if (raster && item.str.trim()) {
           const box = this.transformRectangle(
              raster.viewport.transform,
              [
                x,
                y - fontSizePt * 0.22,
                x + item.width,
                y + fontSizePt * 0.85,
              ]
            );
            if (box.length === 4) {
              style.color = sampleInkColor(
                raster.data, raster.width, raster.height,
                [box[0], box[1], box[2], box[3]],
              );
            }
          }

          runs.push({ text: item.str, x, y, width: item.width, fontSizePt, style });
        }

        const annotations: unknown[] = await page.getAnnotations({ intent: 'display' });
        const links = annotations
          .map((annotation) => this.readLink(annotation))
          .filter((link): link is PdfSourceLink => link !== undefined);

        const pageLines = groupSourceLines(runs, links, index);

        if (!pageLines.length) {
          throw new Error(`Page ${index + 1} has no extractable text. OCR is not supported yet.`);
        }

        lines.push(...pageLines);
        page.cleanup();
      }

      return lines;
    } finally {
      await task.destroy();
    }
  }

  /**
   * Renders one page locally to estimate source ink color. No raster data
   * is included in the generated PDF. Failure falls back to role styling.
   */
  private static async renderForStyle(page: PDFPageProxy) {
    const viewport = page.getViewport({ scale: 2 });
    const canvas = window.document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    if (canvas.width * canvas.height > 12_000_000) return;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    try {
      await page.render({ canvas, viewport, background: '#ffffff' }).promise;
      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      return { viewport, data: image.data, width: image.width, height: image.height };
    } catch (error) {
      console.warn('Source typography rendering unavailable:', error);
      return;
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  /** Reads optional loaded font metadata with a safe fallback. */
  private static fontStyle(page: PDFPageProxy, name: string) {
    try {
      const objects = (page as unknown as { commonObjs?: { has(id: string): boolean; get(id: string): unknown } }).commonObjs;
      if (objects?.has(name)) return readFontStyle(objects.get(name));
    } catch {
      // Font metadata is not part of the stable text-content contract.
    }
    return readFontStyle(undefined);
  }

  /** Validates annotation shape and external URL before using it. */
  private static readLink(value: unknown): PdfSourceLink | undefined {
    if (typeof value !== 'object' || value === null) return;
    const annotation = value as Record<string, unknown>;
    if (annotation.subtype !== 'Link' || typeof annotation.url !== 'string') return;

    const url = safeLink(annotation.url);
    const rect = annotation.rect;
    if (!url || !Array.isArray(rect) || rect.length !== 4 ||
        !rect.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))) return;

    const [x1, y1, x2, y2] = rect as number[];
    return {
      url,
      rect: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
    };
  }

  /**
 * Transforms a PDF rectangle into canvas coordinates
 * using an affine transformation matrix.
 *
 * @param transform - PDF.js viewport transformation matrix.
 * @param rect - PDF rectangle coordinates.
 * @returns The transformed bounding rectangle.
 */
private static transformRectangle(
  transform: ArrayLike<number>,
  rect: [number, number, number, number]
): [number, number, number, number] {
  const [x1, y1, x2, y2] = rect;

  const a = transform[0];
  const b = transform[1];
  const c = transform[2];
  const d = transform[3];
  const e = transform[4];
  const f = transform[5];

  const points = [
    [x1, y1],
    [x1, y2],
    [x2, y1],
    [x2, y2],
  ].map(([x, y]) => ({
    x: a * x + c * y + e,
    y: b * x + d * y + f,
  }));

  return [
    Math.min(...points.map(point => point.x)),
    Math.min(...points.map(point => point.y)),
    Math.max(...points.map(point => point.x)),
    Math.max(...points.map(point => point.y)),
  ];
}
}
