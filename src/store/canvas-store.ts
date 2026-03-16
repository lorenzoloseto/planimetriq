import { create } from "zustand";
import {
  CanvasState,
  Point,
  Polygon,
  Tool,
  CalibrationData,
  CalibrationLine,
  POLYGON_COLORS,
} from "@/lib/types";
import {
  polygonAreaPx,
  pixelAreaToM2,
  polygonPerimeterM,
  calculateScale,
  scaleFromRatioAndDPI,
  multiPointScale,
  detectSelfIntersection,
} from "@/lib/math";

interface CanvasStore extends CanvasState {
  // Tool
  setTool: (tool: Tool) => void;

  // Zoom/Pan
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;

  // Image
  setImage: (url: string, width: number, height: number) => void;

  // Calibration
  addCalibrationPoint: (point: Point) => void;
  applyCalibrationSingleLine: (realDistance: number) => void;
  applyCalibrationKnownRatio: (ratio: number, dpi: number) => void;
  applyCalibrationTwoAxis: (
    realDistanceX: number,
    realDistanceY: number
  ) => void;
  resetCalibration: () => void;

  // Polygon drawing
  addVertex: (point: Point) => boolean; // returns true if polygon was closed
  undoVertex: () => void;
  cancelCurrentPolygon: () => void;

  // Polygon management
  deletePolygon: (id: string) => void;
  updatePolygonLabel: (id: string, label: string) => void;
  moveVertex: (polygonId: string, vertexIndex: number, point: Point) => void;

  // Intersection state
  selfIntersection: [number, number] | null;

  // Reset
  resetAll: () => void;

  // Snap threshold
  getCloseThreshold: () => number;

  // Total area
  getTotalAreaM2: () => number;
}

const initialState: CanvasState = {
  zoom: 1,
  panX: 0,
  panY: 0,
  tool: "PAN",
  scaleX: null,
  scaleY: null,
  calibrationData: null,
  currentCalibrationLine: null,
  currentPolygon: [],
  completedPolygons: [],
  imageUrl: null,
  imageWidth: 0,
  imageHeight: 0,
  history: [],
};

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function getNextColor(polygons: Polygon[]): string {
  return POLYGON_COLORS[polygons.length % POLYGON_COLORS.length];
}

