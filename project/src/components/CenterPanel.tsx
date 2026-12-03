import React, { useRef, useEffect } from 'react';
import { Database, Layers, AlertTriangle, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import type { LL1Table, LR0Table, ParserMode } from '../types/parser';
import type { SimulationStep, SimulatorToken, LR0StackFrame } from '../engine/simulator';

interface CenterPanelProps {
  mode: ParserMode;
  currentStep: SimulationStep;
  inputTokens: SimulatorToken[];
  ll1Table: LL1Table;
  lr0Table: LR0Table;
  nonTerminals?: string[];
  terminals?: string[];
}

export const CenterPanel: React.FC<CenterPanelProps> = ({
  mode,
  currentStep,
  inputTokens,
  ll1Table,
  lr0Table,
  nonTerminals = [],
  terminals = [],
}) => {
  const activeCellRef = useRef<HTMLTableCellElement | null>(null);

  // Auto-scroll Parsing Table smoothly to the active (row, col) cell
  useEffect(() => {
    if (activeCellRef.current) {
      activeCellRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [currentStep.activeCell]);

  // Helper to check if a symbol is a terminal or non-terminal
  const isNonTerminal = (sym: string) => {
    return nonTerminals.includes(sym) || ll1Table.nonTerminals.includes(sym);
  };

  const isTerminal = (sym: string) => {
    return terminals.includes(sym) || ll1Table.terminals.includes(sym);
  };

  // Color-coded badge helper for stack symbols
  const renderStackSymbolBadge = (symbol: string) => {
    if (symbol === '$') {
      return (
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-500 bg-slate-900 border border-slate-800">
          $
        </span>
      );
    }
    if (isNonTerminal(symbol)) {
      // Cyan for non-terminals
      return (
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-700/60 shadow-xs shadow-cyan-500/20">
          {symbol}
        </span>
      );
    }
    if (isTerminal(symbol)) {
      // Emerald for terminals
      return (
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-700/60 shadow-xs shadow-emerald-500/20">
          {symbol}
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-indigo-300 bg-indigo-950/80 border border-indigo-700/60">
        {symbol}
      </span>
    );
  };

  // Format stack item for rendering with smooth keyframe animations
  const renderStackItem = (item: string | LR0StackFrame, index: number, isTop: boolean) => {
    if (typeof item === 'string') {
      // LL(1) string symbol
      return (
        <div
          key={`ll1-stack-${index}-${item}`}
          className={`px-2.5 py-1.5 rounded-lg font-mono text-xs flex items-center justify-between border transition-all duration-200 ${
            isTop
              ? 'animate-slide-in-top animate-pulse-glow bg-gradient-to-r from-indigo-950/90 to-cyan-950/90 border-cyan-400 text-cyan-100 font-bold shadow-md shadow-cyan-500/30'
              : item === '$'
              ? 'bg-slate-900/80 border-slate-800 text-slate-500'
              : 'bg-[#111827] border-[#1F2937] text-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {renderStackSymbolBadge(item)}
            <span className="text-[11px] text-slate-400">
              {isNonTerminal(item) ? 'Non-Terminal' : item === '$' ? 'EOF Marker' : 'Terminal'}
            </span>
          </div>
          {isTop ? (
            <span className="text-[9px] bg-cyan-400 text-slate-950 px-1.5 py-0.2 rounded font-sans font-extrabold tracking-wide shadow-xs shadow-cyan-400/50">
              TOP
            </span>
          ) : (
            <span className="text-[9px] text-slate-600 font-sans font-medium">#{index}</span>
          )}
        </div>
      );
    }

    // LR(0) interleaved { state, symbol } object
    const isBottom = item.symbol === '$' && item.state === 0;

    return (
      <div
        key={`lr0-stack-${index}-${item.state}-${item.symbol || ''}`}
        className={`px-2.5 py-1.5 rounded-lg font-mono text-xs flex items-center justify-between border transition-all duration-200 ${
          isTop
            ? 'animate-slide-in-top animate-pulse-glow bg-gradient-to-r from-indigo-950/90 to-cyan-950/90 border-cyan-400 text-cyan-100 font-bold shadow-md shadow-cyan-500/30'
            : isBottom
            ? 'bg-slate-900/80 border-slate-800 text-slate-500'
            : 'bg-[#111827] border-[#1F2937] text-slate-300'
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          {item.symbol && renderStackSymbolBadge(item.symbol)}
          {/* Amber badge for LR state numbers */}
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold text-amber-300 bg-amber-950/80 border border-amber-700/60 shadow-xs shadow-amber-500/20">
            State {item.state}
          </span>
        </div>
        {isTop ? (
          <span className="text-[9px] bg-cyan-400 text-slate-950 px-1.5 py-0.2 rounded font-sans font-extrabold tracking-wide shadow-xs shadow-cyan-400/50">
            TOP
          </span>
        ) : (
          <span className="text-[9px] text-slate-600 font-sans font-medium">#{index}</span>
        )}
      </div>
    );
  };

  const currentLookahead = inputTokens[currentStep.currentIndex]?.symbol || '$';

  // Compute expected tokens for error diagnostics
  const expectedTokens = React.useMemo(() => {
    if (currentStep.status !== 'error') return [];
    if (mode === 'LL1') {
      const topSymbol = currentStep.stack[currentStep.stack.length - 1];
      if (typeof topSymbol === 'string' && ll1Table.nonTerminals.includes(topSymbol)) {
        return ll1Table.terminals.filter((t) => Boolean(ll1Table.table[topSymbol]?.[t]));
      }
      return typeof topSymbol === 'string' ? [topSymbol] : [];
    } else {
      // LR0 mode
      const topStateFrame = currentStep.stack[currentStep.stack.length - 1];
      const st = typeof topStateFrame === 'object' ? topStateFrame.state : 0;
      return lr0Table.actionHeaders.filter((t) => Boolean(lr0Table.action[st]?.[t]));
    }
  }, [currentStep.status, currentStep.stack, mode, ll1Table, lr0Table]);

  return (
    <main className="flex-1 flex flex-col xl:h-full min-w-0 bg-[#0B0F19] overflow-hidden select-none border-b xl:border-b-0 xl:border-r border-[#1F2937]">
      {/* ================= TOP SECTION: TAPE & VISUAL STACK ================= */}
      <div className="min-h-[240px] lg:h-[260px] border-b border-[#1F2937] p-3.5 flex flex-col md:flex-row gap-3.5 bg-[#111827]/40 shrink-0">
        
        {/* Left Sub-Section: Tactile Keycap Input Tape */}
        <div className="flex-1 flex flex-col bg-[#111827] border border-[#1F2937] rounded-xl p-3 shadow-sm min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Input Tape
              </span>
            </div>
            <div className="text-[10px] font-mono text-slate-300 bg-[#0B0F19] px-2.5 py-0.5 rounded-full border border-[#1F2937] flex items-center gap-1.5 shadow-xs">
              <span className="text-slate-500">Lookahead:</span>
              <span className="text-cyan-400 font-bold font-mono">"{currentLookahead}"</span>
            </div>
          </div>

          {/* Tape Visualization with Tactile Keycaps */}
          <div className="flex-1 flex flex-col justify-center overflow-x-auto py-1">
            <div className="flex items-center gap-2 px-1 min-w-fit">
              {inputTokens.map((token, index) => {
                const isConsumed = index < currentStep.currentIndex;
                const isCurrent = index === currentStep.currentIndex;

                return (
                  <div key={token.id || index} className="flex flex-col items-center">
                    {/* Animated Downward Pointer for Lookahead */}
                    <div className="h-5 flex items-center justify-center mb-1">
                      {isCurrent ? (
                        <div className="flex flex-col items-center animate-bounce-down">
                          <span className="text-[8px] font-black text-cyan-300 font-mono tracking-tighter bg-cyan-950 px-1 py-0.2 rounded border border-cyan-500/60 shadow-xs">
                            PTR
                          </span>
                          <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-cyan-400 mt-0.5" />
                        </div>
                      ) : (
                        <div className="h-5" />
                      )}
                    </div>

                    {/* Tactile Keycap Block */}
                    <div
                      className={`min-w-[48px] h-12 px-3 flex items-center justify-center font-mono text-xs select-none transition-all duration-200 ${
                        isCurrent
                          ? 'keycap-active text-cyan-100 font-bold scale-105'
                          : isConsumed
                          ? 'keycap-consumed text-slate-600 line-through'
                          : 'keycap-block text-slate-100 font-semibold hover:text-white'
                      }`}
                    >
                      {token.symbol}
                    </div>

                    {/* Index label */}
                    <span className="text-[9px] font-mono text-slate-500 mt-1.5 font-medium">[{index}]</span>
                  </div>
                );
              })}

              {/* End Marker $ Keycap if not in input tokens */}
              {!inputTokens.some((t) => t.symbol === '$') && (
                <div className="flex flex-col items-center">
                  <div className="h-5 flex items-center justify-center mb-1">
                    {currentStep.currentIndex >= inputTokens.length ? (
                      <div className="flex flex-col items-center animate-bounce-down">
                        <span className="text-[8px] font-black text-cyan-300 font-mono tracking-tighter bg-cyan-950 px-1 py-0.2 rounded border border-cyan-500/60 shadow-xs">
                          EOF
                        </span>
                        <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-cyan-400 mt-0.5" />
                      </div>
                    ) : (
                      <div className="h-5" />
                    )}
                  </div>
                  <div
                    className={`min-w-[42px] h-12 px-2.5 flex items-center justify-center font-mono text-xs select-none transition-all duration-200 ${
                      currentStep.currentIndex >= inputTokens.length
                        ? 'keycap-active text-cyan-300 font-bold'
                        : 'keycap-block text-slate-400'
                    }`}
                  >
                    $
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 mt-1.5">EOF</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1.5 border-t border-[#1F2937]/70">
            <span className="truncate">
              Buffer remaining:{' '}
              <span className="text-slate-200 font-semibold">
                {inputTokens.slice(currentStep.currentIndex).map((t) => t.symbol).join(' ') || '$'}
              </span>
            </span>
            <span className="text-slate-400 font-sans">
              Token {currentStep.currentIndex} of {inputTokens.length}
            </span>
          </div>
        </div>

        {/* Right Sub-Section: Visual Animated Stack */}
        <div className="w-full md:w-[230px] max-h-[200px] md:max-h-none flex flex-col bg-[#111827] border border-[#1F2937] rounded-xl p-3 shadow-sm shrink-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                Visual Stack
              </span>
            </div>
            <span className="text-[10px] font-mono text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded-full border border-indigo-800/40 font-semibold shadow-xs">
              Depth: {currentStep.stack.length}
            </span>
          </div>

          {/* Stack Frames (Bottom up, top rendered at top with smooth animations) */}
          <div className="flex-1 flex flex-col-reverse gap-1.5 overflow-y-auto px-1 py-1 rounded-lg bg-[#0B0F19]/80 border border-[#1F2937]/50 shadow-inner">
            {currentStep.stack.map((item, index) => {
              const isTop = index === currentStep.stack.length - 1;
              return renderStackItem(item, index, isTop);
            })}
          </div>

          <div className="text-[10px] font-mono text-center text-slate-500 pt-1.5 flex items-center justify-center gap-1">
            <span>Stack Bottom</span>
            <span className="text-slate-600 font-bold">($)</span>
          </div>
        </div>
      </div>

      {/* ================= CELEBRATORY OR ERROR STATUS BANNERS ================= */}
      {currentStep.status === 'accepted' && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-gradient-to-r from-emerald-950/90 via-emerald-900/60 to-emerald-950/90 border border-emerald-500/80 shadow-lg shadow-emerald-500/20 flex items-center justify-between animate-slide-in-top">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400 flex items-center justify-center text-emerald-300">
              <Sparkles className="w-4 h-4 animate-spin text-emerald-300" />
            </div>
            <div>
              <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Parsing Succeeded! String Accepted
              </div>
              <div className="text-[11px] text-emerald-300/80">
                Grammar derived the input string cleanly in {currentStep.stepNumber} step{currentStep.stepNumber > 1 ? 's' : ''}.
              </div>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-950 px-2.5 py-1 rounded border border-emerald-500">
            VALID {mode}
          </span>
        </div>
      )}

      {currentStep.status === 'error' && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-gradient-to-r from-rose-950/90 via-rose-900/60 to-rose-950/90 border border-rose-500/80 shadow-lg shadow-rose-500/20 flex items-start justify-between animate-slide-in-top">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-400 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
              <XCircle className="w-4 h-4 text-rose-300" />
            </div>
            <div>
              <div className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Syntax Error Detected
              </div>
              <div className="text-[11px] text-rose-300/90 mt-0.5 leading-relaxed">
                Found lookahead token <code className="text-white bg-rose-950 px-1 py-0.2 rounded border border-rose-700 font-bold">"{currentLookahead}"</code>, but expected one of:{' '}
                <span className="text-rose-100 font-mono font-semibold">
                  {expectedTokens.length > 0 ? expectedTokens.map((t) => `'${t}'`).join(', ') : 'None / Syntax rejected'}
                </span>.
              </div>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-rose-300 bg-rose-950 px-2.5 py-1 rounded border border-rose-500">
            REJECTED
          </span>
        </div>
      )}

      {/* ================= BOTTOM SECTION: PARSING TABLE ================= */}
      <div className="flex-1 flex flex-col p-3.5 sm:p-4 min-h-[280px] bg-[#0B0F19]">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
              {mode === 'LL1' ? 'LL(1) Parsing Table M[A, a]' : 'LR(0) Parsing Table: ACTION | GOTO'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-cyan-500/40 border border-cyan-400" />
              Active Cell Crosshair
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-rose-500/40 border border-rose-500 animate-pulse" />
              Conflict Cell
            </span>
          </div>
        </div>

        {/* Table Container with Auto-Scroll */}
        <div className="flex-1 overflow-auto rounded-xl border border-[#1F2937] bg-[#111827]/70 shadow-inner">
          {mode === 'LL1' ? (
            /* LL(1) Table Matrix */
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-[#0e1422] border-b border-[#1F2937] text-slate-400 sticky top-0 z-20">
                  <th className="p-2.5 border-r border-[#1F2937] font-semibold text-white bg-[#0a0e18] w-28 sticky left-0 z-30">
                    Non-Terminal
                  </th>
                  {ll1Table.terminals.map((term) => {
                    const isColActive = currentStep.activeCell?.col === term;
                    return (
                      <th
                        key={term}
                        className={`p-2.5 border-r border-[#1F2937] font-semibold text-center transition-colors ${
                          isColActive ? 'text-cyan-300 bg-cyan-950/70 ring-1 ring-cyan-500/40 font-bold' : 'text-slate-300'
                        }`}
                      >
                        {term}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]/70">
                {ll1Table.nonTerminals.map((nt) => {
                  const isRowActive = currentStep.activeCell?.row === nt;

                  return (
                    <tr
                      key={nt}
                      className={`hover:bg-[#151e30] transition-colors ${
                        isRowActive ? 'bg-cyan-950/25 ring-1 ring-cyan-500/20' : ''
                      }`}
                    >
                      {/* Non-terminal Row Header */}
                      <td
                        className={`p-2.5 border-r border-[#1F2937] font-bold transition-colors sticky left-0 z-10 ${
                          isRowActive
                            ? 'text-cyan-300 bg-[#0A1E2D] ring-1 ring-cyan-500/40 font-extrabold'
                            : 'text-slate-200 bg-[#0e1422]'
                        }`}
                      >
                        {nt}
                      </td>

                      {/* Cells for each terminal */}
                      {ll1Table.terminals.map((term) => {
                        const cellValue = ll1Table.table[nt]?.[term];
                        const rawCell = ll1Table.rawTable?.[nt]?.[term];
                        const isConflict = rawCell && rawCell.length > 1;

                        const isCellHighlighted =
                          currentStep.activeCell?.row === nt &&
                          currentStep.activeCell?.col === term;

                        return (
                          <td
                            key={term}
                            ref={isCellHighlighted ? activeCellRef : null}
                            className={`p-2.5 border-r border-[#1F2937] text-center transition-all ${
                              isCellHighlighted
                                ? 'animate-pulse-glow bg-cyan-500/25 text-white border-2 border-cyan-400 font-bold z-10'
                                : isConflict
                                ? 'animate-pulse-crimson bg-rose-950/40 text-rose-200 border border-rose-600/80 group relative cursor-help'
                                : cellValue
                                ? 'text-slate-200 hover:text-white'
                                : 'text-slate-700'
                            }`}
                          >
                            {isConflict ? (
                              <div className="flex flex-col items-center gap-1 group relative">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-900/80 border border-rose-500 text-rose-100 text-[10px] font-bold shadow-xs">
                                  <AlertTriangle className="w-3 h-3 text-rose-300" />
                                  CONFLICT ({rawCell.length})
                                </span>
                                <div className="text-[10px] text-rose-300/90 leading-tight">
                                  {rawCell.map((p) => p.raw).join(' | ')}
                                </div>
                                {/* Hover Tooltip Explaining the Conflict */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col z-50 w-56 p-2.5 rounded-lg bg-slate-900 border border-rose-500/80 text-[10px] text-rose-200 shadow-2xl pointer-events-none">
                                  <span className="font-bold text-rose-400 flex items-center gap-1 mb-1">
                                    <AlertTriangle className="w-3 h-3 text-rose-400" /> LL(1) Conflict Detected
                                  </span>
                                  <span className="text-slate-300 leading-snug">
                                    Multiple productions predict token '{term}' in cell M[{nt}, '{term}']. The parser cannot deterministically choose a rule without lookahead refactoring.
                                  </span>
                                </div>
                              </div>
                            ) : cellValue ? (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-[#0B0F19]/60 border border-[#1F2937]">
                                {cellValue.includes('->') || cellValue.includes('→')
                                  ? cellValue
                                  : `${nt} → ${cellValue}`}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            /* LR(0) Combined ACTION | GOTO Table Matrix */
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-[#0a0e18] border-b border-[#1F2937] text-slate-400 sticky top-0 z-20">
                  <th
                    rowSpan={2}
                    className="p-2 border-r border-[#1F2937] text-center font-bold text-white w-14 bg-[#0a0e18] sticky left-0 z-30"
                  >
                    State
                  </th>
                  <th
                    colSpan={lr0Table.actionHeaders.length}
                    className="p-2 border-r border-[#1F2937] text-center font-bold text-cyan-400 bg-cyan-950/30"
                  >
                    ACTION
                  </th>
                  <th
                    colSpan={lr0Table.gotoHeaders.length}
                    className="p-2 text-center font-bold text-indigo-400 bg-indigo-950/30"
                  >
                    GOTO
                  </th>
                </tr>
                <tr className="bg-[#0e1422] border-b border-[#1F2937] text-slate-400 sticky top-7 z-10">
                  {/* Action Columns */}
                  {lr0Table.actionHeaders.map((term) => {
                    const isColActive = currentStep.activeCell?.col === term;
                    return (
                      <th
                        key={term}
                        className={`p-2 border-r border-[#1F2937] text-center font-semibold transition-colors ${
                          isColActive ? 'text-cyan-300 bg-cyan-950/70 ring-1 ring-cyan-500/40 font-bold' : 'text-slate-300'
                        }`}
                      >
                        {term}
                      </th>
                    );
                  })}
                  {/* Goto Columns */}
                  {lr0Table.gotoHeaders.map((nt) => {
                    const isColActive = currentStep.activeCell?.col === nt;
                    return (
                      <th
                        key={nt}
                        className={`p-2 border-r border-[#1F2937] last:border-r-0 text-center font-semibold transition-colors ${
                          isColActive ? 'text-indigo-300 bg-indigo-950/70 ring-1 ring-indigo-500/40 font-bold' : 'text-slate-300'
                        }`}
                      >
                        {nt}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]/70">
                {lr0Table.states.map((st) => {
                  const isStateRowActive = currentStep.activeCell?.row === st;

                  return (
                    <tr
                      key={st}
                      className={`hover:bg-[#151e30] transition-colors ${
                        isStateRowActive ? 'bg-cyan-950/25 ring-1 ring-cyan-500/20' : ''
                      }`}
                    >
                      {/* State Number */}
                      <td
                        className={`p-2 border-r border-[#1F2937] text-center font-bold transition-colors sticky left-0 z-10 ${
                          isStateRowActive
                            ? 'text-cyan-300 bg-[#0A1E2D] ring-1 ring-cyan-500/40 font-extrabold'
                            : 'text-slate-400 bg-[#0e1422]'
                        }`}
                      >
                        I{st}
                      </td>

                      {/* Action Cells */}
                      {lr0Table.actionHeaders.map((term) => {
                        const cell = lr0Table.action[st]?.[term];
                        const isCellHighlighted =
                          currentStep.activeCell?.row === st &&
                          currentStep.activeCell?.col === term;

                        const isConflict = cell && (cell.text.includes('/') || cell.type === 'conflict' || cell.type === 'error');

                        return (
                          <td
                            key={term}
                            ref={isCellHighlighted ? activeCellRef : null}
                            className={`p-2 border-r border-[#1F2937] text-center transition-all ${
                              isCellHighlighted
                                ? 'animate-pulse-glow bg-cyan-500/25 text-white border-2 border-cyan-400 font-bold z-10'
                                : isConflict
                                ? 'animate-pulse-crimson bg-rose-950/40 border border-rose-600/80 text-rose-200 group relative cursor-help'
                                : cell?.type === 'accept'
                                ? 'text-emerald-400 bg-emerald-950/30'
                                : cell?.type === 'shift'
                                ? 'text-cyan-300'
                                : cell?.type === 'reduce'
                                ? 'text-amber-300'
                                : 'text-slate-700'
                            }`}
                          >
                            {cell ? (
                              <div className="group relative inline-block">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[11px] ${
                                    isConflict
                                      ? 'bg-rose-900/80 border border-rose-500 text-rose-100 font-bold'
                                      : cell.type === 'accept'
                                      ? 'bg-emerald-950/60 border border-emerald-700 text-emerald-300 font-bold'
                                      : cell.type === 'shift'
                                      ? 'bg-cyan-950/50 border border-cyan-800/60'
                                      : 'bg-amber-950/50 border border-amber-800/60'
                                  }`}
                                >
                                  {cell.text}
                                </span>
                                {isConflict && (
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:flex flex-col z-50 w-56 p-2.5 rounded-lg bg-slate-900 border border-rose-500/80 text-[10px] text-rose-200 shadow-2xl pointer-events-none">
                                    <span className="font-bold text-rose-400 flex items-center gap-1 mb-1">
                                      <AlertTriangle className="w-3 h-3 text-rose-400" /> LR(0) Conflict Detected
                                    </span>
                                    <span className="text-slate-300 leading-snug">
                                      Conflict in State I{st} on '{term}'. Multiple actions ({cell.text}) occur in the same LR(0) cell, causing non-deterministic behavior.
                                    </span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                        );
                      })}

                      {/* Goto Cells */}
                      {lr0Table.gotoHeaders.map((nt) => {
                        const val = lr0Table.goto[st]?.[nt];
                        const isCellHighlighted =
                          currentStep.activeCell?.row === st &&
                          currentStep.activeCell?.col === nt;

                        return (
                          <td
                            key={nt}
                            ref={isCellHighlighted ? activeCellRef : null}
                            className={`p-2 border-r border-[#1F2937] last:border-r-0 text-center text-indigo-300 transition-all ${
                              isCellHighlighted
                                ? 'animate-pulse-glow bg-indigo-500/25 text-white border-2 border-indigo-400 font-bold'
                                : ''
                            }`}
                          >
                            {val !== null && val !== undefined ? (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-950/50 border border-indigo-800/60 text-indigo-200 font-medium">
                                {val}
                              </span>
                            ) : (
                              <span className="text-slate-700">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
};
