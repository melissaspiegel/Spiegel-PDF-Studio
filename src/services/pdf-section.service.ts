import { normalizeColor, normalizeLineHeight } from '../utils/pdf-document/source-typography';
import type {
  PdfBlockFormatting, PdfBlockType, PdfEditableBlock,
  PdfEditableDocument, PdfSourceLine, PdfSourceStyle,
} from '../types/pdf-document.types';

const KNOWN_HEADINGS = /^(professional summary|summary|profile|technical skills|core skills|skills|core competencies|technical competencies|selected experience|professional development|professional experience|work experience|experience|education|certifications?|projects|publications|awards|volunteer experience|additional information|career highlights)\s*:?$/i;
const CONTACT = /@|https?:\/\/|\b(linkedin|github|medium|portfolio)\b|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/i;
const BULLET = /^\s*(?:[•●▪◦*]|[-–]\s)/;

/**
 * Infers resume blocks from extracted lines. Classification is a
 * heuristic and every block can be corrected in the editor.
 */
export class PdfSectionService {
  /** Creates a document using the extracted text as its content source. */
  static createDocument(fileName: string, source: PdfSourceLine[]): PdfEditableDocument {
    const blocks: PdfEditableBlock[] = [];
    let inHeader = true;
    let previous: PdfSourceLine | undefined;

    source.forEach((line, index) => {
      const type = this.classify(line, index, inHeader);
      if (type === 'heading' || line.pageIndex > 0) inHeader = false;

      const content = type === 'contact'
        ? this.expandContact(line)
        : this.preserveLinks(line);
      const last = blocks.at(-1);
      const formatting = this.formattingFor(type, line.fontSizePt, line.style);

      if (last && previous && last.pageIndex === line.pageIndex &&
          last.type === type && (
            type === 'contact' ||
            (type === 'paragraph' && previous.y - line.y <= Math.max(previous.fontSizePt, line.fontSizePt) * 1.8
              && last.formatting.bold === formatting.bold
              && last.formatting.italic === formatting.italic
              && Math.abs(last.formatting.fontSizePt - formatting.fontSizePt) < 1)
          )) {
        last.content += (type === 'contact' ? '\n' : ' ') + content;
        if (type === 'paragraph') {
          last.formatting.lineHeight = normalizeLineHeight(
            Math.round((previous.y - line.y) / last.formatting.fontSizePt * 100) / 100,
          );
        }
      } else {
        blocks.push({
          id: `block-${index}`,
          type,
          content,
          pageIndex: line.pageIndex,
          formatting,
        });
      }
      previous = line;
    });

    return { id: crypto.randomUUID(), fileName, blocks };
  }

  /** Clamps approximate source sizes to readable resume typography. */
  static formattingFor(type: PdfBlockType, sourceSize?: number, sourceStyle?: PdfSourceStyle): PdfBlockFormatting {
    const sizes: Record<PdfBlockType, [number, number, number]> = {
      title: [18, 26, 28],
      subtitle: [10, 12, 14],
      heading: [12, 13, 16],
      contact: [9, 10, 12],
      paragraph: [10, 11, 13],
      list: [10, 11, 13],
    };
    const [min, fallback, max] = sizes[type];
    const size = sourceSize !== undefined && Number.isFinite(sourceSize) ? sourceSize : fallback;
    return {
      fontSizePt: Math.round((sourceSize !== undefined && Number.isFinite(sourceSize)
        ? Math.max(8, Math.min(32, size)) : Math.max(min, Math.min(max, size))) * 2) / 2,
      bold: sourceStyle?.bold ?? ['title', 'subtitle', 'heading'].includes(type),
      italic: sourceStyle?.italic ?? false,
      color: normalizeColor(sourceStyle?.color, type === 'heading' || type === 'subtitle' ? '#254b64' : '#172334'),
      lineHeight: type === 'paragraph' || type === 'list' ? 1.3 : 1.25,
    };
  }

  private static classify(line: PdfSourceLine, index: number, inHeader: boolean): PdfBlockType {
    if (index === 0) return 'title';
    if (KNOWN_HEADINGS.test(line.text)) return 'heading';
    if (inHeader && (CONTACT.test(line.text) || line.urls.length)) return 'contact';
    if (inHeader && index === 1) return 'subtitle';
    if (BULLET.test(line.text)) return 'list';
    if (line.text.length <= 48 && /^[A-Z][A-Z &/,-]+$/.test(line.text) &&
        line.text.split(/\s+/).length <= 6 && line.fontSizePt >= 11) return 'heading';
    return 'paragraph';
  }

  /**
   * Expands recognized profile labels when a matching URI was extracted.
   * Unrecognized links are retained as additional visible lines.
   */
  private static expandContact(line: PdfSourceLine): string {
    const urls = line.urls.map((url) => url.replace(/^mailto:/i, ''));
    const remaining = [...urls];
    const ordinary: string[] = [];
    const expanded: string[] = [];

    for (const field of line.text.split(/\s*\|\s*/)) {
      const profile = /^(linkedin|github|medium)$/i.exec(field.trim());
      const matchingIndex = profile ? remaining.findIndex((url) => {
        try {
          const host = new URL(url).hostname.toLowerCase();
          const domain = profile[1].toLowerCase() + '.com';
          return host === domain || host.endsWith('.' + domain);
        } catch {
          return false;
        }
      }) : -1;

      if (matchingIndex >= 0) {
        expanded.push(remaining.splice(matchingIndex, 1)[0]);
      } else if (/^https?:\/\//i.test(field)) {
        expanded.push(field);
      } else if (field.trim()) {
        ordinary.push(field.trim());
      }
    }

    const base = ordinary.join(' | ');
    const additional = remaining.filter((url) => !line.text.includes(url));
    return [base, ...new Set([...expanded, ...additional])].filter(Boolean).join('\n');
  }

  /** Keeps external targets visible even when the original used a label. */
  private static preserveLinks(line: PdfSourceLine): string {
    const urls = line.urls.map((url) => url.replace(/^mailto:/i, ''))
      .filter((url) => !line.text.includes(url));
    return [line.text, ...urls].join('\n');
  }
}
