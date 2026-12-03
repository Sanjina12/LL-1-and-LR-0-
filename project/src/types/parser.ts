import type { Production } from '../engine/grammar';
import type { LR0State, LR0Conflict } from '../engine/lr0';
import type { LL1Conflict } from '../engine/ll1';

export type ParserMode = 'LL1' | 'LR0';

export type DashboardView =
  | 'll1-grammar'
  | 'll1-table'
  | 'll1-stack'
  | 'll1-tree'
  | 'll1-overview'
  | 'lr0-grammar'
  | 'lr0-items'
  | 'lr0-table'
  | 'lr0-stack'
  | 'lr0-tree'
  | 'lr0-overview';

export interface GrammarPreset {
  id: string;
  name: string;
  mode: ParserMode;
  category: 'LL1' | 'LR0';
  description: string;
  grammar: string;
  defaultInput: string;
  sampleInputs: string[];
  isAmbiguous?: boolean;
}

export interface FirstFollowSet {
  symbol: string;
  first: string[];
  follow: string[];
  isNullable?: boolean;
}

export interface LL1Table {
  terminals: string[];
  nonTerminals: string[];
  table: Record<string, Record<string, string | null>>;
  rawTable?: Record<string, Record<string, Production[]>>;
}

export interface LR0ActionCell {
  type: 'shift' | 'reduce' | 'accept' | 'error' | 'conflict';
  target?: number;
  text: string;
}

export interface LR0Table {
  actionHeaders: string[]; // Terminals + $
  gotoHeaders: string[];   // Non-Terminals
  states: number[];
  action: Record<number, Record<string, LR0ActionCell | null>>;
  goto: Record<number, Record<string, number | null>>;
}

export interface ParseTreeNode {
  id: string;
  name: string;
  isTerminal?: boolean;
  status?: 'active' | 'completed' | 'reduced' | 'pending';
  children?: ParseTreeNode[];
}

export interface ParseStep {
  stepNumber: number;
  actionType: 'PREDICT' | 'MATCH' | 'SHIFT' | 'REDUCE' | 'ACCEPT' | 'ERROR';
  actionDescription: string;
  ruleApplied?: string;
  stack: string[];
  inputRemaining: string;
  lookahead: string;
  inputIndex: number;
  highlightedCell?: {
    row: string | number;
    col: string;
  };
  tree: ParseTreeNode;
}

export interface SimulationState {
  mode: ParserMode;
  selectedPresetId: string;
  grammarText: string;
  inputString: string;
  currentStepIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  firstFollowSets: FirstFollowSet[];
  ll1Table: LL1Table;
  lr0Table: LR0Table;
  lr0States?: LR0State[];
  ll1Conflicts?: LL1Conflict[];
  lr0Conflicts?: LR0Conflict[];
  steps: ParseStep[];
  activeSidebarTab: 'first' | 'follow' | 'sets' | 'states';
}
