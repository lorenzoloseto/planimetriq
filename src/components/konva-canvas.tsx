"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Stage, Layer, Image as KonvaImage, Line, Circle, Group, Text } from "react-konva";
import Konva from "konva";
import { useCanvasStore } from "@/store/canvas-store";
import { Point } from "@/lib/types";
import { formatArea } from "@/lib/math";

interface KonvaCanvasProps {
  width: number;
  height: number;
}

export default function KonvaCanvas({ width, height }: KonvaCanvasProps) {
  const stageRef = useRef<Konva.Stage>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  const {
    imageUrl,
    imageWidth,
    imageHeight,
    zoom,
    panX,
    panY,
    tool,
    currentPolygon,
    completedPolygons,
    currentCalibrationLine,
    scaleX,
    selfIntersection,
    setZoom,
    setPan,
    addVertex,
    addCalibrationPoint,
    resetAll,
    moveVertex,
    getCloseThreshold,
  } = useCanvasStore();

  // Load image
  useEffect(() => {
    if (!imageUrl) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setImage(img);
    img.src = imageUrl;
  }, [imageUrl]);

  // Mouse position in image space
  const getPointerPosition = useCallback((): Point | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const pos = stage.getRelativePointerPosition();
    if (!pos) return null;
    return { x: pos.x, y: pos.y };
  }, []);

  // Zoom with mouse wheel
  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;

      const oldScale = zoom;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const mousePointTo = {
        x: (pointer.x - panX) / oldScale,
        y: (pointer.y - panY) / oldScale,
      };

      const direction = e.evt.deltaY < 0 ? 1 : -1;
      const scaleBy = 1.12;
      const newScale =
        direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;
      const clampedScale = Math.max(0.1, Math.min(20, newScale));

      const newPos = {
        x: pointer.x - mousePointTo.x * clampedScale,
        y: pointer.y - mousePointTo.y * clampedScale,
      };

      setZoom(clampedScale);
      setPan(newPos.x, newPos.y);
    },
    [zoom, panX, panY, setZoom, setPan]
  );

  // Handle clicks based on active tool
  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      // Ignore clicks on draggable vertices
      if (e.target !== e.currentTarget && e.target.getClassName() === "Circle") {
        return;
      }

      const pos = getPointerPosition();
      if (!pos) return;

      switch (tool) {
        case "DRAW":
          addVertex(pos);
          break;
        case "CALIBRATE":
          addCalibrationPoint(pos);
          break;
        case "ERASE":
          resetAll();
          break;
      }
    },
    [tool, getPointerPosition, addVertex, addCalibrationPoint, resetAll]
  );

  // Pan handling
  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      if (tool !== "PAN") return;
      setPan(e.target.x(), e.target.y());
    },
    [tool, setPan]
  );

  // Cursor style
  const getCursor = () => {
    switch (tool) {
      case "PAN":
        return "grab";
      case "DRAW":
        return "crosshair";
      case "CALIBRATE":
        return "crosshair";
      case "ERASE":
        return "pointer";
      default:
        return "default";
    }
  };

  // Flatten polygon points for Konva Line
  const flattenPoints = (points: Point[]): number[] =>
    points.flatMap((p) => [p.x, p.y]);

  // Close threshold for visual feedback
  const closeThreshold = getCloseThreshold();

  // Check if current cursor is near first point
  const [nearFirst, setNearFirst] = useState(false);
  const [mousePos, setMousePos] = useState<Point | null>(null);

  const handleMouseMove = useCallback(() => {
    const pos = getPointerPosition();
    setMousePos(pos);

    if (pos && currentPolygon.length >= 3) {
      const first = currentPolygon[0];
      const dx = pos.x - first.x;
      const dy = pos.y - first.y;
      setNearFirst(Math.sqrt(dx * dx + dy * dy) < closeThreshold);
    } else {
      setNearFirst(false);
    }
  }, [getPointerPosition, currentPolygon, closeThreshold]);

  return (
    <Stage
      ref={stageRef}
      width={width}
      height={height}
      scaleX={zoom}
      scaleY={zoom}
      x={panX}
      y={panY}
      draggable={tool === "PAN"}
      onWheel={handleWheel}
      onClick={handleStageClick}
      onDragEnd={handleDragEnd}
      onMouseMove={handleMouseMove}
      style={{ cursor: getCursor() }}
    >
      {/* Image layer */}
      <Layer>
        {image && (
          <KonvaImage
            image={image}
            width={imageWidth}
            height={imageHeight}
          />
        )}
      </Layer>

      {/* Overlay layer */}
      <Layer>
        {/* Completed polygons */}
        {completedPolygons.map((polygon) => (
          <Group key={polygon.id}>
            <Line
              points={flattenPoints(polygon.vertices)}
              fill={polygon.color + "20"}
              stroke={polygon.color}
              strokeWidth={2 / zoom}
              closed
              lineJoin="round"
            />
            {/* Vertex handles */}
            {polygon.vertices.map((vertex, i) => (
              <Circle
                key={i}
                x={vertex.x}
                y={vertex.y}
                radius={4 / zoom}
                fill={polygon.color}
                stroke="#fff"
                strokeWidth={1.5 / zoom}
                draggable
                onDragMove={(e) => {
                  moveVertex(polygon.id, i, {
                    x: e.target.x(),
                    y: e.target.y(),
                  });
                }}
                hitStrokeWidth={10 / zoom}
              />
            ))}
            {/* Area label at centroid */}
            {scaleX && polygon.vertices.length >= 3 && (() => {
              const cx =
                polygon.vertices.reduce((s, v) => s + v.x, 0) /
                polygon.vertices.length;
              const cy =
                polygon.vertices.reduce((s, v) => s + v.y, 0) /
                polygon.vertices.length;
              return (
                <Group x={cx} y={cy}>
                  <Text
                    text={`${polygon.label}\n${formatArea(polygon.areaM2)}`}
                    fontSize={13 / zoom}
                    fontFamily="Inter, sans-serif"
                    fill="#fff"
                    align="center"
                    offsetX={40 / zoom}
                    offsetY={12 / zoom}
                    padding={4 / zoom}
                    listening={false}
                  />
                </Group>
              );
            })()}
          </Group>
        ))}

        {/* Current polygon being drawn */}
        {currentPolygon.length > 0 && (
          <Group>
            {/* Edges */}
            <Line
              points={flattenPoints(currentPolygon)}
              stroke={selfIntersection ? "#ef4444" : "#10b981"}
              strokeWidth={2 / zoom}
              lineJoin="round"
              dash={[8 / zoom, 4 / zoom]}
            />
            {/* Rubber band line to mouse */}
            {mousePos && currentPolygon.length > 0 && (
              <Line
                points={[
                  currentPolygon[currentPolygon.length - 1].x,
                  currentPolygon[currentPolygon.length - 1].y,
                  mousePos.x,
                  mousePos.y,
                ]}
                stroke={selfIntersection ? "#ef444480" : "#10b98180"}
                strokeWidth={1.5 / zoom}
                dash={[6 / zoom, 3 / zoom]}
                listening={false}
              />
            )}
            {/* Vertices */}
            {currentPolygon.map((vertex, i) => (
              <Circle
                key={i}
                x={vertex.x}
                y={vertex.y}
                radius={i === 0 ? (nearFirst ? 8 / zoom : 5 / zoom) : 4 / zoom}
                fill={
                  i === 0
                    ? nearFirst
                      ? "#10b981"
                      : "#10b98180"
                    : "#10b981"
                }
                stroke="#fff"
                strokeWidth={1.5 / zoom}
                listening={false}
              />
            ))}
            {/* Close indicator */}
            {nearFirst && currentPolygon.length >= 3 && (
              <Circle
                x={currentPolygon[0].x}
                y={currentPolygon[0].y}
                radius={closeThreshold}
                fill="transparent"
                stroke="#10b981"
                strokeWidth={1 / zoom}
                dash={[4 / zoom, 4 / zoom]}
                listening={false}
              />
            )}
          </Group>
        )}

        {/* Calibration line */}
        {currentCalibrationLine?.start && (
          <Group>
            <Circle
              x={currentCalibrationLine.start.x}
              y={currentCalibrationLine.start.y}
              radius={5 / zoom}
              fill="#f59e0b"
              stroke="#fff"
              strokeWidth={1.5 / zoom}
              listening={false}
            />
            {currentCalibrationLine.end ? (
              <>
                <Line
                  points={[
                    currentCalibrationLine.start.x,
                    currentCalibrationLine.start.y,
                    currentCalibrationLine.end.x,
                    currentCalibrationLine.end.y,
                  ]}
                  stroke="#f59e0b"
                  strokeWidth={2 / zoom}
                  listening={false}
                />
                <Circle
                  x={currentCalibrationLine.end.x}
                  y={currentCalibrationLine.end.y}
                  radius={5 / zoom}
                  fill="#f59e0b"
                  stroke="#fff"
                  strokeWidth={1.5 / zoom}
                  listening={false}
                />
              </>
            ) : (
              mousePos && (
                <Line
                  points={[
                    currentCalibrationLine.start.x,
                    currentCalibrationLine.start.y,
                    mousePos.x,
                    mousePos.y,
                  ]}
                  stroke="#f59e0b80"
                  strokeWidth={1.5 / zoom}
                  dash={[6 / zoom, 3 / zoom]}
                  listening={false}
                />
              )
            )}
          </Group>
        )}

        {/* Self-intersection warning */}
        {selfIntersection && (
          <Text
            text="Il poligono si interseca!"
            x={10 / zoom}
            y={10 / zoom}
            fontSize={14 / zoom}
            fontFamily="Inter, sans-serif"
            fill="#ef4444"
            padding={6 / zoom}
            listening={false}
          />
        )}
      </Layer>
    </Stage>
  );
}
