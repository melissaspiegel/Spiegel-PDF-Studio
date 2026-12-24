import type {
  PdfFormatting,
} from '../types/pdf-formatting.types';

export const DEFAULT_FORMATTING: PdfFormatting = {
  fontFamily: 'Helvetica',
  fontSizePt: 11,
  fontWeight: 400,
  fontStyle: 'normal',
  color: '#000000',
  lineHeight: 1.3,
  letterSpacing: 0,
  underline: false,
};

export class PdfFormattingService {
  private static readonly STORAGE_KEY =
    'spiegel-pdf-formatting-v1';

  static load(): PdfFormatting {
    try {
      const raw = localStorage.getItem(
        this.STORAGE_KEY
      );

      return {
        ...DEFAULT_FORMATTING,
        ...(raw ? JSON.parse(raw) : {}),
      };
    } catch {
      return { ...DEFAULT_FORMATTING };
    }
  }

  static save(
    formatting: Partial<PdfFormatting>
  ): PdfFormatting {
    const settings = {
      ...this.load(),
      ...formatting,
    };

    localStorage.setItem(
      this.STORAGE_KEY,
      JSON.stringify(settings)
    );

    return settings;
  }

/**
 * Resolves the effective formatting for a selected
 * PDF text element.
 *
 * @remarks
 * Formatting is applied in the following order:
 *
 * 1. Application defaults and saved preferences
 * 2. Formatting detected from the original PDF
 * 3. Explicit user overrides
 *
 * Later values take precedence over earlier values.
 *
 * @param detected - Formatting extracted from the PDF.
 * @param overrides - Formatting explicitly selected
 * by the user.
 *
 * @returns A complete typography configuration.
 *
 * @see {@link PdfFormatting}
 * @see {@link https://www.typescriptlang.org/docs/handbook/utility-types.html#partialtype | Partial utility type}
 *
 * @example
 * ```typescript
 * const formatting = PdfFormattingService.resolve(
 *   { fontSizePt: 10 },
 *   { fontWeight: 700 }
 * );
 * ```
 */
static resolve(
  detected: Partial<PdfFormatting>,
  overrides: Partial<PdfFormatting> = {}
): PdfFormatting {
  return {
    ...this.load(),
    ...detected,
    ...overrides,
  };
}

  static export(formatting: PdfFormatting): void {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      formatting,
    };

    const blob = new Blob(
      [JSON.stringify(payload, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = 'formatting.json';
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}