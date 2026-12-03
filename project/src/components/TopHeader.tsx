import React from 'react';
import { 
  Cpu, 
  Sliders, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Edit3, 
  Wand2,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import type { ParserMode } from '../types/parser';
import { PRESET_GRAMMARS } from '../data/presets';

interface TopHeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  mode: ParserMode;
  onModeChange: (mode: ParserMode) => void;
  selectedPresetId: string;
  onPresetChange: (presetId: string) => void;
  inputString: string;
  onInputChange: (val: string) => void;
  onCompile: () => void;
  isCompiling: boolean;
  onOpenGrammarModal: () => void;
  isCustomEdited: boolean;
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

export const TopHeader: React.FC<TopHeaderProps> = ({
  isSidebarOpen,
  onToggleSidebar,
  mode,
  onModeChange,
  selectedPresetId,
  onPresetChange,
  inputString,
  onInputChange,
  onCompile,
  isCompiling,
  onOpenGrammarModal,
  isCustomEdited,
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
  const ll1Presets = PRESET_GRAMMARS.filter((p) => p.category === 'LL1');
  const lr0Presets = PRESET_GRAMMARS.filter((p) => p.category === 'LR0');

  return (
    <header className="min-h-14 border-b border-[#1E293B] bg-[#0A0E18] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 z-30 shrink-0 select-none shadow-md">
      {/* Left: Sidebar Toggle + Project Branding */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={isSidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}
          aria-label={isSidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}
          className="p-2 rounded-lg bg-[#111827] hover:bg-slate-800 border border-[#1E293B] text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer shrink-0"
        >
          {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
        </button>

        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#06B6D4] via-[#3B82F6] to-[#818CF8] p-[1px] shadow-sm shadow-cyan-500/20 shrink-0">
          <div className="w-full h-full bg-[#0D1322] rounded-[11px] flex items-center justify-center text-[#06B6D4]">
            <Cpu className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-bold tracking-tight text-white text-xs sm:text-sm font-sans flex items-center gap-2">
              <span className="truncate max-w-[180px] sm:max-w-none">LL(1) & LR(0) Parsing Visualizer</span>
              <span className="hidden sm:inline-flex text-[10px] font-mono font-semibold text-cyan-400 bg-cyan-950/70 border border-cyan-800/60 px-1.5 py-0.5 rounded tracking-normal">
                Studio v3.0
              </span>
            </h1>
          </div>
          <p className="hidden sm:block text-[11px] text-slate-400 font-sans">
            Interactive Syntax Analysis Simulator
          </p>
        </div>
      </div>

      {/* Middle: Active Technique Selector & Comparison Stats */}
      <div className="hidden md:flex items-center gap-3">
        <div className="flex items-center bg-[#111827] border border-[#1E293B] rounded-lg p-0.5 shadow-inner">
          <button
            onClick={() => onModeChange('LL1')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              mode === 'LL1'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            LL(1) Top-Down
          </button>
          <button
            onClick={() => onModeChange('LR0')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              mode === 'LR0'
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            LR(0) Bottom-Up
          </button>
        </div>

        {ll1TotalSteps > 0 && lr0TotalSteps > 0 && (
          <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-[11px] font-mono text-emerald-300">
            <span className="text-emerald-500 font-semibold">Compare:</span>
            <span>LL(1): {ll1TotalSteps} steps</span>
            <span className="text-emerald-700">|</span>
            <span>LR(0): {lr0TotalSteps} steps</span>
          </div>
        )}
      </div>

      {/* Right Side: Grammar & Input Config Bar + Playback Controls */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Preset Selector Dropdown */}
        <div className="flex items-center gap-1.5 bg-[#111827] border border-[#1E293B] rounded-lg p-1 shadow-inner">
          <select
            value={selectedPresetId}
            onChange={(e) => onPresetChange(e.target.value)}
            className="bg-transparent text-xs text-slate-200 px-1.5 sm:px-2 py-1 font-sans focus:outline-none cursor-pointer max-w-[140px] sm:max-w-[200px] truncate"
          >
            <option value="custom" className="bg-[#0D1322] text-amber-300 font-medium">
              ✍️ Custom / Write Your Own Grammar
            </option>
            <optgroup label="─── Category A: LL(1) Simple Grammars ───" className="bg-[#0D1322] text-cyan-400 font-semibold">
              {ll1Presets.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#0D1322] text-slate-200 font-normal">
                  {p.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="─── Category B: LR(0) Valid Grammars ───" className="bg-[#0D1322] text-indigo-400 font-semibold">
              {lr0Presets.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#0D1322] text-slate-200 font-normal">
                  {p.name}
                </option>
              ))}
            </optgroup>
          </select>

          {isCustomEdited && (
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-600/80 text-amber-300 shrink-0 font-bold">
              Edited
            </span>
          )}

          {/* Edit Grammar Drawer Trigger Button */}
          <button
            onClick={onOpenGrammarModal}
            title="Open Grammar & Input Editor"
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700 font-medium"
          >
            <Edit3 className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Edit Grammar</span>
          </button>
        </div>

        {/* Quick Input String Field */}
        <div className="hidden md:flex items-center bg-[#111827] border border-[#1E293B] rounded-lg px-2.5 py-1 w-36 xl:w-48 shadow-inner">
          <input
            type="text"
            value={inputString}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder="Tokens e.g. id + id"
            className="w-full bg-transparent text-xs font-mono text-cyan-200 placeholder:text-slate-600 focus:outline-none"
          />
        </div>

        {/* Primary Compile & Run Button */}
        <button
          onClick={onCompile}
          disabled={isCompiling}
          title="Compile Grammar & Build Parser Tables"
          className="px-2.5 sm:px-3.5 py-1.5 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-cyan-500/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
        >
          {isCompiling ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span className="hidden sm:inline">Compiling...</span>
            </>
          ) : (
            <>
              <Wand2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Compile & Run</span>
              <span className="sm:hidden">Run</span>
            </>
          )}
        </button>

        {/* Playback Controls Group (visible across viewports, wraps cleanly) */}
        <div className="flex items-center gap-1.5 sm:gap-2 sm:pl-2 sm:border-l border-[#1E293B]">
          {/* Step Counter Badge */}
          <div className="hidden sm:flex text-[11px] font-mono bg-[#111827] px-2.5 py-1 rounded-md border border-[#1E293B] text-slate-300 items-center gap-1.5 shadow-inner">
            <span className="text-slate-500">STEP</span>
            <span className="text-cyan-400 font-bold">{currentStep}</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400">{totalSteps > 0 ? totalSteps - 1 : 0}</span>
          </div>

          <div className="flex items-center bg-[#111827] rounded-lg border border-[#1E293B] p-0.5 shadow-sm">
            <button
              onClick={onReset}
              title="Reset to Step 0"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onStepBack}
              disabled={currentStep <= 0}
              title="Step backward"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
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
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Speed Slider */}
          <div className="hidden lg:flex items-center gap-2 bg-[#111827] px-2 py-1 rounded-lg border border-[#1E293B]">
            <Sliders className="w-3 h-3 text-slate-500" />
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
            <span className="text-[10px] font-mono text-slate-400 w-6">
              {playbackSpeed <= 500 ? '2x' : playbackSpeed <= 1000 ? '1x' : '.5x'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
