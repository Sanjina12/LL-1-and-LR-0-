import React from 'react';
import { CenterPanel } from '../CenterPanel';
import { RightPanel } from '../RightPanel';
import type { ParserMode, LL1Table, LR0Table } from '../../types/parser';
import type { SimulationStep, SimulatorToken } from '../../engine/simulator';

interface SplitOverviewStageViewProps {
  mode: ParserMode;
  currentStep: SimulationStep;
  inputTokens: SimulatorToken[];
  ll1Table: LL1Table;
  lr0Table: LR0Table;
  nonTerminals: string[];
  terminals: string[];
  allSteps: SimulationStep[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export const SplitOverviewStageView: React.FC<SplitOverviewStageViewProps> = ({
  mode,
  currentStep,
  inputTokens,
  ll1Table,
  lr0Table,
  nonTerminals,
  terminals,
  allSteps,
  currentStepIndex,
  onSelectStep,
}) => {
  return (
    <div className="flex-1 flex flex-col xl:flex-row min-h-0 overflow-y-auto xl:overflow-hidden">
      {/* Center Panel: Tape, Stack & Interactive Table */}
      <CenterPanel
        mode={mode}
        currentStep={currentStep}
        inputTokens={inputTokens}
        ll1Table={ll1Table}
        lr0Table={lr0Table}
        nonTerminals={nonTerminals}
        terminals={terminals}
      />

      {/* Right Panel: Live Parse Tree Canvas & Execution Log */}
      <RightPanel
        mode={mode}
        currentStep={currentStep}
        allSteps={allSteps}
        currentStepIndex={currentStepIndex}
        onSelectStep={onSelectStep}
      />
    </div>
  );
};
