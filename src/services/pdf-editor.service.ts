import { localEngine } from '@embedpdf/engine';

import {
  PDFDocument,
  StandardFonts,
  rgb,
} from 'pdf-lib';

import type { PDFFont, PDFPage } from 'pdf-lib';

import type {
  PdfFormatting,
} from '../types/pdf-formatting.types';

import {
  PdfFormattingService,
} from './pdf-formatting.service';

import {
  getAvailableWidth,
  quadToRect,
  rectanglesOverlap,
} from '../utils/pdf-geometry/pdf-geometry.types';

import type { PdfRect } from '../utils/pdf-geometry/pdf-geometry.types';

/**
 * Shared PDF engine instance.
*
 * @remarks
 * Exported so other PDF services, including hyperlink
 * analysis, can reuse the same engine.
 */
export const engine = localEngine();

type EngineDocument = Awaited<
  ReturnType<typeof engine.open>
>;

type SearchMatch = Awaited<
  ReturnType<EngineDocument['search']['query']>
>['matches'][number];

type SearchSegment = SearchMatch['segments'][number];

type AnnotationRef = Awaited<
  ReturnType<EngineDocument['annotations']['list']>
>['annotations'][number]['ref'];

/**
 * Provides client-side PDF text editing operations.
 *
 * @remarks
 * Responsibilities include text search, layout validation,
 * redaction, typography resolution, and PDF export.
 *
 * @see {@link PdfFormatting}
 * @see {@link PdfFormattingService}
 * @see {@link https://pdf-lib.js.org/ | pdf-lib}
 */
export class PdfEditorService {
  /**
   * Replaces existing PDF text using the supplied
   * typography configuration.
   *
   * @param file - Original PDF document.
   * @param originalText - Text to locate.
   * @param replacementText - New text to insert.
   * @param formatting - Replacement typography settings.
   * @returns A new PDF file containing the changes.
   *
   * @see {@link PdfFormatting}
   */
  static async replaceText(
    file: File,
    originalText: string,
    replacementText: string,
    formatting: PdfFormatting =
      PdfFormattingService.load()
  ): Promise<File> {
    this.validateInput(originalText, replacementText);

    const bytes = await file.arrayBuffer();

    const doc = await engine.open({
      kind: 'bytes',
      bytes: bytes.slice(0),
    });

    try {
      const match = await this.findUniqueMatch(
        doc,
        originalText
      );

      const pageIndex = await this.getPageIndex(
        doc,
        match
      );

      const segment = this.getValidSegment(match);

      const originalPdf = await PDFDocument.load(bytes);
      const originalPage = originalPdf.getPage(pageIndex);

      this.validatePage(originalPage);

      const { availableWidth, sourceLinkRef } =
        await this.getReplacementSpace(
          doc,
          match,
          segment.rect,
          originalPage.getWidth(),
          replacementText
        );

      const selectedFont = this.resolveFont(formatting);

      const measurementFont =
        await originalPdf.embedFont(selectedFont);

      const fontSize = this.calculateFontSize(
        measurementFont,
        replacementText,
        segment.rect,
        availableWidth,
        formatting
      );

      const replacementWidth =
        measurementFont.widthOfTextAtSize(
          replacementText,
          fontSize
        );

      // Validate the color before changing the document.
      this.resolveColor(formatting.color);

      await this.redactText(
        doc,
        match,
        segment,
        sourceLinkRef
      );

      if (sourceLinkRef) {
        await this.restoreHyperlink(
          doc,
          match,
          segment.rect,
          replacementWidth,
          replacementText
        );
      }

      const redactedBytes = await doc.download({
        mode: 'rewrite',
      });

      const pdfDoc = await PDFDocument.load(redactedBytes);

      await this.drawReplacement(
        pdfDoc,
        pageIndex,
        segment.rect,
        replacementText,
        selectedFont,
        fontSize,
        formatting
      );

      return await this.exportPdf(pdfDoc, file.name);
    } finally {
      await doc.close();
    }
  }

  /**
   * Validates the original and replacement text.
   *
   * @throws Error when either value is empty,
   * identical, or contains unsupported line breaks.
   */
  private static validateInput(
    original: string,
    replacement: string
  ): void {
    if (!original.trim() || !replacement.trim()) {
      throw new Error('Both text fields are required.');
    }

    if (original === replacement) {
      throw new Error('The replacement text is identical.');
    }

    if (/[\r\n]/.test(replacement)) {
      throw new Error(
        'Multiline replacement is not yet supported.'
      );
    }
  }

