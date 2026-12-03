import React from 'react';
import { Code2, Sparkles, CheckCircle2, AlertTriangle, Layers } from 'lucide-react';
import type { FirstFollowSet, ParserMode } from '../../types/parser';
import type { Grammar } from '../../engine/grammar';
import type { LL1Conflict } from '../../engine/ll1';
import type { LR0Conflict } from '../../engine/lr0';

interface GrammarFirstFollowViewProps {
  mode: ParserMode;
  grammarText: string;
  firstFollowSets: FirstFollowSet[];
  parsedGrammar: Grammar;
  conflicts?: (LL1Conflict | LR0Conflict)[];
  onOpenGrammarModal: () => void;
}

export const GrammarFirstFollowView: React.FC<GrammarFirstFollowViewProps> = ({
  mode,
  grammarText,
  firstFollowSets,
  parsedGrammar,
  conflicts = [],
  onOpenGrammarModal,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6 bg-[#0B0F19]">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-r from-slate-900 to-[#111827] border border-[#1E293B] shadow-md">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Code2 className="w-4 h-4 text-cyan-400" />
            {mode === 'LL1' ? 'Context-Free Grammar & FIRST / FOLLOW Sets' : "Augmented Grammar (S' → S)"}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {mode === 'LL1'
              ? 'Grammar symbols, nullable non-terminals (ε), and convergence of predictive sets'
              : "Grammar augmented with start production S' → S for pure LR(0) closure & state construction"}
          </p>
        </div>
        <button
          onClick={onOpenGrammarModal}
          className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer transition-colors"
        >
          Edit / Change Grammar
        </button>
      </div>

      {/* 2-Column Split: Productions on Left, FIRST & FOLLOW on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Active CFG Productions */}
        <div className="flex flex-col bg-[#111827] border border-[#1E293B] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#1E293B]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> Production Rules ({parsedGrammar.productions.length})
            </span>
            <span className="text-[10px] font-mono text-slate-400 bg-[#0B0F19] px-2 py-0.5 rounded border border-[#1E293B]">
              Start: <span className="text-cyan-400 font-bold">{parsedGrammar.startSymbol}</span>
            </span>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[380px] pr-1">
            {parsedGrammar.productions.map((prod, idx) => (
              <div
                key={prod.id || idx}
                className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1E293B] flex items-center justify-between font-mono text-xs hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 text-[10px] w-5">#{idx}</span>
                  <span className="text-cyan-400 font-bold">{prod.head}</span>
                  <span className="text-slate-500">→</span>
                  <span className="text-slate-200">
                    {prod.body.map((s, i) => (
                      <span
                        key={i}
                        className={`inline-block mr-1.5 px-1 py-0.5 rounded text-[11px] ${s === 'ε'
                            ? 'bg-amber-950/60 text-amber-300 border border-amber-800/60 font-bold'
                            : parsedGrammar.nonTerminals.includes(s)
                              ? 'text-cyan-300 font-bold'
                              : 'text-emerald-400'
                          }`}
                      >
                        {s}
                      </span>
                    ))}
                  </span>
                </div>
                {prod.isEpsilon && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-800 text-amber-300">
                    Nullable (ε)
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Raw CFG Input Preview */}
          <div className="mt-3 pt-3 border-t border-[#1E293B]">
            <div className="text-[10px] uppercase font-mono font-bold text-slate-500 mb-1">Raw Grammar Input</div>
            <pre className="p-2 rounded-lg bg-[#0B0F19] border border-[#1E293B] text-[11px] font-mono text-slate-400 overflow-x-auto whitespace-pre max-h-24">
              {grammarText}
            </pre>
          </div>

          {/* Grammar Meta Card */}
          <div className="mt-4 pt-3 border-t border-[#1E293B] grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2 rounded bg-[#0B0F19] border border-[#1E293B]">
              <span className="text-slate-500 text-[10px] block">Non-Terminals ({parsedGrammar.nonTerminals.length})</span>
              <span className="text-cyan-300 font-semibold">{parsedGrammar.nonTerminals.join(', ')}</span>
            </div>
            <div className="p-2 rounded bg-[#0B0F19] border border-[#1E293B]">
              <span className="text-slate-500 text-[10px] block">Terminals ({parsedGrammar.terminals.length})</span>
              <span className="text-emerald-400 font-semibold">{parsedGrammar.terminals.join(', ')}</span>
            </div>
          </div>
        </div>

        {/* Right: FIRST & FOLLOW Set Cards (LL(1)) or Augmented Grammar Summary (LR(0)) */}
        <div className="flex flex-col bg-[#111827] border border-[#1E293B] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#1E293B]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              {mode === 'LL1' ? 'Computed FIRST & FOLLOW Sets' : 'LR(0) Augmentation & Rules'}
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {mode === 'LL1' ? 'Fixed-Point Iteration' : 'Zero Lookahead Required'}
            </span>
          </div>

          {mode === 'LL1' ? (
            <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
              {firstFollowSets.map((set) => (
                <div
                  key={set.symbol}
                  className="p-3.5 rounded-xl bg-[#0B0F19] border border-[#1E293B] hover:border-slate-700 transition-colors shadow-xs"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-white bg-slate-800 px-2.5 py-0.5 rounded border border-slate-700">
                      {set.symbol}
                    </span>
                    {set.isNullable && (
                      <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded font-semibold">
                        Nullable (ε ∈ FIRST)
                      </span>
                    )}
                  </div>

                  {/* FIRST Set */}
                  <div className="flex items-center gap-2 font-mono text-xs mb-1.5 flex-wrap">
                    <span className="text-cyan-400 font-bold text-[11px] w-14 shrink-0">FIRST:</span>
                    <span className="text-slate-500">{'{'}</span>
                    {set.first.map((t, idx) => (
                      <span
                        key={idx}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${t === 'ε'
                          ? 'bg-amber-950/60 text-amber-300 border border-amber-800/60'
                          : 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/60'
                          }`}
                      >
                        {t}
                      </span>
                    ))}
                    <span className="text-slate-500">{'}'}</span>
                  </div>

                  {/* FOLLOW Set */}
                  <div className="flex items-center gap-2 font-mono text-xs flex-wrap">
                    <span className="text-indigo-400 font-bold text-[11px] w-14 shrink-0">FOLLOW:</span>
                    <span className="text-slate-500">{'{'}</span>
                    {set.follow.map((t, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-950/60 text-indigo-300 border border-indigo-800/60"
                      >
                        {t}
                      </span>
                    ))}
                    <span className="text-slate-500">{'}'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
              <div className="p-4 rounded-xl bg-[#0B0F19] border border-indigo-500/30 space-y-2">
                <div className="text-xs font-bold text-indigo-300 font-mono">
                  Production #0 (Augmented Start Rule)
                </div>
                <div className="p-2.5 rounded-lg bg-[#0E1526] border border-[#1E293B] font-mono text-xs text-slate-200 flex items-center gap-2">
                  <span className="text-slate-500">#0</span>
                  <span className="text-indigo-300 font-bold">{parsedGrammar.startSymbol}'</span>
                  <span className="text-slate-500">→</span>
                  <span className="text-cyan-300 font-bold">
                    {parsedGrammar.startSymbol}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  In pure <strong className="text-slate-200">LR(0)</strong> parsing, items are written strictly as{' '}
                  <code className="text-cyan-300 bg-slate-900 px-1 rounded">[A → α • β]</code> with no lookahead symbols.
                  When a rule completes (<code className="text-amber-300 bg-slate-900 px-1 rounded">[A → α •]</code>), its reduction is placed across every terminal column and <code className="text-slate-300">$</code> in that state row.
                </p>
              </div>
            </div>
          )}

          {/* Diagnostics Card */}
          <div className="mt-4 pt-3 border-t border-[#1E293B]">
            {conflicts.length === 0 ? (
              <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-900/60 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {mode === 'LL1'
                    ? 'Deterministic: FIRST & FOLLOW sets are disjoint for all alternative productions.'
                    : 'Deterministic LR(0): Zero Shift/Reduce or Reduce/Reduce conflicts detected across all states.'}
                </span>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/80 text-xs text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {mode === 'LL1'
                    ? `${conflicts.length} conflict(s) detected: Overlapping prediction lookaheads violate LL(1).`
                    : `${conflicts.length} LR(0) conflict(s) detected: Check the ACTION & GOTO table in stage 03.`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
