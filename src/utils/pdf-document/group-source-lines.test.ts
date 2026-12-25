import { describe, expect, it } from 'vitest';
import { groupSourceLines } from './group-source-lines';

describe('groupSourceLines', () => {
  it('groups fragments and orders lines top-to-bottom', () => {
    const lines = groupSourceLines([
      { text: 'world', x: 35, y: 100, width: 25, fontSizePt: 10 },
      { text: 'Second', x: 0, y: 80, width: 30, fontSizePt: 10 },
      { text: 'Hello', x: 0, y: 100, width: 30, fontSizePt: 10 },
    ], [], 0);
    expect(lines.map((line) => line.text)).toEqual(['Hello world', 'Second']);
  });

  it('associates an external link with the intersecting line', () => {
    const lines = groupSourceLines([
      { text: 'LinkedIn', x: 10, y: 100, width: 40, fontSizePt: 10 },
      { text: 'Summary', x: 10, y: 70, width: 55, fontSizePt: 10 },
    ], [{ rect: [10, 98, 50, 110], url: 'https://www.linkedin.com/in/example/' }], 0);
    expect(lines[0].urls).toEqual(['https://www.linkedin.com/in/example/']);
    expect(lines[1].urls).toEqual([]);
  });
});
