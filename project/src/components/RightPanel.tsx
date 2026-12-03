import React from 'react';
import { Terminal, CheckCircle2, AlertCircle } from 'lucide-react';
import { ParseTreeCanvas } from './ParseTreeCanvas';
import type { SimulationStep } from '../engine/simulator';
import type { ParserMode } from '../types/parser';

interface RightPanelProps {
  mode: ParserMode;
  currentStep: SimulationStep;
  allSteps: SimulationStep[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  mode,
  currentStep,
  allSteps,
  currentStepIndex,
  onSelectStep,
}) => {
  // Action Badge Color Helper
  const getActionBadge = (type: SimulationStep['actionType']) => {
    switch (type) {
      case 'PREDICT':
        return 'bg-indigo-950/70 text-indigo-300 border-indigo-700/60';
      case 'MATCH':
        return 'bg-cyan-950/70 text-cyan-300 border-cyan-700/60';
      case 'SHIFT':
        return 'bg-blue-950/70 text-blue-300 border-blue-700/60';
      case 'REDUCE':
        return 'bg-amber-950/70 text-amber-300 border-amber-700/60';
      case 'ACCEPT':
        return 'bg-emerald-950/80 text-emerald-300 border-emerald-600';
      case 'ERROR':
        return 'bg-rose-950/80 text-rose-300 border-rose-600';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <aside className="w-full xl:w-[420px] bg-[#111827] flex flex-col min-h-[540px] xl:min-h-0 xl:h-full shrink-0 select-none overflow-hidden">
      {/* ================= TOP: SVG-BASED LIVE PARSE TREE CANVAS ================= */}
      <div className="flex-1 flex flex-col min-h-0 border-b border-[#1F2937]">
        <ParseTreeCanvas
          nodes={currentStep.treeNodes || []}
          edges={currentStep.treeEdges || []}
          mode={mode}
          status={currentStep.status}
          stepNumber={currentStep.stepNumber}
        />
      </div>

      {/* ================= BOTTOM: STEP-BY-STEP EXECUTION LOG BANNER ================= */}
      <div className="h-[280px] flex flex-col bg-[#0e1422] shrink-0">
        {/* Log Header */}
        <div className="h-9 px-3 border-b border-[#1F2937] flex items-center justify-between bg-[#111827]">
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Execution Log & Snapshots
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400 bg-[#0B0F19] px-2 py-0.5 rounded border border-[#1F2937]">
            {allSteps.length} Steps Recorded
          </span>
        </div>

        {/* Current Active Step Highlight Banner */}
        <div className="p-3 bg-gradient-to-r from-slate-900 to-[#111827] border-b border-[#1F2937]">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-cyan-400">
                STEP #{currentStep.stepNumber.toString().padStart(2, '0')}
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase font-semibold ${getActionBadge(
                  currentStep.actionType
                )}`}
              >
                {currentStep.actionType}
              </span>
              {currentStep.status === 'accepted' && (
                <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold font-mono">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" /> PASS
                </span>
              )}
              {currentStep.status === 'error' && (
                <span className="flex items-center gap-1 text-[10px] text-rose-400 font-bold font-mono">
                  <AlertCircle className="w-3 h-3 text-rose-400" /> FAIL
                </span>
              )}
            </div>
            {currentStep.ruleApplied && (
              <span className="text-[11px] font-mono text-slate-300 bg-[#0B0F19] px-2 py-0.5 rounded border border-[#1F2937]">
                {currentStep.ruleApplied}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            {currentStep.actionDescription}
          </p>
        </div>

        {/* Scrollable Step History Console */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 divide-y divide-[#1F2937]/50 font-mono text-xs">
          {allSteps.map((step, idx) => {
            const isSelected = idx === currentStepIndex;

            // Formatted stack preview string
            const stackPreview = Array.isArray(step.stack)
              ? step.stack
                  .map((item) => (typeof item === 'string' ? item : `${item.symbol || ''} ${item.state}`))
                  .join(', ')
              : '';

            return (
              <div
                key={step.stepNumber}
                onClick={() => onSelectStep(idx)}
                className={`p-2 rounded cursor-pointer transition-colors flex items-start gap-2 ${
                  isSelected
                    ? 'bg-cyan-950/40 border border-cyan-800/60 text-cyan-200'
                    : 'hover:bg-[#151f33] text-slate-400'
                }`}
              >
                <span className="text-[10px] text-slate-500 w-5 text-right shrink-0 mt-0.5">
                  {idx}
                </span>
                <span
                  className={`text-[9px] px-1 py-0.2 rounded border font-semibold uppercase shrink-0 mt-0.5 ${getActionBadge(
                    step.actionType
                  )}`}
                >
                  {step.actionType}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-[11px] text-slate-200">{step.actionDescription}</div>
                  <div className="text-[10px] text-slate-500 truncate">
                    Stack: [{stackPreview}] | Input: {step.inputTokens.map((t) => t.symbol).slice(step.currentIndex).join(' ')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
