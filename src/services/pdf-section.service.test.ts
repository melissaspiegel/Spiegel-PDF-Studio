import { describe, expect, it } from 'vitest';
import { PdfSectionService } from './pdf-section.service';
import type { PdfSourceLine } from '../types/pdf-document.types';

function line(text: string, y: number, urls: string[] = [], fontSizePt = 11): PdfSourceLine {
  return { text, y, urls, pageIndex: 0, fontSizePt };
}

describe('PdfSectionService', () => {
  it('reconstructs the header and expands profile links without dropping contact details', () => {
    const url = 'https://www.linkedin.com/in/example/';
    const document = PdfSectionService.createDocument('resume.pdf', [
      line('MELISSA SPIEGEL', 740, [], 24),
      line('FRONTEND ENGINEER', 710, [], 12),
      line('Jupiter | email@example.com | LinkedIn', 690, [url]),
      line('PROFESSIONAL SUMMARY', 660, [], 13),
      line('Builds accessible applications.', 640),
    ]);
    expect(document.blocks.map((block) => block.type)).toEqual([
      'title', 'subtitle', 'contact', 'heading', 'paragraph',
    ]);
    expect(document.blocks[2].content).toBe('Jupiter | email@example.com\n' + url);
  });

  it('retains a profile label if there is no known destination', () => {
    const document = PdfSectionService.createDocument('resume.pdf', [
      line('Name', 740), line('LinkedIn', 710),
    ]);
    expect(document.blocks[1].content).toBe('LinkedIn');
  });

  it('combines nearby paragraph lines without altering their order', () => {
    const document = PdfSectionService.createDocument('resume.pdf', [
      line('Name', 740),
      line('SUMMARY', 700),
      line('First fragment', 680),
      line('second fragment', 666),
    ]);
    expect(document.blocks.at(-1)?.content).toBe('First fragment second fragment');
  });
});

describe('source formatting retention', () => {
  it('recognizes CORE SKILLS even at 10 points', () => {
    const document = PdfSectionService.createDocument('resume.pdf', [
      line('Name', 740),
      line('CORE SKILLS', 700, [], 10),
      line('TypeScript', 682),
    ]);
    expect(document.blocks[1].type).toBe('heading');
    expect(document.blocks[1].formatting.fontSizePt).toBe(10);
    expect(document.blocks[1].formatting.bold).toBe(true);
  });

  it('prioritizes known original block typography over defaults', () => {
    const style = PdfSectionService.formattingFor('heading', 11, {
      color: '#345678', bold: false, italic: true,
    });
    expect(style).toMatchObject({ fontSizePt: 11, color: '#345678', bold: false, italic: true });
  });
});
