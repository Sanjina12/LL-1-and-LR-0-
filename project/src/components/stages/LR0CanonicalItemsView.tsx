import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  Boxes,
  ArrowRight,
  Search,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Network,
  LayoutGrid,
  AlertTriangle,
} from 'lucide-react';
import type { LR0State, LR0Item, LR0Conflict } from '../../engine/lr0';

interface LR0CanonicalItemsViewProps {
  states: LR0State[];
  augStartSymbol: string;
  conflicts?: LR0Conflict[];
  nonTerminals?: string[];
}

interface PositionedNode {
  state: LR0State;
  x: number;
  y: number;
  width: number;
  height: number;
  level: number;
  isStart: boolean;
  isAccept: boolean;
  hasReduce: boolean;
  hasConflict: boolean;
}

interface DiagramEdge {
  id: string;
  fromId: number;
  toId: number;
  symbols: string[];
  hasNonTerminal: boolean;
  path: string;
  labelX: number;
  labelY: number;
  isSelfLoop: boolean;
}

function cubicBezierPoint(
  t: number,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number }
) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function formatItemText(item: LR0Item): string {
  const head = item.production.head;
  if (item.production.isEpsilon) {
    return `${head} → • ε`;
  }
  const before = item.production.body.slice(0, item.dot).join(' ');
  const after = item.production.body.slice(item.dot).join(' ');
  return `${head} → ${before ? before + ' ' : ''}•${after ? ' ' + after : ''}`;
}

