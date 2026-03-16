"use client";

import { useCanvasStore } from "@/store/canvas-store";
import { formatArea } from "@/lib/math";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Ruler, Save, FileDown, Upload } from "lucide-react";
import { useRef } from "react";
import { motion } from "framer-motion";

export function TopBar() {
  const totalArea = useCanvasStore((s) => s.getTotalAreaM2());
  const polygonCount = useCanvasStore((s) => s.completedPolygons.length);
  const scaleX = useCanvasStore((s) => s.scaleX);
  const setImage = useCanvasStore((s) => s.setImage);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage(url, img.naturalWidth, img.naturalHeight);
    };
    img.src = url;
  };

  return (
    <header className="flex h-14 items-center justify-between border-b border-border/50 bg-card/50 px-4 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
            <Ruler className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            PlanimetriQ
          </span>
        </div>

        {polygonCount > 0 && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2"
          >
            <Badge
              variant="secondary"
              className="font-mono text-xs tabular-nums"
            >
              {polygonCount} {polygonCount === 1 ? "area" : "aree"}
            </Badge>
            {scaleX && (
              <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 font-mono text-xs tabular-nums">
                Totale: {formatArea(totalArea)}
              </Badge>
            )}
          </motion.div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleFileUpload}
        />
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-3.5 w-3.5" />
          Carica Planimetria
        </Button>
        <Button variant="ghost" size="sm" className="gap-2">
          <Save className="h-3.5 w-3.5" />
          Salva
        </Button>
        <Button variant="ghost" size="sm" className="gap-2">
          <FileDown className="h-3.5 w-3.5" />
          Esporta
        </Button>
      </div>
    </header>
  );
}
