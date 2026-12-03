import React, { useRef, useEffect } from 'react';
import { Database, AlertTriangle } from 'lucide-react';
import type { LL1Table, LR0Table, ParserMode } from '../../types/parser';
import type { SimulationStep } from '../../engine/simulator';

interface TableStageViewProps {
  mode: ParserMode;
  ll1Table: LL1Table;
  lr0Table: LR0Table;
  currentStep: SimulationStep;
}

export const TableStageView: React.FC<TableStageViewProps> = ({
  mode,
  ll1Table,
  lr0Table,
  currentStep,
}) => {
  const activeCellRef = useRef<HTMLTableCellElement | null>(null);

  useEffect(() => {
    if (activeCellRef.current) {
      activeCellRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }, [currentStep.activeCell]);

  return (
    <div className="flex-1 flex flex-col p-4 sm:p-6 min-h-0 bg-[#0B0F19] overflow-hidden select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 p-4 rounded-xl bg-gradient-to-r from-slate-900 to-[#111827] border border-[#1E293B] shadow-md shrink-0">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-cyan-400" />
            {mode === 'LL1' ? 'Full-Screen LL(1) Predictive Parsing Table M[A, a]' : 'Full-Screen LR(0) ACTION & GOTO Parsing Matrix'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {mode === 'LL1'
              ? 'Non-terminals vs. lookaheads indicating which production rule to apply'
              : 'DFA states vs. terminals (full-row LR(0) reductions across all terminals + $) and non-terminals (GOTO)'}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-cyan-500/40 border border-cyan-400" />
            Active Step Cell
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-rose-500/40 border border-rose-500 animate-pulse" />
            Conflict Cell
          </span>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="flex-1 overflow-auto rounded-xl border border-[#1E293B] bg-[#111827]/80 shadow-2xl">
        {mode === 'LL1' ? (
          /* LL(1) Matrix */
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-[#0A0E18] border-b border-[#1E293B] text-slate-400 sticky top-0 z-20">
                <th className="p-3.5 border-r border-[#1E293B] font-bold text-white bg-[#080C16] w-32 sticky left-0 z-30">
                  Non-Terminal
                </th>
                {ll1Table.terminals.map((term) => {
                  const isColActive = currentStep.activeCell?.col === term;
                  return (
                    <th
                      key={term}
                      className={`p-3.5 border-r border-[#1E293B] font-bold text-center transition-colors ${
                        isColActive ? 'text-cyan-300 bg-cyan-950/80 ring-1 ring-cyan-500/50' : 'text-slate-300'
                      }`}
                    >
                      {term}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {ll1Table.nonTerminals.map((nt) => {
                const isRowActive = currentStep.activeCell?.row === nt;

                return (
                  <tr
                    key={nt}
                    className={`hover:bg-[#151E32] transition-colors ${
                      isRowActive ? 'bg-cyan-950/20' : ''
                    }`}
                  >
                    <td
                      className={`p-3.5 border-r border-[#1E293B] font-bold sticky left-0 z-10 ${
                        isRowActive
                          ? 'text-cyan-300 bg-[#0A1E2D] ring-1 ring-cyan-500/50 font-extrabold'
                          : 'text-slate-200 bg-[#0A0E18]'
                      }`}
                    >
                      {nt}
                    </td>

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
                          className={`p-3.5 border-r border-[#1E293B] text-center transition-all ${
                            isCellHighlighted
                              ? 'animate-pulse-glow bg-cyan-500/25 text-white border-2 border-cyan-400 font-bold z-10'
                              : isConflict
                              ? 'animate-pulse-crimson bg-rose-950/40 text-rose-200 border border-rose-600/80'
                              : cellValue
                              ? 'text-slate-200 hover:text-white'
                              : 'text-slate-700'
                          }`}
                        >
                          {isConflict ? (
                            <div className="flex flex-col items-center gap-1">
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-900/80 border border-rose-500 text-rose-100 text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3 text-rose-300" />
                                CONFLICT ({rawCell.length})
                              </span>
                              <div className="text-[10px] text-rose-300/90 leading-tight">
                                {rawCell.map((p) => p.raw).join(' | ')}
                              </div>
                            </div>
                          ) : cellValue ? (
                            <span className="inline-block px-2 py-1 rounded bg-[#0B0F19] border border-[#1E293B]">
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
          /* LR(0) Matrix */
          <table className="w-full text-left border-collapse text-xs font-mono">
            <thead>
              <tr className="bg-[#080C16] border-b border-[#1E293B] text-slate-400 sticky top-0 z-20">
                <th
                  rowSpan={2}
                  className="p-3 border-r border-[#1E293B] text-center font-bold text-white w-20 bg-[#060A12] sticky left-0 z-30"
                >
                  State
                </th>
                <th
                  colSpan={lr0Table.actionHeaders.length}
                  className="p-3 border-r border-[#1E293B] text-center font-bold text-cyan-400 bg-cyan-950/40 tracking-wider"
                >
                  ACTION (Terminals + $)
                </th>
                <th
                  colSpan={lr0Table.gotoHeaders.length}
                  className="p-3 text-center font-bold text-indigo-400 bg-indigo-950/40 tracking-wider"
                >
                  GOTO (Non-Terminals)
                </th>
              </tr>
              <tr className="bg-[#0A0E18] border-b border-[#1E293B] text-slate-400 sticky top-10 z-10">
                {lr0Table.actionHeaders.map((term) => (
                  <th
                    key={term}
                    className="p-2.5 border-r border-[#1E293B] text-center font-semibold text-slate-300"
                  >
                    {term}
                  </th>
                ))}
                {lr0Table.gotoHeaders.map((nt) => (
                  <th
                    key={nt}
                    className="p-2.5 border-r border-[#1E293B] last:border-r-0 text-center font-semibold text-slate-300"
                  >
                    {nt}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {lr0Table.states.map((st) => {
                const isStateRowActive = currentStep.activeCell?.row === st;

                return (
                  <tr
                    key={st}
                    className={`hover:bg-[#151E32] transition-colors ${
                      isStateRowActive ? 'bg-cyan-950/20' : ''
                    }`}
                  >
                    <td
                      className={`p-3 border-r border-[#1E293B] text-center font-bold sticky left-0 z-10 ${
                        isStateRowActive
                          ? 'text-cyan-300 bg-[#0A1E2D] ring-1 ring-cyan-500/50 font-extrabold'
                          : 'text-slate-400 bg-[#0A0E18]'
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
                          className={`p-3 border-r border-[#1E293B] text-center transition-all ${
                            isCellHighlighted
                              ? 'animate-pulse-glow bg-cyan-500/25 text-white border-2 border-cyan-400 font-bold z-10'
                              : isConflict
                              ? 'animate-pulse-crimson bg-rose-950/40 border border-rose-600/80 text-rose-200'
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
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                                isConflict
                                  ? 'bg-rose-900/80 border border-rose-500 text-rose-100'
                                  : cell.type === 'accept'
                                  ? 'bg-emerald-950/70 border border-emerald-600 text-emerald-300'
                                  : cell.type === 'shift'
                                  ? 'bg-cyan-950/60 border border-cyan-800 text-cyan-300'
                                  : 'bg-amber-950/60 border border-amber-800 text-amber-300'
                              }`}
                            >
                              {cell.text}
                            </span>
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
                          className={`p-3 border-r border-[#1E293B] last:border-r-0 text-center text-indigo-300 font-bold transition-all ${
                            isCellHighlighted
                              ? 'animate-pulse-glow bg-indigo-500/25 text-white border-2 border-indigo-400'
                              : ''
                          }`}
                        >
                          {val !== null && val !== undefined ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-indigo-950/60 border border-indigo-800/80 text-indigo-200">
                              {val}
                            </span>
                          ) : (
                            <span className="text-slate-700 font-normal">—</span>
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
  );
};
