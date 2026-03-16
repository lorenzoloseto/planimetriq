"use client";

import { TopBar } from "@/components/top-bar";
import { ToolBar } from "@/components/tool-bar";
import { CanvasArea } from "@/components/canvas-area";
import { Sidebar } from "@/components/sidebar";
import { StatusBar } from "@/components/status-bar";

export default function Home() {
  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <ToolBar />
        <CanvasArea />
        <Sidebar />
      </div>
      <StatusBar />
    </div>
  );
}