  /**
   * Finds a single unambiguous match in the PDF.
   *
   * @param doc - Active PDF engine document.
   * @param text - Case-sensitive search value.
   * @returns The unique search match.
   */
  private static async findUniqueMatch(
    doc: EngineDocument,
    text: string
  ): Promise<SearchMatch> {
    const result = await doc.search.query({
      text,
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

    return result.matches[0];
  }

  /**
   * Resolves a PDF page reference to its zero-based index.
   */
  private static async getPageIndex(
    doc: EngineDocument,
    match: SearchMatch
  ): Promise<number> {
    const { pages } = await doc.pages.list();

    const index = pages.findIndex(
      (page) =>
        page.ref.objectNumber === match.page.objectNumber
    );

    if (index === -1) {
      throw new Error('Could not locate the PDF page.');
    }

    return index;
  }

  /**
   * Validates that the matched text occupies a single,
   * horizontally oriented line.
   */
  private static getValidSegment(
    match: SearchMatch
  ): SearchSegment {
    if (match.segments.length !== 1) {
      throw new Error(
        'Only single-line text replacement is supported.'
      );
    }

    const segment = match.segments[0];
    const { quad } = segment;

    if (
      Math.abs(
        quad.upperLeft.y - quad.upperRight.y
      ) > 0.1 ||
      quad.upperRight.x <= quad.upperLeft.x
    ) {
      throw new Error('Rotated text is not supported.');
    }

    return segment;
  }

  /**
   * Rejects unsupported page coordinate systems.
   *
   * @remarks
   * Rotated or cropped pages require additional
   * coordinate transformations.
   */
  private static validatePage(page: PDFPage): void {
    const crop = page.getCropBox();
    const media = page.getMediaBox();

    if (
      page.getRotation().angle !== 0 ||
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
  }

  /**
   * Calculates the available horizontal replacement space.
   *
   * @remarks
   * Neighboring text and annotations are treated as
   * collision obstacles.
   *
   * @see {@link getAvailableWidth}
   * @see {@link quadToRect}
   */
  private static async getReplacementSpace(
    doc: EngineDocument,
    match: SearchMatch,
    rect: PdfRect,
    pageWidth: number,
    replacement: string
  ) {
    const page = doc.page(match.page);
    const layout = await page.text.layout();

    const obstacles: PdfRect[] = [];

    for (let i = 0; i < layout.charCount; i++) {
      if (
        i >= match.start &&
        i < match.start + match.count
      ) {
        continue;
      }

      const quad = layout.charQuad(i);

      if (quad) {
        obstacles.push(quadToRect(quad));
      }
    }

    const { annotations } =
      await page.annotations.list();

    const sourceLink = annotations.find(
      (annotation) =>
        annotation.subtype === 'link' &&
        annotation.target?.kind === 'uri' &&
        annotation.target.uri === replacement &&
        rectanglesOverlap(annotation.rect, rect)
    );

    for (const annotation of annotations) {
      if (annotation !== sourceLink) {
        obstacles.push(annotation.rect);
      }
    }

    return {
      availableWidth: getAvailableWidth(
        rect,
        obstacles,
        pageWidth
      ),
      sourceLinkRef: sourceLink?.ref,
    };
  }

  /**
   * Maps user typography preferences to a standard PDF font.
   *
   * @remarks
   * Unsupported font families fall back to Helvetica.
   *
   * @see {@link PdfFormatting}
   * @see {@link StandardFonts}
   */
  private static resolveFont(
    formatting: PdfFormatting
  ): StandardFonts {
    const family = formatting.fontFamily.toLowerCase();

    const bold = formatting.fontWeight >= 600;
    const italic = formatting.fontStyle === 'italic';

    if (family.includes('times')) {
      if (bold && italic) {
        return StandardFonts.TimesRomanBoldItalic;
      }

      if (bold) return StandardFonts.TimesRomanBold;
      if (italic) return StandardFonts.TimesRomanItalic;

      return StandardFonts.TimesRoman;
    }

    if (family.includes('courier')) {
      if (bold && italic) {
        return StandardFonts.CourierBoldOblique;
      }

      if (bold) return StandardFonts.CourierBold;
      if (italic) return StandardFonts.CourierOblique;

      return StandardFonts.Courier;
    }

    if (bold && italic) {
      return StandardFonts.HelveticaBoldOblique;
    }

    if (bold) return StandardFonts.HelveticaBold;
    if (italic) return StandardFonts.HelveticaOblique;

    return StandardFonts.Helvetica;
  }

  /**
   * Calculates a readable font size that fits the
   * available document space.
   */
  private static calculateFontSize(
    font: PDFFont,
    text: string,
    rect: PdfRect,
    availableWidth: number,
    formatting: PdfFormatting
  ): number {
    const fontSize = Math.min(
      formatting.fontSizePt,
      rect.height / font.heightAtSize(1),
      availableWidth / font.widthOfTextAtSize(text, 1)
    );

    if (!Number.isFinite(fontSize) || fontSize < 8) {
      throw new Error(
        'Replacement text is too long for the available space.'
      );
    }

    return fontSize;
  }

  /**
   * Removes the existing text through permanent redaction.
   *
   * @remarks
   * An associated hyperlink being restored is removed
   * before redaction to avoid duplicate link annotations.
   */
  private static async redactText(
    doc: EngineDocument,
    match: SearchMatch,
    segment: SearchSegment,
    sourceLinkRef?: AnnotationRef
  ): Promise<void> {
    const page = doc.page(match.page);

    if (sourceLinkRef) {
      await page.annotations.delete(sourceLinkRef);
    }

    const { annotation } = await page.annotations.create({
      subtype: 'redact',
      quadPoints: [segment.quad],
      interiorColor: '#ffffff',
    });

    await doc.redaction.apply({
      annotations: [annotation.ref],
    });
  }

  /**
   * Recreates a clickable hyperlink around expanded URL text.
   */
  private static async restoreHyperlink(
    doc: EngineDocument,
    match: SearchMatch,
    rect: PdfRect,
    width: number,
    url: string
  ): Promise<void> {
    await doc.page(match.page).annotations.create({
      subtype: 'link',
      rect: {
        ...rect,
        width,
      },
      target: {
        kind: 'uri',
        uri: url,
      },
    });
  }

  /**
   * Converts a hexadecimal color to PDF RGB values.
   */
  private static resolveColor(hex: string) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
      throw new Error(`Invalid hexadecimal color: ${hex}`);
    }

    return rgb(
      parseInt(hex.slice(1, 3), 16) / 255,
      parseInt(hex.slice(3, 5), 16) / 255,
      parseInt(hex.slice(5, 7), 16) / 255
    );
  }

  /**
   * Estimates the baseline using font ascent and descent.
   *
   * @remarks
   * The PDF engine measures from the top of the page,
   * while pdf-lib draws from the bottom.
   */
  private static calculateBaseline(
    page: PDFPage,
    rect: PdfRect,
    font: PDFFont,
    fontSize: number
  ): number {
    const fullHeight = font.heightAtSize(fontSize);

    const ascent = font.heightAtSize(fontSize, {
      descender: false,
    });

    const descent = fullHeight - ascent;

    return (
      page.getHeight() -
      rect.y -
      rect.height +
      descent
    );
  }

  /**
   * Draws replacement text using the resolved typography.
   *
   * @remarks
   * The font must be embedded in the destination
   * PDFDocument, not the original document.
   */
  private static async drawReplacement(
    pdfDoc: PDFDocument,
    pageIndex: number,
    rect: PdfRect,
    text: string,
    selectedFont: StandardFonts,
    fontSize: number,
    formatting: PdfFormatting
  ): Promise<void> {
    const page = pdfDoc.getPage(pageIndex);

    // IMPORTANT: Embed into the destination document.
    const font = await pdfDoc.embedFont(selectedFont);

    const baseline = this.calculateBaseline(
      page,
      rect,
      font,
      fontSize
    );

    const color = this.resolveColor(formatting.color);

    page.drawText(text, {
      x: rect.x,
      y: baseline,
      size: fontSize,
      lineHeight: fontSize * formatting.lineHeight,
      font,
      color,
    });

    if (formatting.underline) {
      const width = font.widthOfTextAtSize(
        text,
        fontSize
      );

      page.drawLine({
        start: {
          x: rect.x,
          y: baseline - 1,
        },
        end: {
          x: rect.x + width,
          y: baseline - 1,
        },
        thickness: 0.5,
        color,
      });
    }
  }

  /**
   * Serializes a modified PDF as a downloadable file.
   *
   * @param doc - Modified destination document.
   * @param originalName - Original PDF filename.
   * @returns A new PDF file.
   */
  private static async exportPdf(
    doc: PDFDocument,
    originalName: string
  ): Promise<File> {
    const output = await doc.save();

    return new File(
      [new Uint8Array(output)],
      originalName.replace(/\.pdf$/i, '-edited.pdf'),
      { type: 'application/pdf' }
    );
  }
}