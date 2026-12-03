import React from 'react';
import { 
  Terminal, 
  Layers, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Sliders, 
  CheckCircle2, 
  AlertCircle,
  Sparkles
} from 'lucide-react';
import type { SimulationStep, SimulatorToken } from '../../engine/simulator';
import type { ParserMode } from '../../types/parser';

interface StackTapeStageViewProps {
  mode: ParserMode;
  currentStep: SimulationStep;
  inputTokens: SimulatorToken[];
  nonTerminals: string[];
  terminals: string[];
  isPlaying: boolean;
  onPlayToggle: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  totalSteps: number;
}

export const StackTapeStageView: React.FC<StackTapeStageViewProps> = ({
  mode,
  currentStep,
  inputTokens,
  nonTerminals,
  terminals,
  isPlaying,
  onPlayToggle,
  onStepForward,
  onStepBack,
  onReset,
  playbackSpeed,
  onSpeedChange,
  totalSteps,
}) => {
  const currentLookahead = inputTokens[currentStep.currentIndex]?.symbol || '$';

  const isNonTerminal = (sym: string) => nonTerminals.includes(sym);
  const isTerminal = (sym: string) => terminals.includes(sym);

  const renderStackSymbolBadge = (symbol: string) => {
    if (symbol === '$') {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-mono text-slate-500 bg-slate-900 border border-slate-800">
          $
        </span>
      );
    }
    if (isNonTerminal(symbol)) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-700/60 shadow-xs">
          {symbol}
        </span>
      );
    }
    if (isTerminal(symbol)) {
      return (
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-700/60 shadow-xs">
          {symbol}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold text-indigo-300 bg-indigo-950/80 border border-indigo-700/60">
        {symbol}
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col p-4 sm:p-6 space-y-5 sm:space-y-6 bg-[#0B0F19] overflow-y-auto select-none">
      {/* Top Banner & Action Banner */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 to-[#111827] border border-[#1E293B] shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            {mode === 'LL1' ? 'LL(1) Predictive Stack & Input Tape Engine' : 'LR(0) Shift-Reduce Stack & Input Tape Engine'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Step-by-step state visualization with lookahead token pointer and stack frame transitions
          </p>
        </div>

        {/* Playback Controls Toolbar */}
        <div className="flex items-center gap-3">
          <div className="text-xs font-mono bg-[#0B0F19] px-3 py-1 rounded-lg border border-[#1E293B] text-slate-300 flex items-center gap-2">
            <span className="text-slate-500">STEP</span>
            <span className="text-cyan-400 font-bold">{currentStep.stepNumber}</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400">{totalSteps > 0 ? totalSteps - 1 : 0}</span>
          </div>

          <div className="flex items-center bg-[#0B0F19] rounded-lg border border-[#1E293B] p-1 shadow-sm">
            <button
              onClick={onReset}
              title="Reset"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onStepBack}
              disabled={currentStep.stepNumber <= 0}
              title="Step Back"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={onPlayToggle}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                isPlaying ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            </button>
            <button
              onClick={onStepForward}
              disabled={currentStep.stepNumber >= totalSteps - 1}
              title="Step Forward"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Speed Slider */}
          <div className="hidden sm:flex items-center gap-1.5 bg-[#111827] px-2 py-1 rounded-lg border border-[#1E293B]">
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="range"
              min="200"
              max="1800"
              step="100"
              value={2000 - playbackSpeed}
              onChange={(e) => onSpeedChange(2000 - Number(e.target.value))}
              title={`Speed: ${((2000 - playbackSpeed) / 1000).toFixed(1)}s delay`}
              className="w-14 h-1 accent-cyan-400 cursor-pointer bg-slate-700 rounded-lg appearance-none"
            />
          </div>
        </div>
      </div>

      {/* Tactile Keycap Input Tape */}
      <div className="p-5 rounded-2xl bg-[#111827] border border-[#1E293B] shadow-md flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Input Buffer Tape
            </span>
          </div>
          <div className="text-xs font-mono text-slate-300 bg-[#0B0F19] px-3 py-1 rounded-full border border-[#1E293B] flex items-center gap-2 shadow-inner">
            <span className="text-slate-500">Active Lookahead:</span>
            <span className="text-cyan-400 font-bold">"{currentLookahead}"</span>
          </div>
        </div>

        {/* Tactile 3D Keycap Token Blocks */}
        <div className="overflow-x-auto py-3">
          <div className="flex items-center gap-3 px-2 min-w-fit">
            {inputTokens.map((token, index) => {
              const isConsumed = index < currentStep.currentIndex;
              const isCurrent = index === currentStep.currentIndex;

              return (
                <div key={index} className="flex flex-col items-center">
                  {/* Bouncing pointer */}
                  <div className="h-6 flex items-center justify-center mb-1">
                    {isCurrent ? (
                      <div className="flex flex-col items-center animate-bounce-down">
                        <span className="text-[9px] font-black text-cyan-300 font-mono tracking-tighter bg-cyan-950 px-1.5 py-0.2 rounded border border-cyan-500/80 shadow-sm">
                          LOOKAHEAD
                        </span>
                        <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-cyan-400 mt-0.5" />
                      </div>
                    ) : (
                      <div className="h-6" />
                    )}
                  </div>

                  <div
                    className={`min-w-[56px] h-14 px-3 flex items-center justify-center font-mono text-sm select-none transition-all duration-200 ${
                      isCurrent
                        ? 'keycap-active text-cyan-100 font-bold scale-105'
                        : isConsumed
                        ? 'keycap-consumed text-slate-600 line-through'
                        : 'keycap-block text-slate-100 font-semibold'
                    }`}
                  >
                    {token.symbol}
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 mt-2 font-medium">[{index}]</span>
                </div>
              );
            })}

            {/* EOF $ */}
            <div className="flex flex-col items-center">
              <div className="h-6 flex items-center justify-center mb-1">
                {currentStep.currentIndex >= inputTokens.length ? (
                  <div className="flex flex-col items-center animate-bounce-down">
                    <span className="text-[9px] font-black text-cyan-300 font-mono tracking-tighter bg-cyan-950 px-1.5 py-0.2 rounded border border-cyan-500/80 shadow-sm">
                      EOF
                    </span>
                    <span className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-cyan-400 mt-0.5" />
                  </div>
                ) : (
                  <div className="h-6" />
                )}
              </div>
              <div
                className={`min-w-[48px] h-14 px-3 flex items-center justify-center font-mono text-sm select-none transition-all duration-200 ${
                  currentStep.currentIndex >= inputTokens.length
                    ? 'keycap-active text-cyan-300 font-bold'
                    : 'keycap-block text-slate-500'
                }`}
              >
                $
              </div>
              <span className="text-[10px] font-mono text-slate-500 mt-2">EOF</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Split: Animated Stack on Left, Active Action Card on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Animated Stack */}
        <div className="lg:col-span-1 p-5 rounded-2xl bg-[#111827] border border-[#1E293B] shadow-md flex flex-col">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#1E293B]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              Stack State ({currentStep.stack.length})
            </span>
            <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
              Top Pointer
            </span>
          </div>

          <div className="flex-1 flex flex-col-reverse gap-2 overflow-y-auto max-h-[360px] p-2 rounded-xl bg-[#0B0F19] border border-[#1E293B]/70 shadow-inner">
            {currentStep.stack.map((item, idx) => {
              const isTop = idx === currentStep.stack.length - 1;

              if (typeof item === 'string') {
                return (
                  <div
                    key={idx}
                    className={`px-3 py-2 rounded-lg font-mono text-xs flex items-center justify-between border transition-all ${
                      isTop
                        ? 'animate-slide-in-top animate-pulse-glow bg-cyan-950/70 border-cyan-400 text-cyan-100 font-bold shadow-md'
                        : 'bg-[#111827] border-[#1E293B] text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {renderStackSymbolBadge(item)}
                      <span className="text-[11px] text-slate-400 font-sans">
                        {isNonTerminal(item) ? 'Non-Terminal' : item === '$' ? 'Bottom Marker' : 'Terminal'}
                      </span>
                    </div>
                    {isTop ? (
                      <span className="text-[9px] bg-cyan-400 text-slate-950 px-1.5 py-0.5 rounded font-sans font-bold">
                        TOP
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-600 font-mono">#{idx}</span>
                    )}
                  </div>
                );
              }

              // LR(0) object
              const isBottom = item.symbol === '$' && item.state === 0;

              return (
                <div
                  key={idx}
                  className={`px-3 py-2 rounded-lg font-mono text-xs flex items-center justify-between border transition-all ${
                    isTop
                      ? 'animate-slide-in-top animate-pulse-glow bg-indigo-950/70 border-cyan-400 text-cyan-100 font-bold shadow-md'
                      : isBottom
                      ? 'bg-slate-900 border-slate-800 text-slate-500'
                      : 'bg-[#111827] border-[#1E293B] text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {item.symbol && renderStackSymbolBadge(item.symbol)}
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-amber-300 bg-amber-950/80 border border-amber-700/60">
                      State {item.state}
                    </span>
                  </div>
                  {isTop ? (
                    <span className="text-[9px] bg-cyan-400 text-slate-950 px-1.5 py-0.5 rounded font-sans font-bold">
                      TOP
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-600 font-mono">#{idx}</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-center text-[10px] text-slate-500 font-mono pt-2">
            Bottom of Stack ($)
          </div>
        </div>

        {/* Active Action Banner & Diagnostic Card */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#111827] border border-[#1E293B] shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#1E293B]">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Current Execution Step #{currentStep.stepNumber}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase ${
                currentStep.actionType === 'ACCEPT'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-500'
                  : currentStep.actionType === 'ERROR'
                  ? 'bg-rose-950 text-rose-300 border border-rose-500'
                  : 'bg-cyan-950 text-cyan-300 border border-cyan-600'
              }`}>
                {currentStep.actionType}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0F19] border border-[#1E293B] space-y-2">
              <div className="text-xs font-mono text-cyan-400 font-bold">
                Rule / Action: {currentStep.ruleApplied || 'N/A'}
              </div>
              <p className="text-xs text-slate-300 font-sans leading-relaxed">
                {currentStep.actionDescription}
              </p>
            </div>
          </div>

          {/* Status Note */}
          <div className="mt-4 pt-3 border-t border-[#1E293B]">
            {currentStep.status === 'accepted' ? (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/80 text-xs text-emerald-200 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold">Parsing Completed Successfully!</div>
                  <div className="text-[11px] text-emerald-300/80">Input string belongs to the language.</div>
                </div>
              </div>
            ) : currentStep.status === 'error' ? (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/80 text-xs text-rose-200 flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                <div>
                  <div className="font-bold">Syntax Error Encountered</div>
                  <div className="text-[11px] text-rose-300/80">Input string rejected by grammar rules.</div>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Parser active. Click Step Forward or Play to observe stack and tape state transitions.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
