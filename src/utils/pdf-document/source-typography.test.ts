import { describe, expect, it } from 'vitest';
import {
  dominantSourceStyle, normalizeColor, normalizeLineHeight,
  readFontStyle, sampleInkColor,
} from './source-typography';

describe('source typography', () => {
  it('recognizes embedded bold italic font names', () => {
    expect(readFontStyle({ name: 'ABCDEF+Arial-BoldItalicMT' }))
      .toEqual({ bold: true, italic: true });
  });
  it('keeps font metadata unknown when unavailable', () => {
    expect(readFontStyle(undefined)).toEqual({});
  });
  it('uses the predominant run style', () => {
    const style = dominantSourceStyle([
      { text: 'A long bold title', x: 0, y: 0, width: 50, fontSizePt: 12, style: { bold: true, color: '#254b64' } },
      { text: 'x', x: 50, y: 0, width: 5, fontSizePt: 12, style: { bold: false, color: '#000000' } },
    ]);
    expect(style?.bold).toBe(true);
    expect(style?.color).toBe('#254b64');
  });
  it('estimates a dark ink color and ignores the white background', () => {
    const pixels = new Uint8ClampedArray(8 * 4);
    for (let i = 0; i < 8; i++) {
      pixels.set(i < 4 ? [37, 75, 100, 255] : [255, 255, 255, 255], i * 4);
    }
    expect(sampleInkColor(pixels, 4, 2, [0, 0, 4, 2])).toBe('#254b64');
  });
  it('returns no color for a white region', () => {
    expect(sampleInkColor(new Uint8ClampedArray(16).fill(255), 2, 2, [0, 0, 2, 2]))
      .toBeUndefined();
  });
  it('normalizes unsafe or out-of-range formatting', () => {
    expect(normalizeColor('red')).toBe('#172334');
    expect(normalizeLineHeight(0)).toBe(1.1);
    expect(normalizeLineHeight(3)).toBe(2.5);
  });
});
