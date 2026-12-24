import type {
    PdfQuad,
    PdfRect,
} from './pdf-geometry.types';

/**
 * Converts a quadrilateral into its axis-aligned
 * bounding rectangle.
 *
 * @param quad - Four corner coordinates.
 * @returns The smallest bounding rectangle.
 *
 * @see {@link PdfQuad}
 * @see {@link PdfRect}
 */
export function quadToRect(
    quad: PdfQuad
): PdfRect {

    
    //returns an array containing an object's own enumerable property values
    const points = Object.values(quad);

    const xCoordinates = points.map(point => point.x);
    const yCoordinates = points.map(point => point.y);

    const minX = Math.min(...xCoordinates);
    const maxX = Math.max(...xCoordinates);
    const minY = Math.min(...yCoordinates);
    const maxY = Math.max(...yCoordinates);


    const width = maxX - minX;
    const height = maxY - minY;

    return {
    x: minX,
    y: minY,
    width: width,
    height: height,
    };

}