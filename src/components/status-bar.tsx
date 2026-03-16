"use client";

import { useCanvasStore } from "@/store/canvas-store";
import { useState, useEffect, useCallback } from "react";

export function StatusBar() {
  const zoom = useCanvasStore((s) => s.zoom);
  const scaleX = useCanvasStore((s) => s.scaleX);
  const scaleY = useCanvasStore((s) => s.scaleY);
  const tool = useCanvasStore((s) => s.tool);
  const currentPolygon = useCanvasStore((s) => s.currentPolygon);
  const imageUrl = useCanvasStore((s) => s.imageUrl);

  const toolLabels: Record<string, string> = {
    PAN: "Sposta",
    DRAW: "Disegna",
    CALIBRATE: "Calibra",
    ERASE: "Cancella",
  };

  return (
    <footer className="flex h-7 items-center justify-between border-t border-border/50 bg-card/30 px-4 text-[11px] text-muted-foreground backdrop-blur-xl">
      <div className="flex items-center gap-4">
        <span>
          Strumento:{" "}
          <span className="text-foreground font-medium">
            {toolLabels[tool]}
          </span>
        </span>
        {currentPolygon.length > 0 && (
          <span>
            Vertici:{" "}
            <span className="font-mono tabular-nums text-foreground">
              {currentPolygon.length}
            </span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <span>
          Zoom:{" "}
          <span className="font-mono tabular-nums text-foreground">
            {(zoom * 100).toFixed(0)}%
          </span>
        </span>
        {scaleX && (
          <span>
            Scala:{" "}
            <span className="font-mono tabular-nums text-foreground">
              {(scaleX * 1000).toFixed(2)} mm/px
              {scaleY && scaleY !== scaleX && ` x ${(scaleY * 1000).toFixed(2)}`}
            </span>
          </span>
        )}
        {!imageUrl && (
          <span className="text-muted-foreground/50">
            Carica una planimetria per iniziare
          </span>
        )}
      </div>
    </footer>
  );
}
