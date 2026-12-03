import React, { useState } from 'react';
import { 
  Code2, 
  Terminal, 
  Check, 
  Copy, 
  Wand2, 
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Boxes,
  ArrowRight
} from 'lucide-react';
import type { FirstFollowSet, ParserMode } from '../types/parser';
import type { LL1Conflict } from '../engine/ll1';
import type { LR0State, LR0Conflict, LR0Item } from '../engine/lr0';

interface GrammarSidebarProps {
  mode: ParserMode;
  grammarText: string;
  onGrammarChange: (text: string) => void;
  inputString: string;
  onInputChange: (text: string) => void;
  onCompile: () => void;
  isCompiling: boolean;
  firstFollowSets: FirstFollowSet[];
  activeTab: 'first' | 'follow' | 'sets' | 'states';
  onTabChange: (tab: 'first' | 'follow' | 'sets' | 'states') => void;
  ll1Conflicts?: LL1Conflict[];
  lr0Conflicts?: LR0Conflict[];
  lr0States?: LR0State[];
  isDeterministic?: boolean;
}

export const GrammarSidebar: React.FC<GrammarSidebarProps> = ({
  mode,
  grammarText,
  onGrammarChange,
  inputString,
  onInputChange,
  onCompile,
  isCompiling,
  firstFollowSets,
  activeTab,
  onTabChange,
  ll1Conflicts = [],
  lr0Conflicts = [],
  lr0States = [],
  isDeterministic = true,
}) => {
  const [copied, setCopied] = useState(false);
  const [showConflictDetails, setShowConflictDetails] = useState(true);
  const [expandedStateId, setExpandedStateId] = useState<number | null>(0);

  // Quick symbol inserters
  const insertSymbol = (symbol: string) => {
    onGrammarChange(grammarText + (grammarText.endsWith('\n') || grammarText.length === 0 ? '' : ' ') + symbol);
  };

  const copyGrammar = () => {
    navigator.clipboard.writeText(grammarText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const lines = grammarText.split('\n');
  const activeConflictsCount = mode === 'LL1' ? ll1Conflicts.length : lr0Conflicts.length;

  // Render LR(0) item with dot marker
  const renderLR0Item = (item: LR0Item) => {
    const head = item.production.head;
    const body = item.production.body;
    const isEps = item.production.isEpsilon;

    if (isEps) {
      return (
        <span className="font-mono text-[11px] text-slate-300">
          <span className="text-cyan-300 font-bold">{head}</span> →{' '}
          <span className="text-amber-400 font-bold">•</span>
          <span className="text-slate-500"> ε</span>
        </span>
      );
    }

    const beforeDot = body.slice(0, item.dot);
    const afterDot = body.slice(item.dot);

    return (
      <span className="font-mono text-[11px] text-slate-300">
        <span className="text-cyan-300 font-bold">{head}</span> →{' '}
        {beforeDot.length > 0 && <span>{beforeDot.join(' ')} </span>}
        <span className="text-cyan-400 font-bold text-xs bg-cyan-950/70 px-0.5 rounded border border-cyan-800/60">•</span>
        {afterDot.length > 0 && <span> {afterDot.join(' ')}</span>}
      </span>
    );
  };

  return (
    <aside className="w-[320px] bg-[#111827] border-r border-[#1F2937] flex flex-col h-full shrink-0 select-none overflow-hidden">
      {/* Top Header */}
      <div className="h-10 px-3.5 border-b border-[#1F2937] flex items-center justify-between bg-[#111827]">
        <div className="flex items-center gap-2">
          <Code2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Grammar Definition
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={copyGrammar}
            title="Copy grammar to clipboard"
            className="p-1 text-slate-400 hover:text-slate-200 hover:bg-[#1F2937] rounded transition-colors text-[11px] flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Editor & Symbol Toolbar Container */}
      <div className="p-3 flex flex-col gap-2 border-b border-[#1F2937] bg-[#0B0F19]/50">
        {/* Symbol Quick-Insert Bar */}
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 bg-[#0B0F19] p-1 rounded-md border border-[#1F2937]">
          <span className="text-[10px] text-slate-500 uppercase px-1">Insert:</span>
          <div className="flex items-center gap-1">
            {['ε', '->', '|', '$', "E'"].map((sym) => (
              <button
                key={sym}
                onClick={() => insertSymbol(sym)}
                className="px-1.5 py-0.5 hover:bg-[#1F2937] hover:text-cyan-300 text-slate-300 rounded transition-colors cursor-pointer"
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        {/* Textarea with Line Numbers */}
        <div className="relative flex rounded-lg border border-[#1F2937] bg-[#0B0F19] overflow-hidden focus-within:border-cyan-500/60 transition-colors shadow-inner">
          {/* Gutter / Line numbers */}
          <div className="py-2.5 px-2 bg-[#0d1320] border-r border-[#1F2937]/70 text-right select-none font-mono text-xs text-slate-600 flex flex-col leading-6 min-w-[28px]">
            {lines.map((_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
          {/* Textarea */}
          <textarea
            value={grammarText}
            onChange={(e) => onGrammarChange(e.target.value)}
            spellCheck={false}
            className="w-full h-32 p-2.5 bg-transparent font-mono text-xs text-cyan-200 leading-6 resize-none focus:outline-none placeholder:text-slate-600"
            placeholder="E -> T E'&#10;E' -> + T E' | ε"
          />
        </div>

        {/* Input String Field */}
        <div className="flex flex-col gap-1 mt-1">
          <label className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Terminal className="w-3 h-3 text-indigo-400" /> Input String Tokens
            </span>
            <span className="text-[10px] font-mono text-slate-500">Space-separated</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={inputString}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="e.g. id + id * id"
              className="w-full px-3 py-1.5 bg-[#0B0F19] border border-[#1F2937] rounded-lg font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/70 transition-colors"
            />
          </div>
        </div>

        {/* Compile & Build Tables Button */}
        <button
          onClick={onCompile}
          disabled={isCompiling}
          className="mt-1 w-full py-2 px-3 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-lg font-medium text-xs flex items-center justify-center gap-2 shadow-sm shadow-cyan-500/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
        >
          {isCompiling ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Analyzing & Building {mode} Tables...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5" />
              <span>Compile & Build Tables</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom Section: Tabs for LR(0) DFA States, FIRST/FOLLOW, and Diagnostics */}
      <div className="flex-1 flex flex-col min-h-0 bg-[#111827]">
        {/* Tab Headers */}
        <div className="flex items-center border-b border-[#1F2937] px-2 pt-2 gap-1 bg-[#0d1320] overflow-x-auto">
          {mode === 'LR0' && (
            <button
              onClick={() => onTabChange('states')}
              className={`px-3 py-1.5 text-[11px] font-medium rounded-t-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'states'
                  ? 'bg-[#111827] text-indigo-400 border-t-2 border-indigo-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              DFA States ({lr0States.length})
            </button>
          )}

          <button
            onClick={() => onTabChange('first')}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-t-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'first'
                ? 'bg-[#111827] text-cyan-400 border-t-2 border-cyan-400 font-semibold'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            FIRST
          </button>
          <button
            onClick={() => onTabChange('follow')}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-t-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'follow'
                ? 'bg-[#111827] text-indigo-400 border-t-2 border-indigo-400 font-semibold'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            FOLLOW
          </button>
          <button
            onClick={() => onTabChange('sets')}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-t-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'sets'
                ? 'bg-[#111827] text-emerald-400 border-t-2 border-emerald-400 font-semibold'
                : 'text-slate-400 hover:text-slate-300'
            }`}
          >
            Summary
          </button>
        </div>

        {/* Tab Content Container */}
        <div className="flex-1 p-3 overflow-y-auto space-y-2">
          {/* Conflict Warnings if any */}
          {activeConflictsCount > 0 && (
            <div className="rounded-lg bg-rose-950/30 border border-rose-800/60 p-2.5 text-xs text-rose-300">
              <button
                onClick={() => setShowConflictDetails(!showConflictDetails)}
                className="w-full flex items-center justify-between text-left font-semibold text-rose-400 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  {activeConflictsCount} {mode} Conflict{activeConflictsCount > 1 ? 's' : ''} Detected
                </span>
                {showConflictDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showConflictDetails && (
                <div className="mt-2 space-y-1.5 border-t border-rose-900/50 pt-2 text-[10px] font-mono leading-relaxed text-rose-200">
                  {mode === 'LL1'
                    ? ll1Conflicts.map((c, i) => (
                        <div key={i} className="p-1.5 bg-rose-950/50 rounded border border-rose-900/60">
                          <div className="font-bold text-amber-300">
                            [{c.type.replace('_', '/')}] Cell M[{c.nonTerminal}, '{c.terminal}']
                          </div>
                          <div className="text-slate-300 mt-0.5">{c.message}</div>
                        </div>
                      ))
                    : lr0Conflicts.map((c, i) => (
                        <div key={i} className="p-1.5 bg-rose-950/50 rounded border border-rose-900/60">
                          <div className="font-bold text-amber-300">
                            [{c.type.replace('_', '/')}] State I{c.state} on '{c.symbol}'
                          </div>
                          <div className="text-slate-300 mt-0.5">{c.message}</div>
                        </div>
                      ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 1: LR(0) DFA States */}
          {activeTab === 'states' && mode === 'LR0' && (
            <div className="space-y-2">
              <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5">
                  <Boxes className="w-3.5 h-3.5 text-indigo-400" /> Canonical LR(0) Collection
                </span>
                <span className="font-mono text-[10px] text-slate-500">{lr0States.length} states</span>
              </div>

              {lr0States.map((st) => {
                const isExpanded = expandedStateId === st.id;
                const transitionList = Array.from(st.transitions.entries());

                return (
                  <div
                    key={st.id}
                    className="bg-[#0B0F19] border border-[#1F2937] rounded-lg overflow-hidden hover:border-slate-700 transition-colors"
                  >
                    {/* State Header Card */}
                    <div
                      onClick={() => setExpandedStateId(isExpanded ? null : st.id)}
                      className="p-2.5 flex items-center justify-between cursor-pointer bg-[#0e1422] hover:bg-[#131b2e] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white bg-indigo-950/70 text-indigo-300 border border-indigo-700/60 px-2 py-0.5 rounded">
                          {st.name}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {st.items.length} item{st.items.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-500">
                          {transitionList.length} goto{transitionList.length > 1 ? 's' : ''}
                        </span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                      </div>
                    </div>

                    {/* State Items & Transitions Breakdown */}
                    {isExpanded && (
                      <div className="p-2.5 border-t border-[#1F2937]/70 space-y-2">
                        {/* Items */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                            LR(0) Items [A → α • β]
                          </span>
                          <div className="bg-[#111827] p-2 rounded border border-[#1F2937]/50 space-y-1">
                            {st.items.map((item, idx) => (
                              <div key={idx} className="leading-snug">
                                {renderLR0Item(item)}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Transitions */}
                        {transitionList.length > 0 && (
                          <div>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                              Transitions (GOTO / SHIFT)
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {transitionList.map(([sym, targetId]) => (
                                <span
                                  key={sym}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#111827] border border-[#1F2937] text-slate-300"
                                >
                                  <span className="text-cyan-300 font-bold">{sym}</span>
                                  <ArrowRight className="w-2.5 h-2.5 text-slate-500" />
                                  <span className="text-indigo-400 font-bold">I{targetId}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 2 & 3: FIRST & FOLLOW Cards */}
          {(activeTab === 'first' || activeTab === 'follow' || activeTab === 'sets') && (
            <div className="space-y-2">
              {firstFollowSets.map((set) => (
                <div
                  key={set.symbol}
                  className="p-2.5 bg-[#0B0F19] border border-[#1F2937] rounded-lg hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-white bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                      {set.symbol}
                    </span>
                    {set.isNullable && (
                      <span className="text-[10px] font-mono text-amber-400/90 bg-amber-950/40 border border-amber-800/40 px-1.5 py-0.2 rounded">
                        Nullable (ε)
                      </span>
                    )}
                  </div>

                  {/* Set Elements */}
                  <div className="font-mono text-xs">
                    {activeTab === 'first' && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-slate-500 text-[11px]">FIRST:</span>
                        <span className="text-slate-400">{'{'}</span>
                        {set.first.map((t, idx) => (
                          <span
                            key={idx}
                            className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${
                              t === 'ε'
                                ? 'bg-amber-950/60 text-amber-300 border border-amber-800/50'
                                : 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/50'
                            }`}
                          >
                            {t}
                          </span>
                        ))}
                        <span className="text-slate-400">{'}'}</span>
                      </div>
                    )}

                    {activeTab === 'follow' && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-slate-500 text-[11px]">FOLLOW:</span>
                        <span className="text-slate-400">{'{'}</span>
                        {set.follow.map((t, idx) => (
                          <span
                            key={idx}
                            className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-indigo-950/60 text-indigo-300 border border-indigo-800/50"
                          >
                            {t}
                          </span>
                        ))}
                        <span className="text-slate-400">{'}'}</span>
                      </div>
                    )}

                    {activeTab === 'sets' && (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1 text-[11px]">
                          <span className="text-cyan-400 font-medium">1st:</span>
                          <span className="text-slate-300">{set.first.join(', ')}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px]">
                          <span className="text-indigo-400 font-medium">Fol:</span>
                          <span className="text-slate-300">{set.follow.join(', ')}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Grammar Status Note */}
          {isDeterministic && activeConflictsCount === 0 ? (
            <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-900/40 text-[11px] text-emerald-400/90 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
              <div>
                <div className="font-semibold text-emerald-300">Grammar is Valid {mode}</div>
                <div className="text-[10px] text-emerald-400/70">
                  {mode === 'LR0'
                    ? 'Deterministic parsing: no Shift/Reduce or Reduce/Reduce conflicts detected.'
                    : 'Deterministic table: every cell contains at most one production rule.'}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-900/40 text-[11px] text-amber-400/90 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <div>
                <div className="font-semibold text-amber-300">Non-{mode} Grammar</div>
                <div className="text-[10px] text-amber-400/70">
                  {mode === 'LR0'
                    ? `${lr0Conflicts.length} Shift/Reduce or Reduce/Reduce conflict(s) detected.`
                    : `${ll1Conflicts.length} non-deterministic table cell(s) detected.`}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default GrammarSidebar;
