import React, { useState } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Layers, 
  Cpu, 
  Sliders, 
  Sparkles,
  BookOpen,
  Scale,
  Info
} from 'lucide-react';
import type { ParserMode, GrammarPreset } from '../types/parser';

interface NavbarProps {
  mode: ParserMode;
  onModeChange: (mode: ParserMode) => void;
  presets: GrammarPreset[];
  selectedPresetId: string;
  onPresetChange: (presetId: string) => void;
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  onPlayToggle: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  ll1TotalSteps?: number;
  lr0TotalSteps?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  mode,
  onModeChange,
  presets,
  selectedPresetId,
  onPresetChange,
  currentStep,
  totalSteps,
  isPlaying,
  onPlayToggle,
  onStepForward,
  onStepBack,
  onReset,
  playbackSpeed,
  onSpeedChange,
  ll1TotalSteps = 0,
  lr0TotalSteps = 0,
}) => {
  const [showComparisonTooltip, setShowComparisonTooltip] = useState(false);

  return (
    <header className="h-14 border-b border-[#1F2937] bg-[#111827]/90 backdrop-blur-md px-4 flex items-center justify-between z-30 shrink-0">
      {/* Left: Logo & Branding */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#06B6D4] to-[#6366F1] p-[1px] shadow-sm shadow-cyan-500/20">
          <div className="w-full h-full bg-[#0B0F19] rounded-[7px] flex items-center justify-center text-[#06B6D4]">
            <Cpu className="w-4 h-4 animate-pulse" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-tight text-white text-sm font-mono flex items-center gap-1.5">
              SYNTAXIS
              <span className="text-[10px] font-semibold text-cyan-400 bg-cyan-950/70 border border-cyan-800/60 px-1.5 py-0.5 rounded tracking-normal">
                v2.4
              </span>
            </span>
          </div>
          <p className="text-[10px] text-slate-400 hidden sm:block">Compiler Parsing Simulator</p>
        </div>
      </div>

      {/* Center: Mode Toggle Pill, Presets & Quick Compare Badge */}
      <div className="flex items-center gap-2.5">
        {/* Mode Switcher */}
        <div className="flex items-center bg-[#0B0F19] p-1 rounded-lg border border-[#1F2937]">
          <button
            onClick={() => onModeChange('LL1')}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
              mode === 'LL1'
                ? 'bg-gradient-to-r from-cyan-500/20 to-cyan-500/10 text-cyan-400 border border-cyan-500/40 shadow-xs shadow-cyan-500/20 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>LL(1) Top-Down</span>
          </button>
          <button
            onClick={() => onModeChange('LR0')}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
              mode === 'LR0'
                ? 'bg-gradient-to-r from-indigo-500/20 to-indigo-500/10 text-indigo-400 border border-indigo-500/40 shadow-xs shadow-indigo-500/20 font-bold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>LR(0) Bottom-Up</span>
          </button>
        </div>

        {/* Presets Selector */}
        <div className="relative flex items-center">
          <BookOpen className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <select
            value={selectedPresetId}
            onChange={(e) => onPresetChange(e.target.value)}
            className="pl-8 pr-6 py-1.5 bg-[#0B0F19] text-xs text-slate-200 border border-[#1F2937] rounded-lg focus:outline-none focus:border-cyan-500/60 cursor-pointer appearance-none hover:border-slate-700 transition-colors"
          >
            {presets
              .filter((p) => p.mode === mode)
              .map((p) => (
                <option key={p.id} value={p.id} className="bg-[#111827] text-slate-200">
                  {p.name} {p.isAmbiguous ? '⚠️ (Ambiguous)' : ''}
                </option>
              ))}
          </select>
        </div>

        {/* Quick Compare LL(1) vs LR(0) Stats Badge */}
        <div className="relative hidden xl:flex items-center">
          <div
            onMouseEnter={() => setShowComparisonTooltip(true)}
            onMouseLeave={() => setShowComparisonTooltip(false)}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-[#0B0F19] hover:bg-[#151f33] border border-[#1F2937] rounded-lg text-xs font-mono text-slate-300 cursor-help transition-colors shadow-xs"
          >
            <Scale className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[10px] text-slate-500 uppercase font-sans font-bold">Compare:</span>
            <span className="text-cyan-400 font-bold">LL(1) {ll1TotalSteps}s</span>
            <span className="text-slate-600">vs</span>
            <span className="text-indigo-400 font-bold">LR(0) {lr0TotalSteps}s</span>
          </div>

          {/* Educational Comparison Tooltip */}
          {showComparisonTooltip && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-72 p-3 bg-slate-900/95 backdrop-blur-md border border-cyan-500/50 rounded-xl shadow-2xl z-50 text-[11px] font-sans text-slate-200 leading-relaxed pointer-events-none animate-slide-in-top">
              <div className="flex items-center gap-1.5 font-bold text-white mb-1.5 pb-1 border-b border-slate-800">
                <Info className="w-3.5 h-3.5 text-cyan-400" />
                Parsing Strategy Comparison
              </div>
              <div className="space-y-1.5">
                <div>
                  <span className="font-mono font-bold text-cyan-400">LL(1) Top-Down:</span> Takes{' '}
                  <span className="font-bold text-white">{ll1TotalSteps}</span> steps. Predicts productions from Start Symbol down to terminals using FIRST/FOLLOW sets.
                </div>
                <div>
                  <span className="font-mono font-bold text-indigo-400">LR(0) Bottom-Up:</span> Takes{' '}
                  <span className="font-bold text-white">{lr0TotalSteps}</span> steps. Shifts input tokens onto stack and reduces handles back to Start Symbol via DFA states.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Step Counter & Playback Controls */}
      <div className="flex items-center gap-3">
        {/* Step Counter Badge */}
        <div className="text-[11px] font-mono bg-[#0B0F19] px-2.5 py-1 rounded-md border border-[#1F2937] text-slate-300 flex items-center gap-1.5 shadow-inner">
          <span className="text-slate-500">STEP</span>
          <span className="text-cyan-400 font-bold">{currentStep}</span>
          <span className="text-slate-600">/</span>
          <span className="text-slate-400">{totalSteps > 0 ? totalSteps - 1 : 0}</span>
        </div>

        {/* Playback Button Group */}
        <div className="flex items-center bg-[#0B0F19] rounded-lg border border-[#1F2937] p-0.5 shadow-sm">
          <button
            onClick={onReset}
            title="Reset to initial state (Step 0)"
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-[#1F2937] rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onStepBack}
            disabled={currentStep <= 0}
            title="Step backward"
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-[#1F2937] rounded disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onPlayToggle}
            title={isPlaying ? 'Pause simulation' : 'Play simulation'}
            className={`p-1.5 rounded transition-all cursor-pointer ${
              isPlaying
                ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                : 'bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
          <button
            onClick={onStepForward}
            disabled={currentStep >= totalSteps - 1}
            title="Step forward"
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-[#1F2937] rounded disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Speed Slider */}
        <div className="hidden lg:flex items-center gap-2 bg-[#0B0F19] px-2.5 py-1 rounded-lg border border-[#1F2937] shadow-inner">
          <Sliders className="w-3 h-3 text-slate-500" />
          <input
            type="range"
            min="200"
            max="1800"
            step="100"
            value={2000 - playbackSpeed}
            onChange={(e) => onSpeedChange(2000 - Number(e.target.value))}
            title={`Speed: ${((2000 - playbackSpeed) / 1000).toFixed(1)}s delay`}
            className="w-16 h-1 accent-cyan-400 cursor-pointer bg-slate-700 rounded-lg appearance-none"
          />
          <span className="text-[10px] font-mono text-slate-400 w-7">
            {playbackSpeed <= 500 ? '2.0x' : playbackSpeed <= 1000 ? '1.0x' : '0.5x'}
          </span>
        </div>
      </div>
    </header>
  );
};
