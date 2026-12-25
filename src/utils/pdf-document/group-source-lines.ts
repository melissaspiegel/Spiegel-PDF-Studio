import { dominantSourceStyle } from './source-typography';
import type {
  PdfSourceLine, PdfSourceLink, PdfSourceRun,
} from '../../types/pdf-document.types';

/**
 * Groups source fragments into horizontal lines in reading order.
 *
 * @remarks Designed for upright, single-column PDFs. It is not
 * a general-purpose document layout or reading-order detector.
 */
export function groupSourceLines(
  runs: PdfSourceRun[],
  links: PdfSourceLink[],
  pageIndex: number,
): PdfSourceLine[] {
  const sorted = [...runs].sort((a, b) => b.y - a.y || a.x - b.x);
  const groups: PdfSourceRun[][] = [];

  for (const run of sorted) {
    const previous = groups.at(-1);
    if (previous && Math.abs(previous[0].y - run.y) <= 2) {
      previous.push(run);
    } else {
      groups.push([run]);
    }
  }

  return groups.map((group) => {
    group.sort((a, b) => a.x - b.x);
    const first = group[0];
    let text = '';
    let previousEnd = first.x;

    for (const run of group) {
      if (text && run.x - previousEnd > 1 && !/\s$/.test(text)) {
        text += ' ';
      }
      text += run.text;
      previousEnd = run.x + run.width;
    }

    const xMin = first.x;
    const xMax = Math.max(...group.map((run) => run.x + run.width));
    const fontSizePt = Math.max(...group.map((run) => run.fontSizePt));
    const yMin = first.y - fontSizePt * 0.3;
    const yMax = first.y + fontSizePt;

    const urls = links.filter(({ rect }) =>
      rect[0] < xMax && rect[2] > xMin &&
      rect[1] < yMax && rect[3] > yMin
    ).map(({ url }) => url);

    return {
      text: text.replace(/\s+/g, ' ').trim(),
      pageIndex,
      y: first.y,
      fontSizePt,
      urls: [...new Set(urls)],
      style: dominantSourceStyle(group),
    };
  }).filter((line) => line.text.length > 0);
}
