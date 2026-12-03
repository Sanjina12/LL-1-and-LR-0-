import React from 'react';
import { 
  GitBranch, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Sliders 
} from 'lucide-react';
import { ParseTreeCanvas } from '../ParseTreeCanvas';
import type { SimulationStep } from '../../engine/simulator';
import type { ParserMode } from '../../types/parser';

interface ParseTreeStageViewProps {
  mode: ParserMode;
  currentStep: SimulationStep;
  totalSteps: number;
  isPlaying: boolean;
  onPlayToggle: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
}

export const ParseTreeStageView: React.FC<ParseTreeStageViewProps> = ({
  mode,
  currentStep,
  totalSteps,
  isPlaying,
  onPlayToggle,
  onStepForward,
  onStepBack,
  onReset,
  playbackSpeed,
  onSpeedChange,
}) => {
  return (
    <div className="flex-1 flex flex-col bg-[#0B0F19] overflow-hidden select-none">
      {/* Top Banner & Tree Controls */}
      <div className="p-3.5 px-4 sm:px-6 border-b border-[#1E293B] bg-[#0E1424] flex flex-wrap items-center justify-between gap-3 z-10 shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-800 flex items-center justify-center text-cyan-400">
            <GitBranch className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-white flex items-center gap-2">
              Spacious Interactive Parse Tree Canvas
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.2 rounded border border-cyan-800">
                {mode === 'LL1' ? 'Top-Down Expansion' : 'Bottom-Up Reduction'}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Drag to pan • Scroll to zoom • Watch tree construct progressively
            </p>
          </div>
        </div>

        {/* Scrubbing & Playback Bar */}
        <div className="flex items-center gap-3">
          <div className="text-xs font-mono bg-[#111827] px-3 py-1 rounded-lg border border-[#1E293B] text-slate-300 flex items-center gap-2">
            <span className="text-slate-500">STEP</span>
            <span className="text-cyan-400 font-bold">{currentStep.stepNumber}</span>
            <span className="text-slate-600">/</span>
            <span className="text-slate-400">{totalSteps > 0 ? totalSteps - 1 : 0}</span>
          </div>

          <div className="flex items-center bg-[#111827] rounded-lg border border-[#1E293B] p-0.5">
            <button
              onClick={onReset}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onStepBack}
              disabled={currentStep.stepNumber <= 0}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onPlayToggle}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                isPlaying ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            </button>
            <button
              onClick={onStepForward}
              disabled={currentStep.stepNumber >= totalSteps - 1}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Speed Slider */}
          <div className="hidden sm:flex items-center gap-1.5 bg-[#111827] px-2 py-1 rounded-lg border border-[#1E293B]">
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
          </div>
        </div>
      </div>

      {/* Full-view ParseTreeCanvas */}
      <div className="flex-1 relative min-h-0">
        <ParseTreeCanvas
          nodes={currentStep.treeNodes || []}
          edges={currentStep.treeEdges || []}
          mode={mode}
          status={currentStep.status}
          stepNumber={currentStep.stepNumber}
        />
      </div>
    </div>
  );
};
