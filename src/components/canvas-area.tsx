"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCanvasStore } from "@/store/canvas-store";
import { Upload, Image as ImageIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";

const KonvaCanvas = dynamic(() => import("./konva-canvas"), { ssr: false });

export function CanvasArea() {
  const imageUrl = useCanvasStore((s) => s.imageUrl);
  const setImage = useCanvasStore((s) => s.setImage);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (!file) return;

      if (
        file.type.startsWith("image/") ||
        file.type === "application/pdf"
      ) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => setImage(url, img.naturalWidth, img.naturalHeight);
        img.src = url;
      }
    },
    [setImage]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative flex-1 overflow-hidden bg-zinc-950"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      {/* Subtle grid background */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
          `,
          backgroundSize: "40px 40px",
        }}
      />

      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-4 z-50 flex items-center justify-center rounded-2xl border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 backdrop-blur-sm"
          >
            <div className="flex flex-col items-center gap-3 text-emerald-500">
              <Upload className="h-10 w-10" />
              <p className="text-sm font-medium">Rilascia la planimetria</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!imageUrl ? (
        <div className="flex h-full items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-center gap-4 text-muted-foreground"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/30">
              <ImageIcon className="h-8 w-8" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-foreground/70">
                Carica una planimetria
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Trascina un file qui o usa il pulsante in alto
              </p>
              <p className="mt-1 text-xs text-muted-foreground/50">
                JPG, PNG, WebP, PDF
              </p>
            </div>
          </motion.div>
        </div>
      ) : (
        containerSize.width > 0 && (
          <KonvaCanvas
            width={containerSize.width}
            height={containerSize.height}
          />
        )
      )}
    </div>
  );
}
