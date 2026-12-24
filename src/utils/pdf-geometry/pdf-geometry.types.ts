


// PdfRect
export interface PdfRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// PdfPoint
export interface PdfPoint {
  x: number;
  y: number;
}

// PdfQuad
export interface PdfQuad {
  upperLeft: PdfPoint;
  upperRight: PdfPoint;
  lowerLeft: PdfPoint;
  lowerRight: PdfPoint;
}

export function quadToRect(quad: PdfQuad): PdfRect {
  const points = [
    quad.upperLeft,
    quad.upperRight,
    quad.lowerLeft,
    quad.lowerRight,
  ];

  const x = Math.min(...points.map((p) => p.x));
  const y = Math.min(...points.map((p) => p.y));

  return {
    x,
    y,
    width: Math.max(...points.map((p) => p.x)) - x,
    height: Math.max(...points.map((p) => p.y)) - y,
  };
}

export function rectanglesOverlap(
  a: PdfRect,
  b: PdfRect
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function getAvailableWidth(
  original: PdfRect,
  obstacles: PdfRect[],
  pageWidth: number,
  margin = 48,
  gap = 2
): number {
  const originalRight = original.x + original.width;
  let rightEdge = pageWidth - margin;

  for (const obstacle of obstacles) {
    const sameLine =
      obstacle.y < original.y + original.height &&
      obstacle.y + obstacle.height > original.y;

    const extendsToRight =
      obstacle.x + obstacle.width > originalRight + 0.25;

    if (sameLine && extendsToRight) {
      rightEdge = Math.min(
        rightEdge,
        Math.max(originalRight, obstacle.x - gap)
      );
    }
  }

  return Math.max(
    original.width,
    rightEdge - original.x
  );
}