export const LR0CanonicalItemsView: React.FC<LR0CanonicalItemsViewProps> = ({
  states,
  augStartSymbol,
  conflicts = [],
  nonTerminals = [],
}) => {
  const [viewMode, setViewMode] = useState<'diagram' | 'cards'>('diagram');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
  const [hoveredStateId, setHoveredStateId] = useState<number | null>(null);

  // Pan & Zoom state for the Visual State Diagram
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 32, y: 32 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Non-terminal lookup set combining explicit prop + all LHS heads found in items
  const nonTerminalSet = useMemo(() => {
    const set = new Set<string>(nonTerminals);
    set.add(augStartSymbol);
    for (const st of states) {
      for (const it of st.items) {
        set.add(it.production.head);
      }
    }
    return set;
  }, [nonTerminals, augStartSymbol, states]);

  const conflictStateIds = useMemo(() => {
    const set = new Set<number>();
    for (const c of conflicts) {
      set.add(c.state);
    }
    return set;
  }, [conflicts]);

  // Clear selection/hover when states update
  useEffect(() => {
    setSelectedStateId(null);
    setHoveredStateId(null);
  }, [states]);

  // Active state prefers hover preview when hovering, otherwise pinned click selection
  const activeStateId = hoveredStateId ?? selectedStateId;

  // Compute hierarchical non-overlapping layout & cubic-bezier edges
  const diagramLayout = useMemo(() => {
    if (states.length === 0) {
      return { nodes: [] as PositionedNode[], edges: [] as DiagramEdge[], canvasWidth: 800, canvasHeight: 500 };
    }

    const stateById = new Map<number, LR0State>();
    for (const st of states) stateById.set(st.id, st);

    // 1. BFS shortest distance from state 0
    const levelMap = new Map<number, number>();
    const parentOrder = new Map<number, number>();
    const queue: number[] = [];

    if (stateById.has(0)) {
      levelMap.set(0, 0);
      parentOrder.set(0, 0);
      queue.push(0);
    }

    let qIdx = 0;
    while (qIdx < queue.length) {
      const currId = queue[qIdx++];
      const currSt = stateById.get(currId);
      if (!currSt) continue;
      const currLevel = levelMap.get(currId)!;

      for (const [, targetId] of currSt.transitions.entries()) {
        if (!levelMap.has(targetId)) {
          levelMap.set(targetId, currLevel + 1);
          parentOrder.set(targetId, currId);
          queue.push(targetId);
        }
      }
    }

    let maxLevel = 0;
    for (const lvl of levelMap.values()) maxLevel = Math.max(maxLevel, lvl);
    for (const st of states) {
      if (!levelMap.has(st.id)) {
        maxLevel += 1;
        levelMap.set(st.id, maxLevel);
      }
    }

    // Group states by level
    const columns = new Map<number, LR0State[]>();
    for (const st of states) {
      const lvl = levelMap.get(st.id) ?? 0;
      if (!columns.has(lvl)) columns.set(lvl, []);
      columns.get(lvl)!.push(st);
    }

    const sortedLevels = Array.from(columns.keys()).sort((a, b) => a - b);

    // Compute exact dimensions for each card
    const nodeDims = new Map<number, { width: number; height: number }>();
    for (const st of states) {
      const longestItemLen = st.items.reduce(
        (max, it) => Math.max(max, formatItemText(it).length),
        16
      );
      const width = Math.max(225, Math.min(350, Math.round(longestItemLen * 7.8 + 56)));
      const height = 42 + Math.max(1, st.items.length) * 32 + 16;
      nodeDims.set(st.id, { width, height });
    }

    // Minimize edge crossings via parent ordering
    const rowOrderMap = new Map<number, number>();
    for (const lvl of sortedLevels) {
      const colStates = columns.get(lvl)!;
      colStates.sort((a, b) => {
        const pa = parentOrder.get(a.id) ?? 0;
        const pb = parentOrder.get(b.id) ?? 0;
        const ra = rowOrderMap.get(pa) ?? pa;
        const rb = rowOrderMap.get(pb) ?? pb;
        if (ra !== rb) return ra - rb;
        return a.id - b.id;
      });
      colStates.forEach((st, idx) => rowOrderMap.set(st.id, idx));
    }

    const COL_GAP = 148;
    const ROW_GAP = 64;
    const START_X = 115;
    const TOP_MARGIN = 82;

    const colWidthMap = new Map<number, number>();
    const colTotalHeightMap = new Map<number, number>();
    let maxColHeight = 0;

    for (const lvl of sortedLevels) {
      const colStates = columns.get(lvl)!;
      let maxW = 225;
      let totalH = 0;
      colStates.forEach((st, idx) => {
        const dims = nodeDims.get(st.id)!;
        maxW = Math.max(maxW, dims.width);
        totalH += dims.height + (idx > 0 ? ROW_GAP : 0);
      });
      colWidthMap.set(lvl, maxW);
      colTotalHeightMap.set(lvl, totalH);
      maxColHeight = Math.max(maxColHeight, totalH);
    }

    // Position cards
    const nodeMap = new Map<number, PositionedNode>();
    let currentX = START_X;

    for (const lvl of sortedLevels) {
      const colStates = columns.get(lvl)!;
      const colW = colWidthMap.get(lvl)!;
      const colH = colTotalHeightMap.get(lvl)!;
      let currentY = TOP_MARGIN + Math.max(0, (maxColHeight - colH) / 2);

      for (const st of colStates) {
        const dims = nodeDims.get(st.id)!;
        const isAccept = st.items.some(
          (it) =>
            it.production.head === augStartSymbol &&
            (it.production.isEpsilon || it.dot === it.production.body.length)
        );
        const hasReduce = st.items.some(
          (it) =>
            it.production.head !== augStartSymbol &&
            (it.production.isEpsilon || it.dot === it.production.body.length)
        );

        nodeMap.set(st.id, {
          state: st,
          x: currentX + Math.round((colW - dims.width) / 2),
          y: Math.round(currentY),
          width: dims.width,
          height: dims.height,
          level: lvl,
          isStart: st.id === 0,
          isAccept,
          hasReduce,
          hasConflict: conflictStateIds.has(st.id),
        });

        currentY += dims.height + ROW_GAP;
      }

      currentX += colW + COL_GAP;
    }

    const nodes = Array.from(nodeMap.values());
    const maxNodeRight = Math.max(...nodes.map((n) => n.x + n.width));
    const maxNodeBottom = Math.max(...nodes.map((n) => n.y + n.height));

    // Group parallel edges (same source -> same target)
    const groupedEdges = new Map<string, { fromId: number; toId: number; symbols: string[] }>();
    for (const st of states) {
      for (const [sym, targetId] of st.transitions.entries()) {
        const key = `${st.id}->${targetId}`;
        if (!groupedEdges.has(key)) {
          groupedEdges.set(key, { fromId: st.id, toId: targetId, symbols: [] });
        }
        groupedEdges.get(key)!.symbols.push(sym);
      }
    }

    // Spread anchor points cleanly on adjacent forward edges
    const outgoingRightCount = new Map<number, number>();
    const incomingLeftCount = new Map<number, number>();
    const outgoingRightIdx = new Map<number, number>();
    const incomingLeftIdx = new Map<number, number>();

    for (const edge of groupedEdges.values()) {
      const src = nodeMap.get(edge.fromId);
      const dst = nodeMap.get(edge.toId);
      if (!src || !dst) continue;
      if (edge.fromId !== edge.toId && dst.level === src.level + 1) {
        outgoingRightCount.set(edge.fromId, (outgoingRightCount.get(edge.fromId) || 0) + 1);
        incomingLeftCount.set(edge.toId, (incomingLeftCount.get(edge.toId) || 0) + 1);
      }
    }

    const edges: DiagramEdge[] = [];
    let backEdgeIdx = 0;
    let skipEdgeIdx = 0;
    let sameColIdx = 0;

    for (const [key, gEdge] of groupedEdges.entries()) {
      const src = nodeMap.get(gEdge.fromId);
      const dst = nodeMap.get(gEdge.toId);
      if (!src || !dst) continue;

      const hasNonTerminal = gEdge.symbols.some((s) => nonTerminalSet.has(s));

      // Case 1: Self-loop above the state node
      if (gEdge.fromId === gEdge.toId) {
        const startX = src.x + src.width * 0.34;
        const startY = src.y;
        const endX = src.x + src.width * 0.66;
        const endY = src.y;
        const c1 = { x: src.x + src.width * 0.22, y: src.y - 56 };
        const c2 = { x: src.x + src.width * 0.78, y: src.y - 56 };
        const path = `M ${startX} ${startY} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${endX} ${endY}`;
        const mid = cubicBezierPoint(0.5, { x: startX, y: startY }, c1, c2, { x: endX, y: endY });

        edges.push({
          id: key,
          fromId: gEdge.fromId,
          toId: gEdge.toId,
          symbols: gEdge.symbols,
          hasNonTerminal,
          path,
          labelX: mid.x,
          labelY: mid.y - 2,
          isSelfLoop: true,
        });
        continue;
      }

      // Case 2: Adjacent forward edge
      if (dst.level === src.level + 1) {
        const outTotal = outgoingRightCount.get(src.state.id) || 1;
        const outIdx = outgoingRightIdx.get(src.state.id) || 0;
        outgoingRightIdx.set(src.state.id, outIdx + 1);

        const inTotal = incomingLeftCount.get(dst.state.id) || 1;
        const inIdx = incomingLeftIdx.get(dst.state.id) || 0;
        incomingLeftIdx.set(dst.state.id, inIdx + 1);

        const y1 = src.y + src.height * ((outIdx + 1) / (outTotal + 1));
        const y2 = dst.y + dst.height * ((inIdx + 1) / (inTotal + 1));
        const x1 = src.x + src.width;
        const x2 = dst.x;
        const dx = Math.max(44, (x2 - x1) * 0.48);

        const c1 = { x: x1 + dx, y: y1 };
        const c2 = { x: x2 - dx, y: y2 };
        const path = `M ${x1} ${y1} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${x2} ${y2}`;
        const mid = cubicBezierPoint(0.5, { x: x1, y: y1 }, c1, c2, { x: x2, y: y2 });

        edges.push({
          id: key,
          fromId: gEdge.fromId,
          toId: gEdge.toId,
          symbols: gEdge.symbols,
          hasNonTerminal,
          path,
          labelX: mid.x,
          labelY: mid.y,
          isSelfLoop: false,
        });
        continue;
      }

      // Case 3: Skip-level forward edge
      if (dst.level > src.level + 1) {
        const idx = skipEdgeIdx++;
        const goAbove = idx % 2 === 0;
        const x1 = src.x + src.width * 0.65;
        const x2 = dst.x + dst.width * 0.35;
        const laneOffset = 48 + Math.floor(idx / 2) * 28;

        const y1 = goAbove ? src.y : src.y + src.height;
        const y2 = goAbove ? dst.y : dst.y + dst.height;
        const arcY = goAbove
          ? Math.min(src.y, dst.y, TOP_MARGIN) - laneOffset
          : Math.max(src.y + src.height, dst.y + dst.height, maxNodeBottom) + laneOffset;

        const c1 = { x: x1 + 32, y: arcY };
        const c2 = { x: x2 - 32, y: arcY };
        const path = `M ${x1} ${y1} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${x2} ${y2}`;
        const mid = cubicBezierPoint(0.5, { x: x1, y: y1 }, c1, c2, { x: x2, y: y2 });

        edges.push({
          id: key,
          fromId: gEdge.fromId,
          toId: gEdge.toId,
          symbols: gEdge.symbols,
          hasNonTerminal,
          path,
          labelX: mid.x,
          labelY: mid.y,
          isSelfLoop: false,
        });
        continue;
      }

      // Case 4: Same-column vertical edge
      if (dst.level === src.level) {
        const idx = sameColIdx++;
        const curveOut = 62 + idx * 24;
        const x1 = src.x + src.width;
        const y1 = src.y + src.height * 0.62;
        const x2 = dst.x + dst.width;
        const y2 = dst.y + dst.height * 0.38;
        const c1 = { x: x1 + curveOut, y: y1 };
        const c2 = { x: x2 + curveOut, y: y2 };
        const path = `M ${x1} ${y1} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${x2} ${y2}`;
        const mid = cubicBezierPoint(0.5, { x: x1, y: y1 }, c1, c2, { x: x2, y: y2 });

        edges.push({
          id: key,
          fromId: gEdge.fromId,
          toId: gEdge.toId,
          symbols: gEdge.symbols,
          hasNonTerminal,
          path,
          labelX: mid.x,
          labelY: mid.y,
          isSelfLoop: false,
        });
        continue;
      }

      // Case 5: Backward return edge
      const bIdx = backEdgeIdx++;
      const laneY = maxNodeBottom + 52 + bIdx * 32;
      const x1 = src.x + src.width * 0.45;
      const y1 = src.y + src.height;
      const x2 = dst.x + dst.width * 0.55;
      const y2 = dst.y + dst.height;
      const c1 = { x: x1, y: laneY };
      const c2 = { x: x2, y: laneY };
      const path = `M ${x1} ${y1} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${x2} ${y2}`;
      const mid = cubicBezierPoint(0.5, { x: x1, y: y1 }, c1, c2, { x: x2, y: y2 });

      edges.push({
        id: key,
        fromId: gEdge.fromId,
        toId: gEdge.toId,
        symbols: gEdge.symbols,
        hasNonTerminal,
        path,
        labelX: mid.x,
        labelY: mid.y,
        isSelfLoop: false,
      });
    }

    const canvasWidth = maxNodeRight + 130;
    const canvasHeight = Math.max(maxNodeBottom + 105 + backEdgeIdx * 32 + skipEdgeIdx * 20, 500);

    return { nodes, edges, canvasWidth, canvasHeight };
  }, [states, augStartSymbol, conflictStateIds, nonTerminalSet]);

  // Fit diagram inside container viewport
  const handleFitToScreen = useCallback(() => {
    if (!canvasContainerRef.current || diagramLayout.nodes.length === 0) return;
    const rect = canvasContainerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const minX = Math.min(...diagramLayout.nodes.map((n) => n.x)) - 80;
    const maxX = Math.max(...diagramLayout.nodes.map((n) => n.x + n.width)) + 55;
    const minY = Math.min(...diagramLayout.nodes.map((n) => n.y)) - 65;
    const maxY =
      Math.max(
        ...diagramLayout.edges.map((e) => e.labelY),
        ...diagramLayout.nodes.map((n) => n.y + n.height)
      ) + 60;

    const contentW = Math.max(maxX - minX, 320);
    const contentH = Math.max(maxY - minY, 260);

    const nextZoom = Math.min(Math.max(Math.min(rect.width / contentW, rect.height / contentH) * 0.9, 0.35), 1.15);
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setZoom(nextZoom);
    setPan({
      x: rect.width / 2 - centerX * nextZoom,
      y: rect.height / 2 - centerY * nextZoom,
    });
  }, [diagramLayout]);

  useEffect(() => {
    if (viewMode === 'diagram') {
      const timer = setTimeout(handleFitToScreen, 40);
      return () => clearTimeout(timer);
    }
  }, [viewMode, handleFitToScreen]);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 32, y: 32 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom((prev) => Math.min(Math.max(prev * factor, 0.3), 2.2));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragOriginRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragOriginRef.current.x,
      y: e.clientY - dragOriginRef.current.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Filtered states for Item Cards List mode
  const filteredStates = states.filter((st) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = st.name.toLowerCase().includes(q);
      const matchItem = st.items.some(
        (it) =>
          it.production.head.toLowerCase().includes(q) ||
          it.production.body.some((b) => b.toLowerCase().includes(q))
      );
      if (!matchName && !matchItem) return false;
    }
    return true;
  });

  // Render colored item with cyan non-terminals, emerald terminals, glowing dot •
  const renderStyledItem = (item: LR0Item, compact = false) => {
    const head = item.production.head;
    const body = item.production.body;
    const isEps = item.production.isEpsilon;

    const renderSym = (sym: string, idx: number) => {
      if (sym === 'ε') {
        return (
          <span key={idx} className="text-amber-300 font-medium">
            ε
          </span>
        );
      }
      const isNT = nonTerminalSet.has(sym);
      return (
        <span key={idx} className={isNT ? 'text-cyan-300 font-semibold' : 'text-emerald-400 font-medium'}>
          {sym}
        </span>
      );
    };

    if (isEps) {
      return (
        <span className={`font-mono ${compact ? 'text-[11.5px]' : 'text-xs'} text-slate-300 whitespace-nowrap`}>
          <span className="text-cyan-300 font-bold">{head}</span>
          <span className="text-slate-500"> → </span>
          <span className="inline-flex items-center justify-center font-black text-cyan-200 bg-cyan-500/20 border border-cyan-400/60 px-1 py-0.5 rounded shadow-[0_0_8px_rgba(6,182,212,0.4)]">
            •
          </span>{' '}
          <span className="text-amber-300">ε</span>
        </span>
      );
    }

    const beforeDot = body.slice(0, item.dot);
    const afterDot = body.slice(item.dot);

    return (
      <span className={`font-mono ${compact ? 'text-[11.5px]' : 'text-xs'} text-slate-300 whitespace-nowrap`}>
        <span className="text-cyan-300 font-bold">{head}</span>
        <span className="text-slate-500"> → </span>
        {beforeDot.map((s, i) => (
          <React.Fragment key={`b-${i}`}>
            {renderSym(s, i)}{' '}
          </React.Fragment>
        ))}
        <span className="inline-flex items-center justify-center font-black text-cyan-200 bg-cyan-500/25 border border-cyan-400/70 px-1 rounded shadow-[0_0_8px_rgba(6,182,212,0.5)] leading-tight">
          •
        </span>
        {afterDot.map((s, i) => (
          <React.Fragment key={`a-${i}`}>
            {' '}
            {renderSym(s, i)}
          </React.Fragment>
        ))}
      </span>
    );
  };

  // Determine connected states & edges when a state is hovered or clicked
  const activeNode = diagramLayout.nodes.find((n) => n.state.id === activeStateId);
  const connectedStateIds = useMemo(() => {
    const set = new Set<number>();
    if (activeStateId === null) return set;
    set.add(activeStateId);
    for (const edge of diagramLayout.edges) {
      if (edge.fromId === activeStateId) set.add(edge.toId);
      if (edge.toId === activeStateId) set.add(edge.fromId);
    }
    return set;
  }, [activeStateId, diagramLayout.edges]);

  const startNode = diagramLayout.nodes.find((n) => n.isStart);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#0B0F19] overflow-hidden">
      {/* Top Header & View Switcher */}
      <div className="px-6 py-3.5 border-b border-[#1E293B] bg-[#0E1526] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Boxes className="w-4 h-4 text-indigo-400" />
            LR(0) Canonical Collection of Items (DFA States)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {states.length} DFA states generated via pure LR(0) closure() and goto() on{' '}
            <span className="font-mono text-cyan-300 font-bold">{augStartSymbol}</span> without lookaheads
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {viewMode === 'cards' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search states or items..."
                className="pl-8 pr-3 py-1.5 bg-[#0B0F19] border border-[#1E293B] rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 w-48"
              />
            </div>
          )}

          {/* View Mode Toggle Pill */}
          <div className="flex items-center bg-[#0B0F19] border border-[#1E293B] rounded-lg p-0.5 shadow-inner">
            <button
              type="button"
              onClick={() => setViewMode('diagram')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'diagram'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Visual State Diagram</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Item Cards List</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= MODE A: VISUAL STATE DIAGRAM (DARK SLATE ARCHITECTURAL SCHEMATIC) ================= */}
      {viewMode === 'diagram' ? (
        <div
          ref={canvasContainerRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={() => setSelectedStateId(null)}
          className={`flex-1 w-full h-full min-h-[340px] relative overflow-hidden bg-[#0B0F19] bg-grid-pattern select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Top-Right Interactive Canvas Controls */}
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-3.5 right-3.5 z-30 flex items-center gap-1 bg-[#111827]/90 backdrop-blur-md border border-[#1E293B] p-1 rounded-xl shadow-lg"
          >
            <span className="px-2 text-[11px] font-mono font-bold text-cyan-300 border-r border-[#1E293B]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(z + 0.15, 2.2))}
              title="Zoom In"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(z - 0.15, 0.3))}
              title="Zoom Out"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              title="Fit to Screen"
              className="px-2 py-1 text-[11px] font-mono font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3 text-cyan-400" />
              <span>Fit</span>
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Reset Pan & Zoom"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Bottom-Left Legend & Active Trace Bar */}
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3.5 left-3.5 right-3.5 sm:right-auto z-30 bg-[#111827]/90 backdrop-blur-md border border-[#1E293B] px-3.5 py-2 rounded-xl text-[11px] font-mono text-slate-300 shadow-lg flex flex-wrap items-center gap-2 sm:gap-3"
          >
            {activeNode ? (
              <>
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  Inspecting {activeNode.state.name}
                </span>
                <span className="text-slate-600">|</span>
                <span className="inline-flex items-center gap-1.5 text-cyan-300">
                  <span className="w-3 h-0.5 bg-cyan-400 inline-block" /> Outgoing
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Incoming
                </span>
                {selectedStateId !== null && (
                  <button
                    type="button"
                    onClick={() => setSelectedStateId(null)}
                    className="ml-1 text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    Clear lock
                  </button>
                )}
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" /> Terminal Shift
                </span>
                <span className="inline-flex items-center gap-1.5 text-indigo-300">
                  <span className="w-2 h-2 rounded-full bg-indigo-400" /> Non-Terminal GOTO
                </span>
                <span className="text-slate-500 hidden sm:inline">
                  • Hover or click any state <strong className="text-slate-300">Ii</strong> to trace paths
                </span>
              </>
            )}
          </div>

          {/* Transformed Diagram Plane */}
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
              width: diagramLayout.canvasWidth,
              height: diagramLayout.canvasHeight,
            }}
            className="relative"
          >
            {/* 1. SVG Directed Connectors Layer */}
            <svg
              width={diagramLayout.canvasWidth}
              height={diagramLayout.canvasHeight}
              className="absolute inset-0 overflow-visible pointer-events-none"
            >
              <defs>
                <marker
                  id="lr0-arrow-default"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#64748B" />
                </marker>
                <marker
                  id="lr0-arrow-outgoing"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7.5"
                  markerHeight="7.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#22D3EE" />
                </marker>
                <marker
                  id="lr0-arrow-incoming"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7.5"
                  markerHeight="7.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#FBBF24" />
                </marker>
                <marker
                  id="lr0-arrow-dim"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#334155" />
                </marker>
                <marker
                  id="lr0-arrow-start"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#06B6D4" />
                </marker>
              </defs>

              {/* Incoming Start Arrow into I0 */}
              {startNode && (
                <g opacity={activeStateId !== null && activeStateId !== 0 ? 0.3 : 1}>
                  <line
                    x1={startNode.x - 66}
                    y1={startNode.y + startNode.height / 2}
                    x2={startNode.x - 4}
                    y2={startNode.y + startNode.height / 2}
                    stroke="#06B6D4"
                    strokeWidth={2}
                    strokeDasharray={activeStateId === 0 ? '6 4' : undefined}
                    className={activeStateId === 0 ? 'animate-dash-flow' : undefined}
                    markerEnd="url(#lr0-arrow-start)"
                  />
                  <text
                    x={startNode.x - 68}
                    y={startNode.y + startNode.height / 2 - 8}
                    textAnchor="start"
                    className="font-mono text-[10px] font-bold fill-cyan-400"
                  >
                    start
                  </text>
                </g>
              )}

              {/* Transition Curves */}
              {diagramLayout.edges.map((edge) => {
                const hasActive = activeStateId !== null;
                const isOutgoing = hasActive && edge.fromId === activeStateId;
                const isIncoming = hasActive && edge.toId === activeStateId && !isOutgoing;
                const isDimmed = hasActive && !isOutgoing && !isIncoming;

                const strokeColor = isOutgoing
                  ? '#22D3EE'
                  : isIncoming
                  ? '#FBBF24'
                  : isDimmed
                  ? '#1E293B'
                  : '#475569';

                const markerUrl = isOutgoing
                  ? 'url(#lr0-arrow-outgoing)'
                  : isIncoming
                  ? 'url(#lr0-arrow-incoming)'
                  : isDimmed
                  ? 'url(#lr0-arrow-dim)'
                  : 'url(#lr0-arrow-default)';

                return (
                  <path
                    key={edge.id}
                    d={edge.path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isOutgoing || isIncoming ? 2.5 : 1.5}
                    strokeDasharray={isOutgoing || isIncoming ? '6 4' : undefined}
                    markerEnd={markerUrl}
                    className={`transition-colors duration-200 ${
                      isOutgoing || isIncoming ? 'animate-dash-flow' : ''
                    }`}
                  />
                );
              })}
            </svg>

            {/* 2. Floating Transition Symbol Pill Badges */}
            {diagramLayout.edges.map((edge) => {
              const hasActive = activeStateId !== null;
              const isOutgoing = hasActive && edge.fromId === activeStateId;
              const isIncoming = hasActive && edge.toId === activeStateId && !isOutgoing;
              const isDimmed = hasActive && !isOutgoing && !isIncoming;

              // Color-code differently for Non-Terminal GOTO (indigo/cyan) vs Terminal SHIFT (emerald)
              let pillClasses = edge.hasNonTerminal
                ? 'bg-[#0F172A] border-indigo-500/50 text-indigo-300'
                : 'bg-[#0F172A] border-emerald-500/50 text-emerald-300';

              if (isOutgoing) {
                pillClasses =
                  'bg-cyan-950/95 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.45)] scale-105';
              } else if (isIncoming) {
                pillClasses =
                  'bg-amber-950/95 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.4)] scale-105';
              } else if (isDimmed) {
                pillClasses = 'bg-[#0B0F19]/90 border-[#1E293B] text-slate-600 opacity-40';
              }

              return (
                <div
                  key={`label-${edge.id}`}
                  style={{
                    left: edge.labelX,
                    top: edge.labelY,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute z-20 pointer-events-none font-mono text-[11px] font-bold px-2 py-0.5 rounded-full border shadow-sm whitespace-nowrap transition-all duration-150 ${pillClasses}`}
                >
                  {edge.symbols.join(', ')}
                </div>
              );
            })}

            {/* 3. Semantic Color-Coded LR(0) State Cards */}
            {diagramLayout.nodes.map((node) => {
              const isSelected = selectedStateId === node.state.id;
              const isHovered = hoveredStateId === node.state.id;
              const isActive = isSelected || isHovered;
              const isConnected = connectedStateIds.has(node.state.id);
              const isDimmed = activeStateId !== null && !isConnected;

              // Card & header styling by semantic state category
              let cardBorderClass = 'border-indigo-500/40';
              let headerBgClass = 'bg-[#0E1526] border-indigo-500/30';
              let idBadgeClass = 'bg-indigo-950/80 text-indigo-300 border-indigo-500/40';

              if (node.hasConflict) {
                cardBorderClass = 'border-rose-500/70 animate-pulse-crimson';
                headerBgClass = 'bg-rose-950/35 border-rose-500/40';
                idBadgeClass = 'bg-rose-950 text-rose-300 border-rose-500/60';
              } else if (node.isAccept) {
                cardBorderClass = 'border-emerald-500/70';
                headerBgClass = 'bg-emerald-950/35 border-emerald-500/40';
                idBadgeClass = 'bg-emerald-950 text-emerald-300 border-emerald-500/60';
              } else if (node.isStart) {
                cardBorderClass = 'border-cyan-500/60';
                headerBgClass = 'bg-cyan-950/35 border-cyan-500/40';
                idBadgeClass = 'bg-cyan-950 text-cyan-300 border-cyan-500/60';
              } else if (node.hasReduce) {
                cardBorderClass = 'border-amber-500/50';
                headerBgClass = 'bg-amber-950/25 border-amber-500/35';
                idBadgeClass = 'bg-amber-950/80 text-amber-300 border-amber-500/50';
              }

              return (
                <div
                  key={node.state.id}
                  onMouseDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => setHoveredStateId(node.state.id)}
                  onMouseLeave={() => setHoveredStateId((prev) => (prev === node.state.id ? null : prev))}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedStateId((prev) => (prev === node.state.id ? null : node.state.id));
                  }}
                  style={{
                    left: node.x,
                    top: node.y,
                    width: node.width,
                  }}
                  className={`absolute z-10 rounded-xl bg-[#111827]/95 backdrop-blur-sm border ${cardBorderClass} shadow-lg shadow-black/40 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer select-none ${
                    isActive
                      ? 'ring-2 ring-cyan-400/80 shadow-[0_0_24px_rgba(6,182,212,0.3)] -translate-y-0.5 z-20'
                      : isDimmed
                      ? 'opacity-35'
                      : ''
                  }`}
                >
                  {/* Emerald double-border inner ring for Accept state [S' -> S •] */}
                  {node.isAccept && (
                    <div className="pointer-events-none absolute inset-[3px] z-20 rounded-[9px] border border-emerald-400/55" />
                  )}

                  {/* Color-Coded Header Bar */}
                  <div className={`px-3 py-2 border-b ${headerBgClass} flex items-center justify-between gap-2 rounded-t-[11px]`}>
                    <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md border ${idBadgeClass}`}>
                      {node.state.name}
                    </span>

                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      {node.isStart && (
                        <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-[0_0_8px_rgba(6,182,212,0.35)]">
                          START
                        </span>
                      )}
                      {node.isAccept && (
                        <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                          ACCEPT
                        </span>
                      )}
                      {node.hasReduce && !node.isAccept && (
                        <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/50">
                          REDUCE
                        </span>
                      )}
                      {node.hasConflict && (
                        <span
                          title="LR(0) Shift/Reduce or Reduce/Reduce conflict in this state"
                          className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-500/70 inline-flex items-center gap-0.5"
                        >
                          <AlertTriangle className="w-2.5 h-2.5" />
                          CONFLICT
                        </span>
                      )}
                    </div>
                  </div>

                  {/* LR(0) Items Body */}
                  <div className="p-2.5 space-y-1.5 rounded-b-[11px]">
                    {node.state.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="px-2 py-1 rounded-lg bg-[#0B0F19]/75 border border-[#1E293B]/70 leading-snug"
                      >
                        {renderStyledItem(item, true)}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ================= MODE B: ITEM CARDS LIST ================= */
        <div className="flex-1 overflow-y-auto p-6 bg-[#0B0F19]">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredStates.map((st) => {
              const transitions = Array.from(st.transitions.entries());
              const hasConflict = conflictStateIds.has(st.id);

              return (
                <div
                  key={st.id}
                  className="rounded-xl bg-[#111827] border border-[#1E293B] overflow-hidden shadow-sm hover:border-slate-700 hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  {/* State Header Card */}
                  <div className="p-3 bg-[#0E1526] border-b border-[#1E293B] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-300 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-700/60 shadow-xs">
                        State {st.name}
                      </span>
                      <span className="text-[11px] text-slate-400 font-sans">
                        {st.items.length} item{st.items.length > 1 ? 's' : ''}
                      </span>
                      {hasConflict && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-700/60 text-rose-300">
                          Conflict
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      {transitions.length} transition{transitions.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* State Items */}
                  <div className="p-3 flex-1 space-y-1.5 overflow-y-auto max-h-56 bg-[#0B0F19]/60">
                    {st.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="p-1.5 rounded-lg bg-[#0E1424] border border-[#1E293B]/60 hover:border-slate-700 transition-colors"
                      >
                        {renderStyledItem(it)}
                      </div>
                    ))}
                  </div>

                  {/* Transitions Footer */}
                  {transitions.length > 0 && (
                    <div className="p-2.5 bg-[#0A0E18] border-t border-[#1E293B] flex flex-wrap gap-1.5">
                      {transitions.map(([sym, targetId]) => {
                        const isNT = nonTerminalSet.has(sym);
                        return (
                          <span
                            key={sym}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#0F172A] border border-[#1E293B] text-slate-300"
                          >
                            <span className={isNT ? 'text-cyan-300 font-bold' : 'text-emerald-400 font-bold'}>
                              {sym}
                            </span>
                            <ArrowRight className="w-2.5 h-2.5 text-slate-500" />
                            <span className="text-indigo-400 font-bold">I{targetId}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
