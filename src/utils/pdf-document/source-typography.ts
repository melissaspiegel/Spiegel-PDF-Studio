import type { PdfSourceRun, PdfSourceStyle } from '../../types/pdf-document.types';

/**
 * Returns the predominant run style on a line, weighted by text length.
 * Mixed styles are collapsed to one block style in this version.
 */
export function dominantSourceStyle(runs: PdfSourceRun[]): PdfSourceStyle | undefined {
  const candidates = runs.filter((run) => run.text.trim().length && run.style);
  if (!candidates.length) return;
  let boldWeight = 0, boldKnown = 0, italicWeight = 0, italicKnown = 0;
  const colors = new Map<string, number>();
  for (const run of candidates) {
    const weight = run.text.trim().length;
    const style = run.style!;
    if (style.bold !== undefined) {
      boldKnown += weight;
      if (style.bold) boldWeight += weight;
    }
    if (style.italic !== undefined) {
      italicKnown += weight;
      if (style.italic) italicWeight += weight;
    }
    if (style.color) colors.set(style.color, (colors.get(style.color) ?? 0) + weight);
  }
  const color = [...colors].sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    bold: boldKnown ? boldWeight * 2 >= boldKnown : undefined,
    italic: italicKnown ? italicWeight * 2 >= italicKnown : undefined,
    color,
  };
}

/**
 * Interprets PDF.js's optional loaded font metadata.
 * Returns undefined properties when they cannot be determined.
 *
 * @remarks This metadata is best-effort and version-dependent.
 */
export function readFontStyle(value: unknown): PdfSourceStyle {
  if (!value || typeof value !== 'object') return {};
  const font = value as Record<string, unknown>;
  const name = [font.name, font.postScriptName].filter((n) => typeof n === 'string').join(' ');
  const bold = /bold|black|heavy|demi|semibold/i.test(name) || font.bold === true || font.black === true
    ? true : typeof font.bold === 'boolean' ? font.bold : undefined;
  const italic = /italic|oblique/i.test(name) || font.italic === true
    ? true : typeof font.italic === 'boolean' ? font.italic : undefined;
  return { bold, italic };
}

/**
 * Estimates a dark text color from a rendered, white-background text region.
 * Quantized color buckets suppress antialiasing noise. Returns undefined
 * when no dark foreground is found; it is not an exact PDF color-space parser.
 */
export function sampleInkColor(
  pixels: Uint8ClampedArray,
  imageWidth: number,
  imageHeight: number,
  rect: [number, number, number, number],
): string | undefined {
  const [x1, y1, x2, y2] = rect;
  const left = Math.max(0, Math.floor(Math.min(x1, x2)));
  const right = Math.min(imageWidth, Math.ceil(Math.max(x1, x2)));
  const top = Math.max(0, Math.floor(Math.min(y1, y2)));
  const bottom = Math.min(imageHeight, Math.ceil(Math.max(y1, y2)));
  const buckets = new Map<string, { count: number; red: number; green: number; blue: number }>();
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = (y * imageWidth + x) * 4;
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      if (pixels[i + 3] < 220 || 0.2126 * r + 0.7152 * g + 0.0722 * b > 145) continue;
      const key = [r, g, b].map((v) => Math.floor(v / 16)).join('|');
      const bucket = buckets.get(key) ?? { count: 0, red: 0, green: 0, blue: 0 };
      bucket.count++;
      bucket.red += r; bucket.green += g; bucket.blue += b;
      buckets.set(key, bucket);
    }
  }
  const best = [...buckets.values()].sort((a, b) => b.count - a.count)[0];
  if (!best || best.count < 4) return;
  const hex = (value: number) => Math.round(value / best.count).toString(16).padStart(2, '0');
  return '#' + hex(best.red) + hex(best.green) + hex(best.blue);
}

/** Accepts only six-digit sRGB color strings. */
export function normalizeColor(color: string | undefined, fallback = '#172334'): string {
  return color && /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : fallback;
}

/** Keeps line spacing readable and bounded in the editor and export. */
export function normalizeLineHeight(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value)
    ? Math.max(1.1, Math.min(2.5, value))
    : 1.35;
}
