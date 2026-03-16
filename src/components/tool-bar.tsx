"use client";

import { useCanvasStore } from "@/store/canvas-store";
import { Tool } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import {
  Hand,
  PenTool,
  Ruler,
  Eraser,
  Undo2,
  ZoomIn,
  ZoomOut,
  Maximize,
} from "lucide-react";
import { motion } from "framer-motion";
import { useCallback, useEffect } from "react";

const tools: Array<{
  id: Tool;
  icon: React.ElementType;
  label: string;
  shortcut: string;
}> = [
  { id: "PAN", icon: Hand, label: "Sposta", shortcut: "V" },
  { id: "DRAW", icon: PenTool, label: "Disegna", shortcut: "D" },
  { id: "CALIBRATE", icon: Ruler, label: "Calibra", shortcut: "C" },
  { id: "ERASE", icon: Eraser, label: "Cancella", shortcut: "E" },
];

export function ToolBar() {
  const currentTool = useCanvasStore((s) => s.tool);
  const setTool = useCanvasStore((s) => s.setTool);
  const zoom = useCanvasStore((s) => s.zoom);
  const setZoom = useCanvasStore((s) => s.setZoom);
  const undoVertex = useCanvasStore((s) => s.undoVertex);
  const currentPolygon = useCanvasStore((s) => s.currentPolygon);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;

      switch (e.key.toLowerCase()) {
        case "v":
          setTool("PAN");
          break;
        case "d":
          setTool("DRAW");
          break;
        case "c":
          setTool("CALIBRATE");
          break;
        case "e":
          setTool("ERASE");
          break;
        case "z":
          if ((e.metaKey || e.ctrlKey) && !e.shiftKey) {
            e.preventDefault();
            undoVertex();
          }
          break;
        case "=":
        case "+":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            setZoom(zoom * 1.2);
          }
          break;
        case "-":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            setZoom(zoom / 1.2);
          }
          break;
        case "0":
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            setZoom(1);
          }
          break;
      }
    },
    [setTool, undoVertex, setZoom, zoom]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <aside className="flex w-12 flex-col items-center gap-1 border-r border-border/50 bg-card/30 py-3 backdrop-blur-xl">
      {tools.map((tool) => {
        const isActive = currentTool === tool.id;
        return (
          <Tooltip key={tool.id}>
            <TooltipTrigger
              onClick={() => setTool(tool.id)}
              className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-200 ${
                isActive
                  ? "text-emerald-500"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="tool-indicator"
                  className="absolute inset-0 rounded-lg bg-emerald-500/10 ring-1 ring-emerald-500/20"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <tool.icon className="relative h-4 w-4" />
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              <p>
                {tool.label}{" "}
                <kbd className="ml-1 rounded bg-muted px-1 py-0.5 text-[10px] font-mono">
                  {tool.shortcut}
                </kbd>
              </p>
            </TooltipContent>
          </Tooltip>
        );
      })}

      <Separator className="my-1 w-6" />

      <Tooltip>
        <TooltipTrigger
          onClick={() => undoVertex()}
          disabled={currentPolygon.length === 0}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/50 disabled:opacity-30 disabled:pointer-events-none"
        >
          <Undo2 className="h-4 w-4" />
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          <p>
            Annulla vertice{" "}
            <kbd className="ml-1 rounded bg-muted px-1 py-0.5 text-[10px] font-mono">
              Ctrl+Z
            </kbd>
          </p>
        </TooltipContent>
      </Tooltip>

      <Separator className="my-1 w-6" />

      <Tooltip>
        <TooltipTrigger
          onClick={() => setZoom(zoom * 1.3)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/50"
        >
          <ZoomIn className="h-4 w-4" />
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          Zoom in
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          onClick={() => setZoom(zoom / 1.3)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/50"
        >
          <ZoomOut className="h-4 w-4" />
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          Zoom out
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          onClick={() => setZoom(1)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/50"
        >
          <Maximize className="h-4 w-4" />
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          Reset zoom
        </TooltipContent>
      </Tooltip>
    </aside>
  );
}
