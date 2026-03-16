export interface Point {
  x: number;
  y: number;
}

export interface CalibrationLine {
  start: Point;
  end: Point;
  realDistance?: number; // meters
}

export type CalibrationMode =
  | "known_ratio"
  | "single_line"
  | "two_axis"
  | "multi_point";

export interface CalibrationData {
  mode: CalibrationMode;
  lines: CalibrationLine[];
  knownRatio?: number; // e.g., 100 for 1:100
  knownDPI?: number;
}

export interface Polygon {
  id: string;
  vertices: Point[];
  label: string;
  color: string;
  areaM2: number;
  perimeterM: number;
}

export type Tool = "PAN" | "DRAW" | "CALIBRATE" | "ERASE";

export interface CanvasState {
  zoom: number;
  panX: number;
  panY: number;
  tool: Tool;
  scaleX: number | null; // m/px
  scaleY: number | null; // m/px
  calibrationData: CalibrationData | null;
  currentCalibrationLine: Partial<CalibrationLine> | null;
  currentPolygon: Point[];
  completedPolygons: Polygon[];
  imageUrl: string | null;
  imageWidth: number;
  imageHeight: number;
  history: Point[][]; // undo stack for current polygon
}

export const POLYGON_COLORS = [
  "#10b981", // emerald
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#f97316", // orange
];
