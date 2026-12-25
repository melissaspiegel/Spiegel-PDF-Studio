import { tokenLink } from './safe-link';

/** A clickable range in a rendered line, using UTF-16 string offsets. */
export interface LineLink {
  start: number;
  end: number;
  url: string;
}

export interface WrappedLine {
  text: string;
  links: LineLink[];
}

/**
 * Wraps text by measured width, preserving explicit line breaks.
 * Long tokens are split by Unicode code point; link fragments retain
 * the full original destination.
 *
 * @param text - Text to lay out.
 * @param maxWidth - Available width in PDF points.
 * @param measure - Measures text width in the selected font and size.
 */
export function wrapDocumentText(
  text: string,
  maxWidth: number,
  measure: (value: string) => number,
): WrappedLine[] {
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) {
    throw new Error('Available text width must be positive.');
  }

  const result: WrappedLine[] = [];

  for (const paragraph of text.split(/\r?\n/)) {
    let line: WrappedLine = { text: '', links: [] };

    const flush = () => {
      result.push(line);
      line = { text: '', links: [] };
    };

    const append = (part: string, url?: string) => {
      const start = line.text.length;
      line.text += part;
      if (url) line.links.push({ start, end: line.text.length, url });
    };

    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      const url = tokenLink(word);

      if (line.text && measure(line.text + ' ' + word) <= maxWidth) {
        append(' ');
        append(word, url);
        continue;
      }

      if (line.text) flush();

      if (measure(word) <= maxWidth) {
        append(word, url);
        continue;
      }

      let chunk = '';
      for (const character of word) {
        if (measure(character) > maxWidth) {
          throw new Error('A character is wider than the available page space.');
        }
        if (chunk && measure(chunk + character) > maxWidth) {
          append(chunk, url);
          flush();
          chunk = '';
        }
        chunk += character;
      }
      if (chunk) append(chunk, url);
    }

    flush();
  }

  return result;
}
