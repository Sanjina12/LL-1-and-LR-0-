import React, { useState, useRef, useEffect } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Maximize2, 
  Sparkles, 
  GitBranch, 
  ArrowDown, 
  ArrowUp 
} from 'lucide-react';
import type { ParseTreeGraphNode, ParseTreeGraphEdge } from '../engine/simulator';
import type { ParserMode } from '../types/parser';

interface ParseTreeCanvasProps {
  nodes: ParseTreeGraphNode[];
  edges: ParseTreeGraphEdge[];
  mode: ParserMode;
  status: 'running' | 'accepted' | 'error';
  stepNumber: number;
}

export const ParseTreeCanvas: React.FC<ParseTreeCanvasProps> = ({
  nodes,
  edges,
  mode,
  status,
  stepNumber,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Compute node map for quick lookup when rendering edges
  const nodeMap = new Map<string, ParseTreeGraphNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  // Auto-center view on initial load or step reset
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Center & Fit canvas to nodes
  const handleFitToScreen = () => {
    if (nodes.length === 0 || !containerRef.current) return;
    const container = containerRef.current.getBoundingClientRect();
    const minX = Math.min(...nodes.map((n) => n.x));
    const maxX = Math.max(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxY = Math.max(...nodes.map((n) => n.y));

    const contentWidth = Math.max(maxX - minX + 120, 200);
    const contentHeight = Math.max(maxY - minY + 120, 200);

    const scaleX = container.width / contentWidth;
    const scaleY = container.height / contentHeight;
    const newZoom = Math.min(Math.max(Math.min(scaleX, scaleY) * 0.9, 0.5), 1.4);

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setZoom(newZoom);
    setPan({
      x: container.width / 2 - centerX * newZoom,
      y: container.height / 2 - centerY * newZoom,
    });
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.min(Math.max(prev * zoomFactor, 0.4), 2.5));
  };

  // Mouse drag pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // only left click
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Reset pan on major grammar change
  useEffect(() => {
    if (stepNumber === 0) {
      setPan({ x: 0, y: 0 });
      setZoom(1);
    }
  }, [stepNumber]);

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`w-full h-full min-h-[280px] relative overflow-hidden bg-[#0B0F19] bg-grid-pattern select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Top Floating Toolbar */}
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 bg-[#111827]/90 backdrop-blur-md border border-[#1F2937] p-1 rounded-lg shadow-lg">
        <button
          onClick={() => setZoom((z) => Math.min(z + 0.15, 2.5))}
          title="Zoom In"
          className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1F2937] rounded transition-colors cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z - 0.15, 0.4))}
          title="Zoom Out"
          className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1F2937] rounded transition-colors cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleFitToScreen}
          title="Fit Tree to View"
          className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1F2937] rounded transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleResetView}
          title="Reset Zoom & Pan"
          className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1F2937] rounded transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Top Left Mode Badge */}
      <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#111827]/90 backdrop-blur-md border border-[#1F2937] text-[11px] font-mono text-slate-300 shadow-md">
          <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-semibold text-white">Live Parse Tree</span>
          <span className="text-slate-600">|</span>
          {mode === 'LL1' ? (
            <span className="flex items-center gap-1 text-cyan-400 text-[10px]">
              <ArrowDown className="w-3 h-3 text-cyan-400" /> Root-to-Leaf (Top-Down)
            </span>
          ) : (
            <span className="flex items-center gap-1 text-indigo-400 text-[10px]">
              <ArrowUp className="w-3 h-3 text-indigo-400" /> Leaf-to-Root (Bottom-Up)
            </span>
          )}
        </div>

        {status === 'accepted' && (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950/80 border border-emerald-500 text-emerald-300 shadow-xs shadow-emerald-500/30">
            TREE ACCEPTED
          </span>
        )}
        {status === 'error' && (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-950/80 border border-rose-500 text-rose-300 shadow-xs shadow-rose-500/30">
            SYNTAX ERROR
          </span>
        )}
      </div>

      {/* SVG Canvas Content with Transform Matrix */}
      <svg
        className="w-full h-full pointer-events-none"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          transition: isDragging ? 'none' : 'transform 0.08s ease-out',
        }}
      >
        <defs>
          <linearGradient id="edgeGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.8" />
          </linearGradient>
          <filter id="activeGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* 1. Render Edges (Smooth Cubic Bezier Curves) */}
        <g className="edges-group">
          {edges.map((edge) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;

            const startX = from.x;
            const startY = from.y + 14;
            const endX = to.x;
            const endY = to.y - 14;
            const midY = (startY + endY) / 2;

            const pathD = `M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`;

            return (
              <path
                key={edge.id}
                d={pathD}
                fill="none"
                stroke={to.isTerminal ? '#06B6D4' : '#6366F1'}
                strokeWidth={edge.status === 'pending' ? '1.5' : '2'}
                strokeDasharray={edge.status === 'pending' ? '4,4' : undefined}
                strokeOpacity={edge.status === 'pending' ? 0.5 : 0.85}
                className="transition-all duration-300"
              />
            );
          })}
        </g>

        {/* 2. Render Nodes */}
        <g className="nodes-group">
          {nodes.map((node) => {
            const isTerminal = node.isTerminal;
            const isEpsilon = node.label === 'ε';
            const isActive = node.status === 'active';
            const isCompleted = node.status === 'completed';

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="transition-all duration-300"
              >
                {/* Active node glow halo */}
                {isActive && (
                  <circle
                    cx="0"
                    cy="0"
                    r="20"
                    fill="#06B6D4"
                    opacity="0.25"
                    className="animate-ping"
                  />
                )}

                {/* Node Shape */}
                {isTerminal ? (
                  // Terminal: Rounded Rect Pill
                  <rect
                    x="-18"
                    y="-13"
                    width="36"
                    height="26"
                    rx="6"
                    className={`${
                      isEpsilon
                        ? 'fill-[#27170a] stroke-amber-500 stroke-1.5'
                        : isActive
                        ? 'fill-cyan-950 stroke-cyan-300 stroke-2 filter-[drop-shadow(0_0_8px_rgba(6,182,212,0.6))]'
                        : 'fill-[#0B0F19] stroke-cyan-500/80 stroke-1.5'
                    }`}
                  />
                ) : (
                  // Non-terminal: Circle / Oval
                  <circle
                    cx="0"
                    cy="0"
                    r="15"
                    className={`${
                      isActive
                        ? 'fill-indigo-950 stroke-cyan-400 stroke-2 filter-[drop-shadow(0_0_8px_rgba(99,102,241,0.6))]'
                        : isCompleted
                        ? 'fill-[#1E293B] stroke-indigo-500/90 stroke-1.5'
                        : 'fill-[#111827] stroke-indigo-500/50 stroke-1 stroke-dasharray-[3,3]'
                    }`}
                  />
                )}

                {/* Node Label */}
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  className={`font-mono text-xs font-bold select-none pointer-events-none ${
                    isEpsilon
                      ? 'fill-amber-300'
                      : isTerminal
                      ? 'fill-cyan-300'
                      : 'fill-slate-100'
                  }`}
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Empty State Overlay */}
      {nodes.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 text-xs">
          <Sparkles className="w-6 h-6 text-slate-600 mb-2 animate-pulse" />
          <span>Parse tree will construct progressively as simulation runs</span>
        </div>
      )}

      {/* Bottom Floating Legend */}
      <div className="absolute bottom-2.5 left-2.5 z-20 bg-[#111827]/90 backdrop-blur-md border border-[#1F2937] rounded-lg px-3 py-1.5 flex items-center gap-4 text-[10px] font-mono text-slate-400 shadow-md">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1E293B] border border-indigo-500" /> Non-Terminal
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#0B0F19] border border-cyan-400" /> Terminal
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-950 border border-amber-500" /> Epsilon (ε)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 ring-2 ring-cyan-500/40" /> Active
        </span>
      </div>
    </div>
  );
};

export default ParseTreeCanvas;
