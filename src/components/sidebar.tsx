"use client";

import { useCanvasStore } from "@/store/canvas-store";
import { formatArea, formatPerimeter } from "@/lib/math";
import { CalibrationPanel } from "./calibration-panel";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Edit2, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

function PolygonItem({
  polygon,
  index,
}: {
  polygon: { id: string; label: string; color: string; areaM2: number; perimeterM: number; vertices: { x: number; y: number }[] };
  index: number;
}) {
  const deletePolygon = useCanvasStore((s) => s.deletePolygon);
  const updatePolygonLabel = useCanvasStore((s) => s.updatePolygonLabel);
  const scaleX = useCanvasStore((s) => s.scaleX);
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(polygon.label);

  const handleSave = () => {
    updatePolygonLabel(polygon.id, label);
    setEditing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ delay: index * 0.05 }}
      className="group rounded-lg border border-border/50 bg-card/50 p-3 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: polygon.color }}
          />
          {editing ? (
            <div className="flex items-center gap-1">
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="h-6 w-24 text-xs"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
              />
              <button
                onClick={handleSave}
                className="text-emerald-500 hover:text-emerald-400"
              >
                <Check className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <span className="text-xs font-medium">{polygon.label}</span>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => setEditing(true)}
            className="p-1 text-muted-foreground hover:text-foreground"
          >
            <Edit2 className="h-3 w-3" />
          </button>
          <button
            onClick={() => deletePolygon(polygon.id)}
            className="p-1 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
      {scaleX && (
        <div className="mt-2 flex gap-3">
          <div>
            <p className="text-[10px] text-muted-foreground">Area</p>
            <p className="font-mono text-xs tabular-nums text-emerald-500">
              {formatArea(polygon.areaM2)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Perimetro</p>
            <p className="font-mono text-xs tabular-nums">
              {formatPerimeter(polygon.perimeterM)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Vertici</p>
            <p className="font-mono text-xs tabular-nums">
              {polygon.vertices.length}
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export function Sidebar() {
  const completedPolygons = useCanvasStore((s) => s.completedPolygons);
  const scaleX = useCanvasStore((s) => s.scaleX);
  const totalArea = useCanvasStore((s) => s.getTotalAreaM2());

  return (
    <aside className="flex w-72 flex-col border-l border-border/50 bg-card/30 backdrop-blur-xl">
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Calibration */}
          <CalibrationPanel />

          <Separator />

          {/* Measurements */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Misurazioni
              </h3>
              {completedPolygons.length > 0 && (
                <Badge variant="secondary" className="text-[10px]">
                  {completedPolygons.length}
                </Badge>
              )}
            </div>

            <AnimatePresence mode="popLayout">
              {completedPolygons.length === 0 ? (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-muted-foreground text-center py-6"
                >
                  Nessuna area disegnata.
                  <br />
                  Usa lo strumento Disegna (D) per iniziare.
                </motion.p>
              ) : (
                <div className="space-y-2">
                  {completedPolygons.map((polygon, i) => (
                    <PolygonItem key={polygon.id} polygon={polygon} index={i} />
                  ))}
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Total */}
          {completedPolygons.length > 1 && scaleX && (
            <>
              <Separator />
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg bg-emerald-500/10 p-3 ring-1 ring-emerald-500/20"
              >
                <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-500/70">
                  Area Totale
                </p>
                <p className="mt-1 font-mono text-lg font-bold tabular-nums text-emerald-500">
                  {formatArea(totalArea)}
                </p>
              </motion.div>
            </>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
