import { Point } from "./types";

/**
 * Euclidean distance between two points.
 */
export function distance(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Shoelace (Gauss) formula for polygon area in pixel².
 * Works correctly for simple (non-self-intersecting) polygons.
 */
export function polygonAreaPx(vertices: Point[]): number {
  const n = vertices.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    sum += vertices[i].x * vertices[j].y;
    sum -= vertices[j].x * vertices[i].y;
  }
  return Math.abs(sum) / 2;
}

/**
 * Convert pixel area to square meters using anisotropic scale.
 */
export function pixelAreaToM2(
  pixelArea: number,
  scaleX: number,
  scaleY: number
): number {
  return pixelArea * scaleX * scaleY;
}

/**
 * Polygon perimeter in meters with anisotropic scale.
 */
export function polygonPerimeterM(
  vertices: Point[],
  scaleX: number,
  scaleY: number
): number {
  const n = vertices.length;
  if (n < 2) return 0;
  let perimeter = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const dx = (vertices[j].x - vertices[i].x) * scaleX;
    const dy = (vertices[j].y - vertices[i].y) * scaleY;
    perimeter += Math.sqrt(dx * dx + dy * dy);
  }
  return perimeter;
}

/**
 * Cross product of vectors (b-a) and (c-a).
 */
function cross(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/**
 * Check if segments (p1,p2) and (p3,p4) intersect properly
 * (not counting shared endpoints).
 */
function segmentsIntersect(
  p1: Point,
  p2: Point,
  p3: Point,
  p4: Point
): boolean {
  const d1 = cross(p3, p4, p1);
  const d2 = cross(p3, p4, p2);
  const d3 = cross(p1, p2, p3);
  const d4 = cross(p1, p2, p4);

  if (
    ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
  ) {
    return true;
  }

  // Collinear cases — check if points lie on segments
  if (d1 === 0 && onSegment(p3, p4, p1)) return true;
  if (d2 === 0 && onSegment(p3, p4, p2)) return true;
  if (d3 === 0 && onSegment(p1, p2, p3)) return true;
  if (d4 === 0 && onSegment(p1, p2, p4)) return true;

  return false;
}

function onSegment(a: Point, b: Point, p: Point): boolean {
  return (
    Math.min(a.x, b.x) <= p.x &&
    p.x <= Math.max(a.x, b.x) &&
    Math.min(a.y, b.y) <= p.y &&
    p.y <= Math.max(a.y, b.y)
  );
}

/**
 * Detect self-intersection in a polygon (open or closed).
 * Returns indices of the first pair of intersecting edges, or null.
 */
export function detectSelfIntersection(
  vertices: Point[],
  closed: boolean = false
): [number, number] | null {
  const n = vertices.length;
  const edgeCount = closed ? n : n - 1;

  for (let i = 0; i < edgeCount; i++) {
    const a1 = vertices[i];
    const a2 = vertices[(i + 1) % n];

    // Check against non-adjacent edges
    for (let j = i + 2; j < edgeCount; j++) {
      // Skip if edges share a vertex (adjacent in closed polygon)
      if (closed && i === 0 && j === edgeCount - 1) continue;

      const b1 = vertices[j];
      const b2 = vertices[(j + 1) % n];

      if (segmentsIntersect(a1, a2, b1, b2)) {
        return [i, j];
      }
    }
  }
  return null;
}

/**
 * Calculate scale from calibration line.
 * Returns meters per pixel.
 */
export function calculateScale(
  start: Point,
  end: Point,
  realDistanceMeters: number
): number {
  const pixelDist = distance(start, end);
  if (pixelDist === 0) return 0;
  return realDistanceMeters / pixelDist;
}

/**
 * Calculate scale from known ratio and DPI.
 * E.g., 1:100 at 300 DPI → meters per pixel.
 */
export function scaleFromRatioAndDPI(ratio: number, dpi: number): number {
  // 1 inch = 0.0254 meters
  // At scale 1:ratio, 1 inch on paper = ratio * 0.0254 meters in reality
  // 1 pixel = 1/dpi inches on paper
  // So 1 pixel = ratio * 0.0254 / dpi meters in reality
  return (ratio * 0.0254) / dpi;
}

/**
 * Multi-point calibration: weighted average scale.
 * Longer lines have more weight (lower relative error).
 */
export function multiPointScale(
  lines: Array<{ start: Point; end: Point; realDistance: number }>
): { scale: number; stdDev: number } {
  if (lines.length === 0) return { scale: 0, stdDev: 0 };

  let totalPixelDist = 0;
  let totalRealDist = 0;
  const scales: number[] = [];

  for (const line of lines) {
    const pd = distance(line.start, line.end);
    totalPixelDist += pd;
    totalRealDist += line.realDistance;
    if (pd > 0) scales.push(line.realDistance / pd);
  }

  const scale = totalPixelDist > 0 ? totalRealDist / totalPixelDist : 0;

  // Standard deviation of individual scale estimates
  if (scales.length < 2) return { scale, stdDev: 0 };
  const mean = scales.reduce((a, b) => a + b, 0) / scales.length;
  const variance =
    scales.reduce((sum, s) => sum + (s - mean) ** 2, 0) / (scales.length - 1);
  const stdDev = Math.sqrt(variance);

  return { scale, stdDev };
}

/**
 * Format area for display.
 */
export function formatArea(m2: number): string {
  if (m2 < 0.01) return `${(m2 * 10000).toFixed(1)} cm²`;
  if (m2 >= 10000) return `${(m2 / 10000).toFixed(4)} ha`;
  return `${m2.toFixed(2)} m²`;
}

/**
 * Format perimeter for display.
 */
export function formatPerimeter(m: number): string {
  if (m < 1) return `${(m * 100).toFixed(1)} cm`;
  return `${m.toFixed(2)} m`;
}
