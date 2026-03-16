"use client";

import { useState } from "react";
import { useCanvasStore } from "@/store/canvas-store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Ruler, Check, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

export function CalibrationPanel() {
  const scaleX = useCanvasStore((s) => s.scaleX);
  const scaleY = useCanvasStore((s) => s.scaleY);
  const currentCalibrationLine = useCanvasStore((s) => s.currentCalibrationLine);
  const applyCalibrationSingleLine = useCanvasStore(
    (s) => s.applyCalibrationSingleLine
  );
  const applyCalibrationKnownRatio = useCanvasStore(
    (s) => s.applyCalibrationKnownRatio
  );
  const resetCalibration = useCanvasStore((s) => s.resetCalibration);
  const tool = useCanvasStore((s) => s.tool);
  const setTool = useCanvasStore((s) => s.setTool);

  const [realDistance, setRealDistance] = useState("");
  const [knownRatio, setKnownRatio] = useState("100");
  const [knownDPI, setKnownDPI] = useState("300");

  const hasCalibrationLine =
    currentCalibrationLine?.start && currentCalibrationLine?.end;

  const handleApplySingleLine = () => {
    const dist = parseFloat(realDistance);
    if (isNaN(dist) || dist <= 0) return;
    applyCalibrationSingleLine(dist);
  };

  const handleApplyKnownRatio = () => {
    const ratio = parseFloat(knownRatio);
    const dpi = parseFloat(knownDPI);
    if (isNaN(ratio) || isNaN(dpi) || ratio <= 0 || dpi <= 0) return;
    applyCalibrationKnownRatio(ratio, dpi);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Calibrazione
        </h3>
        {scaleX && (
          <Badge className="bg-emerald-500/10 text-emerald-500 text-[10px]">
            <Check className="mr-1 h-2.5 w-2.5" />
            Calibrata
          </Badge>
        )}
      </div>

      {scaleX ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-2"
        >
          <div className="rounded-lg bg-muted/30 p-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Scala X</span>
              <span className="font-mono tabular-nums">
                {(scaleX * 1000).toFixed(3)} mm/px
              </span>
            </div>
            {scaleY && scaleY !== scaleX && (
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Scala Y</span>
                <span className="font-mono tabular-nums">
                  {(scaleY * 1000).toFixed(3)} mm/px
                </span>
              </div>
            )}
            {scaleY && scaleX && Math.abs(1 - scaleX / scaleY) > 0.01 && (
              <div className="flex items-center gap-1 mt-1 text-amber-500">
                <AlertTriangle className="h-3 w-3" />
                <span className="text-[10px]">
                  Anisotropia: {((Math.abs(1 - scaleX / scaleY)) * 100).toFixed(1)}%
                </span>
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            onClick={resetCalibration}
          >
            Ricalibra
          </Button>
        </motion.div>
      ) : (
        <Tabs defaultValue="line" className="w-full">
          <TabsList className="w-full h-8">
            <TabsTrigger value="line" className="text-[11px] flex-1">
              Linea
            </TabsTrigger>
            <TabsTrigger value="ratio" className="text-[11px] flex-1">
              Scala Nota
            </TabsTrigger>
          </TabsList>

          <TabsContent value="line" className="space-y-3 mt-3">
            <p className="text-[11px] text-muted-foreground">
              1. Seleziona lo strumento Calibra (C)
              <br />
              2. Clicca due punti di distanza nota
              <br />
              3. Inserisci la distanza reale in metri
            </p>

            {tool !== "CALIBRATE" && (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs gap-2"
                onClick={() => setTool("CALIBRATE")}
              >
                <Ruler className="h-3 w-3" />
                Attiva Calibrazione
              </Button>
            )}

            {hasCalibrationLine && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2"
              >
                <div>
                  <Label className="text-[11px]">Distanza reale (metri)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="es. 3.50"
                    value={realDistance}
                    onChange={(e) => setRealDistance(e.target.value)}
                    className="h-8 text-xs font-mono mt-1"
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleApplySingleLine()
                    }
                  />
                </div>
                <Button
                  size="sm"
                  className="w-full text-xs bg-emerald-600 hover:bg-emerald-700"
                  onClick={handleApplySingleLine}
                  disabled={!realDistance || parseFloat(realDistance) <= 0}
                >
                  Applica Calibrazione
                </Button>
              </motion.div>
            )}
          </TabsContent>

          <TabsContent value="ratio" className="space-y-3 mt-3">
            <p className="text-[11px] text-muted-foreground">
              Inserisci il rapporto di scala e la risoluzione di scansione.
            </p>

            <div>
              <Label className="text-[11px]">Rapporto scala (1:N)</Label>
              <Select value={knownRatio} onValueChange={(v) => v && setKnownRatio(v)}>
                <SelectTrigger className="h-8 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="50">1:50</SelectItem>
                  <SelectItem value="100">1:100</SelectItem>
                  <SelectItem value="200">1:200</SelectItem>
                  <SelectItem value="500">1:500</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[11px]">DPI scansione</Label>
              <Select value={knownDPI} onValueChange={(v) => v && setKnownDPI(v)}>
                <SelectTrigger className="h-8 text-xs mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="150">150 DPI</SelectItem>
                  <SelectItem value="200">200 DPI</SelectItem>
                  <SelectItem value="300">300 DPI (consigliato)</SelectItem>
                  <SelectItem value="600">600 DPI (alta precisione)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              className="w-full text-xs bg-emerald-600 hover:bg-emerald-700"
              onClick={handleApplyKnownRatio}
            >
              Applica Scala
            </Button>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