function recalcPolygon(
  polygon: Polygon,
  scaleX: number,
  scaleY: number
): Polygon {
  const pxArea = polygonAreaPx(polygon.vertices);
  return {
    ...polygon,
    areaM2: pixelAreaToM2(pxArea, scaleX, scaleY),
    perimeterM: polygonPerimeterM(polygon.vertices, scaleX, scaleY),
  };
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  ...initialState,
  selfIntersection: null,

  setTool: (tool) => set({ tool }),

  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(20, zoom)) }),

  setPan: (panX, panY) => set({ panX, panY }),

  setImage: (url, width, height) =>
    set({ imageUrl: url, imageWidth: width, imageHeight: height }),

  addCalibrationPoint: (point) => {
    const { currentCalibrationLine } = get();
    if (!currentCalibrationLine || !currentCalibrationLine.start) {
      set({ currentCalibrationLine: { start: point } });
    } else {
      set({
        currentCalibrationLine: {
          ...currentCalibrationLine,
          end: point,
        },
      });
    }
  },

  applyCalibrationSingleLine: (realDistance) => {
    const { currentCalibrationLine } = get();
    if (!currentCalibrationLine?.start || !currentCalibrationLine?.end) return;

    const scale = calculateScale(
      currentCalibrationLine.start,
      currentCalibrationLine.end,
      realDistance
    );

    const calibrationData: CalibrationData = {
      mode: "single_line",
      lines: [
        {
          start: currentCalibrationLine.start,
          end: currentCalibrationLine.end,
          realDistance,
        },
      ],
    };

    // Recalculate all completed polygons with new scale
    const { completedPolygons } = get();
    const updated = completedPolygons.map((p) => recalcPolygon(p, scale, scale));

    set({
      scaleX: scale,
      scaleY: scale,
      calibrationData,
      currentCalibrationLine: null,
      completedPolygons: updated,
      tool: "DRAW",
    });
  },

  applyCalibrationKnownRatio: (ratio, dpi) => {
    const scale = scaleFromRatioAndDPI(ratio, dpi);
    const calibrationData: CalibrationData = {
      mode: "known_ratio",
      lines: [],
      knownRatio: ratio,
      knownDPI: dpi,
    };

    const { completedPolygons } = get();
    const updated = completedPolygons.map((p) => recalcPolygon(p, scale, scale));

    set({
      scaleX: scale,
      scaleY: scale,
      calibrationData,
      currentCalibrationLine: null,
      completedPolygons: updated,
      tool: "DRAW",
    });
  },

  applyCalibrationTwoAxis: (realDistanceX, realDistanceY) => {
    const { calibrationData: existingData } = get();
    if (!existingData || existingData.lines.length < 2) return;

    const lineX = existingData.lines[0];
    const lineY = existingData.lines[1];

    const scaleX = calculateScale(lineX.start, lineX.end, realDistanceX);
    const scaleY = calculateScale(lineY.start, lineY.end, realDistanceY);

    const calibrationData: CalibrationData = {
      mode: "two_axis",
      lines: [
        { ...lineX, realDistance: realDistanceX },
        { ...lineY, realDistance: realDistanceY },
      ],
    };

    const { completedPolygons } = get();
    const updated = completedPolygons.map((p) =>
      recalcPolygon(p, scaleX, scaleY)
    );

    set({
      scaleX,
      scaleY,
      calibrationData,
      currentCalibrationLine: null,
      completedPolygons: updated,
      tool: "DRAW",
    });
  },

  resetCalibration: () =>
    set({
      scaleX: null,
      scaleY: null,
      calibrationData: null,
      currentCalibrationLine: null,
    }),

  addVertex: (point) => {
    const state = get();
    const { currentPolygon, zoom, completedPolygons, scaleX, scaleY } = state;
    const closeThreshold = get().getCloseThreshold();

    // Check if closing the polygon
    if (currentPolygon.length >= 3) {
      const first = currentPolygon[0];
      const dx = point.x - first.x;
      const dy = point.y - first.y;
      if (Math.sqrt(dx * dx + dy * dy) < closeThreshold) {
        // Close polygon
        const vertices = [...currentPolygon];
        const sx = scaleX ?? 1;
        const sy = scaleY ?? 1;
        const pxArea = polygonAreaPx(vertices);

        const newPolygon: Polygon = {
          id: generateId(),
          vertices,
          label: `Area ${completedPolygons.length + 1}`,
          color: getNextColor(completedPolygons),
          areaM2: pixelAreaToM2(pxArea, sx, sy),
          perimeterM: polygonPerimeterM(vertices, sx, sy),
        };

        set({
          completedPolygons: [...completedPolygons, newPolygon],
          currentPolygon: [],
          history: [],
          selfIntersection: null,
        });
        return true;
      }
    }

    // Add vertex, check intersection
    const newVertices = [...currentPolygon, point];
    const intersection = detectSelfIntersection(newVertices, false);

    set({
      currentPolygon: newVertices,
      history: [...state.history, currentPolygon],
      selfIntersection: intersection,
    });
    return false;
  },

  undoVertex: () => {
    const { history, currentPolygon } = get();
    if (history.length === 0) return;

    const previous = history[history.length - 1];
    const intersection = detectSelfIntersection(previous, false);

    set({
      currentPolygon: previous,
      history: history.slice(0, -1),
      selfIntersection: intersection,
    });
  },

  cancelCurrentPolygon: () =>
    set({
      currentPolygon: [],
      history: [],
      selfIntersection: null,
    }),

  deletePolygon: (id) =>
    set((state) => ({
      completedPolygons: state.completedPolygons.filter((p) => p.id !== id),
    })),

  updatePolygonLabel: (id, label) =>
    set((state) => ({
      completedPolygons: state.completedPolygons.map((p) =>
        p.id === id ? { ...p, label } : p
      ),
    })),

  moveVertex: (polygonId, vertexIndex, point) => {
    const { completedPolygons, scaleX, scaleY } = get();
    const sx = scaleX ?? 1;
    const sy = scaleY ?? 1;

    set({
      completedPolygons: completedPolygons.map((p) => {
        if (p.id !== polygonId) return p;
        const newVertices = [...p.vertices];
        newVertices[vertexIndex] = point;

        const pxArea = polygonAreaPx(newVertices);
        return {
          ...p,
          vertices: newVertices,
          areaM2: pixelAreaToM2(pxArea, sx, sy),
          perimeterM: polygonPerimeterM(newVertices, sx, sy),
        };
      }),
    });
  },

  getCloseThreshold: () => {
    const { zoom } = get();
    return 25 / zoom;
  },

  getTotalAreaM2: () => {
    const { completedPolygons } = get();
    return completedPolygons.reduce((sum, p) => sum + p.areaM2, 0);
  },

  resetAll: () => set({ ...initialState, selfIntersection: null }),
}));

// Expose store for dev testing
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__canvasStore = useCanvasStore;
}
