import { describe, expect, it } from 'vitest';
import { wrapDocumentText } from './wrap-document-text';

const measure = (text: string) => text.length;

describe('wrapDocumentText', () => {
  it('wraps at spaces', () => {
    expect(wrapDocumentText('Hello world', 5, measure).map((line) => line.text))
      .toEqual(['Hello', 'world']);
  });

  it('preserves explicit line breaks and blank lines', () => {
    expect(wrapDocumentText('One\n\nTwo', 20, measure).map((line) => line.text))
      .toEqual(['One', '', 'Two']);
  });

  it('preserves the original URI on every split URL fragment', () => {
    const uri = 'https://example.com/profile';
    const lines = wrapDocumentText(uri, 8, measure);
    expect(lines.map((line) => line.text).join('')).toBe(uri);
    expect(lines.every((line) => line.text.length <= 8)).toBe(true);
    expect(lines.every((line) => line.links[0]?.url === uri)).toBe(true);
  });

  it('rejects an impossible width', () => {
    expect(() => wrapDocumentText('Hello', 0, measure)).toThrow();
  });

  it('does not activate unsafe URI schemes', () => {
    expect(wrapDocumentText('javascript:alert(1)', 40, measure)[0].links).toEqual([]);
  });
});
