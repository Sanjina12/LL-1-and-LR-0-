import { useState, useEffect, useCallback } from 'react';
import { TopHeader } from './components/TopHeader';
import { NavigationSidebar } from './components/NavigationSidebar';
import { GrammarModal } from './components/GrammarModal';

// Stage Views
import { GrammarFirstFollowView } from './components/stages/GrammarFirstFollowView';
import { LR0CanonicalItemsView } from './components/stages/LR0CanonicalItemsView';
import { TableStageView } from './components/stages/TableStageView';
import { StackTapeStageView } from './components/stages/StackTapeStageView';
import { ParseTreeStageView } from './components/stages/ParseTreeStageView';
import { SplitOverviewStageView } from './components/stages/SplitOverviewStageView';

import type { ParserMode, DashboardView, LL1Table, LR0Table, FirstFollowSet } from './types/parser';
import { PRESET_GRAMMARS } from './data/presets';
import { parseGrammar, type Grammar } from './engine/grammar';
import { buildLL1ParsingTable, type LL1Conflict } from './engine/ll1';
import { buildLR0Table, type LR0State, type LR0Conflict } from './engine/lr0';
import {
  generateLL1Simulation,
  generateLR0Simulation,
  type SimulationStep,
} from './engine/simulator';
import { ChevronRight, ArrowLeft, ArrowRight } from 'lucide-react';

export function App() {
  const [mode, setMode] = useState<ParserMode>('LL1');
  const [activeView, setActiveView] = useState<DashboardView>('ll1-overview');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('ll1-basic-addition');
  const [isCustomEdited, setIsCustomEdited] = useState<boolean>(false);
  const [isGrammarModalOpen, setIsGrammarModalOpen] = useState<boolean>(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  // Active grammar text & input string
  const initialPreset = PRESET_GRAMMARS[0];
  const [grammarText, setGrammarText] = useState<string>(initialPreset.grammar);
  const [inputString, setInputString] = useState<string>(initialPreset.defaultInput);
  const [isCompiling, setIsCompiling] = useState<boolean>(false);

  // Playback state
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1000); // ms per step

  // Compiled LL(1) dynamic engine state
  const [compiledLL1Data, setCompiledLL1Data] = useState<{
    parsedGrammar: Grammar;
    firstFollowSets: FirstFollowSet[];
    ll1Table: LL1Table;
    steps: SimulationStep[];
    conflicts: LL1Conflict[];
    isLL1: boolean;
  }>(() => {
    const parsed = parseGrammar(initialPreset.grammar);
    const analysis = buildLL1ParsingTable(parsed);

    const firstFollowSets: FirstFollowSet[] = parsed.nonTerminals.map((nt) => ({
      symbol: nt,
      first: Array.from(analysis.firstSets.get(nt) || []),
      follow: Array.from(analysis.followSets.get(nt) || []),
      isNullable: analysis.nullableNonTerminals.has(nt),
    }));

    const formattedTable: Record<string, Record<string, string | null>> = {};
    for (const nt of parsed.nonTerminals) {
      formattedTable[nt] = {};
      for (const term of analysis.terminalsWithEOF) {
        const prods = analysis.table[nt]?.[term] || [];
        formattedTable[nt][term] = prods.length === 0 ? null : prods.map((p) => p.body.join(' ')).join(' | ');
      }
    }

    const steps = generateLL1Simulation(parsed, analysis, initialPreset.defaultInput);

    return {
      parsedGrammar: parsed,
      firstFollowSets,
      ll1Table: {
        terminals: analysis.terminalsWithEOF,
        nonTerminals: parsed.nonTerminals,
        table: formattedTable,
        rawTable: analysis.table,
      },
      steps,
      conflicts: analysis.conflicts,
      isLL1: analysis.isLL1,
    };
  });

  // Compiled LR(0) dynamic engine state
  const [compiledLR0Data, setCompiledLR0Data] = useState<{
    parsedGrammar: Grammar;
    firstFollowSets: FirstFollowSet[];
    lr0Table: LR0Table;
    states: LR0State[];
    augStartSymbol: string;
    steps: SimulationStep[];
    conflicts: LR0Conflict[];
    isLR0: boolean;
  }>(() => {
    const lrPreset = PRESET_GRAMMARS.find((p) => p.category === 'LR0') || PRESET_GRAMMARS[6];
    const parsed = parseGrammar(lrPreset.grammar);
    const lrAnalysis = buildLR0Table(parsed);
    const steps = generateLR0Simulation(parsed, lrAnalysis, lrPreset.defaultInput);

    return {
      parsedGrammar: parsed,
      firstFollowSets: [],
      lr0Table: lrAnalysis.uiTable,
      states: lrAnalysis.states,
      augStartSymbol: lrAnalysis.augmentedGrammar.startSymbol,
      steps,
      conflicts: lrAnalysis.conflicts,
      isLR0: lrAnalysis.isLR0,
    };
  });

  // Re-compile grammar using engine based on current mode
  const executeCompilation = useCallback((text: string, input: string, currentMode: ParserMode) => {
    setIsCompiling(true);
    setIsPlaying(false);

    try {
      const parsed = parseGrammar(text);

      if (currentMode === 'LL1') {
        const analysis = buildLL1ParsingTable(parsed);

        const firstFollowSets: FirstFollowSet[] = parsed.nonTerminals.map((nt) => ({
          symbol: nt,
          first: Array.from(analysis.firstSets.get(nt) || []),
          follow: Array.from(analysis.followSets.get(nt) || []),
          isNullable: analysis.nullableNonTerminals.has(nt),
        }));

        const formattedTable: Record<string, Record<string, string | null>> = {};
        for (const nt of parsed.nonTerminals) {
          formattedTable[nt] = {};
          for (const term of analysis.terminalsWithEOF) {
            const prods = analysis.table[nt]?.[term] || [];
            formattedTable[nt][term] = prods.length === 0 ? null : prods.map((p) => p.body.join(' ')).join(' | ');
          }
        }

        const steps = generateLL1Simulation(parsed, analysis, input);

        setCompiledLL1Data({
          parsedGrammar: parsed,
          firstFollowSets,
          ll1Table: {
            terminals: analysis.terminalsWithEOF,
            nonTerminals: parsed.nonTerminals,
            table: formattedTable,
            rawTable: analysis.table,
          },
          steps,
          conflicts: analysis.conflicts,
          isLL1: analysis.isLL1,
        });
      } else {
        // Mode is LR(0)
        const lrAnalysis = buildLR0Table(parsed);
        const steps = generateLR0Simulation(parsed, lrAnalysis, input);

        setCompiledLR0Data({
          parsedGrammar: parsed,
          firstFollowSets: [],
          lr0Table: lrAnalysis.uiTable,
          states: lrAnalysis.states,
          augStartSymbol: lrAnalysis.augmentedGrammar.startSymbol,
          steps,
          conflicts: lrAnalysis.conflicts,
          isLR0: lrAnalysis.isLR0,
        });
      }

      setCurrentStepIndex(0);
    } catch (err) {
      console.error('Compilation Error:', err);
    } finally {
      setTimeout(() => setIsCompiling(false), 200);
    }
  }, []);

  // Mode active sets and steps
  const activeSteps: SimulationStep[] = mode === 'LL1' ? compiledLL1Data.steps : compiledLR0Data.steps;
  const currentStep: SimulationStep = activeSteps[currentStepIndex] || activeSteps[0] || {
    stepNumber: 0,
    stack: ['$'],
    inputTokens: [],
    currentIndex: 0,
    activeCell: null,
    actionDescription: 'Parser Idle',
    actionType: 'ACCEPT',
    status: 'running',
    treeNodes: [],
    treeEdges: [],
  };

  // Switch mode handler
  const handleModeChange = (newMode: ParserMode) => {
    if (newMode === mode) return;
    setMode(newMode);
    setIsPlaying(false);
    setCurrentStepIndex(0);

    // Pick first preset matching category
    const matchingPreset = PRESET_GRAMMARS.find((p) => p.category === newMode) || PRESET_GRAMMARS[0];
    setSelectedPresetId(matchingPreset.id);
    setGrammarText(matchingPreset.grammar);
    setInputString(matchingPreset.defaultInput);
    setIsCustomEdited(false);

    // Default view for the technique
    setActiveView(newMode === 'LL1' ? 'll1-overview' : 'lr0-overview');

    executeCompilation(matchingPreset.grammar, matchingPreset.defaultInput, newMode);
  };

  // Switch preset handler
  const handlePresetChange = (presetId: string) => {
    if (presetId === 'custom') {
      setSelectedPresetId('custom');
      setIsGrammarModalOpen(true);
      return;
    }

    const preset = PRESET_GRAMMARS.find((p) => p.id === presetId);
    if (!preset) return;

    setSelectedPresetId(preset.id);
    setGrammarText(preset.grammar);
    setInputString(preset.defaultInput);
    setIsCustomEdited(false);
    setIsPlaying(false);

    // Automatically switch mode if preset category differs
    const targetMode: ParserMode = preset.category;
    if (targetMode !== mode) {
      setMode(targetMode);
      setActiveView(targetMode === 'LL1' ? 'll1-overview' : 'lr0-overview');
    }

    executeCompilation(preset.grammar, preset.defaultInput, targetMode);
  };

  // When grammar text is modified
  const handleGrammarTextChange = (newText: string) => {
    setGrammarText(newText);
    setIsCustomEdited(true);
  };

  const handleInputChange = (newInput: string) => {
    setInputString(newInput);
    setIsCustomEdited(true);
  };

  // Compile button trigger
  const handleCompile = () => {
    executeCompilation(grammarText, inputString, mode);
  };

  // Step controls
  const handleStepForward = () => {
    if (currentStepIndex < activeSteps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      setIsPlaying(false);
    }
  };

  const handleStepBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
  };

  // Timer playback loop
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev < activeSteps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, playbackSpeed);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, playbackSpeed, activeSteps.length]);

  // Stage sequence lists for footer navigation
  const ll1Sequence: DashboardView[] = ['ll1-grammar', 'll1-table', 'll1-stack', 'll1-tree', 'll1-overview'];
  const lr0Sequence: DashboardView[] = ['lr0-grammar', 'lr0-items', 'lr0-table', 'lr0-stack', 'lr0-tree', 'lr0-overview'];
  const currentSequence = mode === 'LL1' ? ll1Sequence : lr0Sequence;
  const currentViewIndex = currentSequence.indexOf(activeView);

  const handlePrevStage = () => {
    if (currentViewIndex > 0) {
      setActiveView(currentSequence[currentViewIndex - 1]);
    }
  };

  const handleNextStage = () => {
    if (currentViewIndex < currentSequence.length - 1) {
      setActiveView(currentSequence[currentViewIndex + 1]);
    }
  };

  // View Breadcrumb Labels
  const getBreadcrumb = () => {
    switch (activeView) {
      case 'll1-grammar':
        return { technique: 'LL(1) Top-Down Parser', stage: '01. Grammar & FIRST / FOLLOW Sets' };
      case 'll1-table':
        return { technique: 'LL(1) Top-Down Parser', stage: '02. LL(1) Predictive Parsing Table' };
      case 'll1-stack':
        return { technique: 'LL(1) Top-Down Parser', stage: '03. Step-by-Step Stack & Input Tape' };
      case 'll1-tree':
        return { technique: 'LL(1) Top-Down Parser', stage: '04. Top-Down Parse Tree Canvas' };
      case 'll1-overview':
        return { technique: 'LL(1) Top-Down Parser', stage: '05. Complete Studio Split View' };
      case 'lr0-grammar':
        return { technique: 'LR(0) Bottom-Up Parser', stage: '01. Augmented Grammar' };
      case 'lr0-items':
        return { technique: 'LR(0) Bottom-Up Parser', stage: '02. LR(0) Canonical Items (DFA States)' };
      case 'lr0-table':
        return { technique: 'LR(0) Bottom-Up Parser', stage: '03. LR(0) ACTION & GOTO Table' };
      case 'lr0-stack':
        return { technique: 'LR(0) Bottom-Up Parser', stage: '04. Shift-Reduce Stack & Tape' };
      case 'lr0-tree':
        return { technique: 'LR(0) Bottom-Up Parser', stage: '05. Bottom-Up Parse Tree Canvas' };
      case 'lr0-overview':
        return { technique: 'LR(0) Bottom-Up Parser', stage: '06. Complete Studio Split View' };
      default:
        return { technique: 'Parser Studio', stage: 'Overview' };
    }
  };

  const breadcrumb = getBreadcrumb();

  // Status computation for sidebar badges
  const ll1Status: 'ready' | 'conflict' | 'accepted' = 
    compiledLL1Data.conflicts.length > 0 
      ? 'conflict' 
      : currentStep.status === 'accepted' 
      ? 'accepted' 
      : 'ready';

  const lr0Status: 'ready' | 'conflict' | 'accepted' = 
    compiledLR0Data.conflicts.length > 0 
      ? 'conflict' 
      : currentStep.status === 'accepted' 
      ? 'accepted' 
      : 'ready';

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-[#0B0F19] text-slate-100 overflow-hidden font-sans">
      {/* 1. Top Header Bar with Branding & Quick Config */}
      <TopHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        mode={mode}
        onModeChange={handleModeChange}
        selectedPresetId={selectedPresetId}
        onPresetChange={handlePresetChange}
        inputString={inputString}
        onInputChange={handleInputChange}
        onCompile={handleCompile}
        isCompiling={isCompiling}
        onOpenGrammarModal={() => setIsGrammarModalOpen(true)}
        isCustomEdited={isCustomEdited}
        currentStep={currentStepIndex}
        totalSteps={activeSteps.length}
        isPlaying={isPlaying}
        onPlayToggle={() => setIsPlaying(!isPlaying)}
        onStepForward={handleStepForward}
        onStepBack={handleStepBack}
        onReset={handleReset}
        playbackSpeed={playbackSpeed}
        onSpeedChange={setPlaybackSpeed}
        ll1TotalSteps={compiledLL1Data.steps.length}
        lr0TotalSteps={compiledLR0Data.steps.length}
      />

      {/* 2. Main Studio Body: Left Vertical Sidebar + Main Content Viewport */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left Vertical Accordion Navigation Sidebar (~270px) */}
        <NavigationSidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          mode={mode}
          onModeChange={handleModeChange}
          activeView={activeView}
          onViewChange={setActiveView}
          ll1Status={ll1Status}
          lr0Status={lr0Status}
          ll1ConflictCount={compiledLL1Data.conflicts.length}
          lr0ConflictCount={compiledLR0Data.conflicts.length}
        />

        {/* Center / Main Content Viewport */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#0B0F19] overflow-hidden">
          {/* Main Viewport Breadcrumb Bar */}
          <div className="min-h-10 px-4 sm:px-6 py-1.5 border-b border-[#1E293B] bg-[#0E1526] flex items-center justify-between gap-2 text-xs font-mono text-slate-400 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span
                className={`font-bold shrink-0 ${
                  mode === 'LL1' ? 'text-cyan-400' : 'text-indigo-400'
                }`}
              >
                {breadcrumb.technique}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="text-slate-200 font-semibold truncate">{breadcrumb.stage}</span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-[11px] text-slate-500 font-sans hidden md:inline">
                Preset: <span className="text-slate-300 font-mono font-medium">{selectedPresetId}</span>
              </span>
              <button
                onClick={() => setIsGrammarModalOpen(true)}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 underline underline-offset-2 cursor-pointer font-sans whitespace-nowrap"
              >
                Change Grammar
              </button>
            </div>
          </div>

          {/* Staged Viewport Content */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* STAGE 1: Grammar & FIRST / FOLLOW (LL1) or Augmented Grammar (LR0) */}
            {(activeView === 'll1-grammar' || activeView === 'lr0-grammar') && (
              <GrammarFirstFollowView
                mode={mode}
                grammarText={grammarText}
                firstFollowSets={mode === 'LL1' ? compiledLL1Data.firstFollowSets : compiledLR0Data.firstFollowSets}
                parsedGrammar={mode === 'LL1' ? compiledLL1Data.parsedGrammar : compiledLR0Data.parsedGrammar}
                conflicts={mode === 'LL1' ? compiledLL1Data.conflicts : compiledLR0Data.conflicts}
                onOpenGrammarModal={() => setIsGrammarModalOpen(true)}
              />
            )}

            {/* STAGE 2 (LR0): Canonical DFA Items */}
            {activeView === 'lr0-items' && (
              <LR0CanonicalItemsView
                states={compiledLR0Data.states}
                augStartSymbol={compiledLR0Data.augStartSymbol}
                conflicts={compiledLR0Data.conflicts}
                nonTerminals={compiledLR0Data.parsedGrammar.nonTerminals}
              />
            )}

            {/* STAGE 2 (LL1) or STAGE 3 (LR0): Parsing Table Full View */}
            {(activeView === 'll1-table' || activeView === 'lr0-table') && (
              <TableStageView
                mode={mode}
                ll1Table={compiledLL1Data.ll1Table}
                lr0Table={compiledLR0Data.lr0Table}
                currentStep={currentStep}
              />
            )}

            {/* STAGE 3 (LL1) or STAGE 4 (LR0): Stack & Tape Stage View */}
            {(activeView === 'll1-stack' || activeView === 'lr0-stack') && (
              <StackTapeStageView
                mode={mode}
                currentStep={currentStep}
                inputTokens={currentStep.inputTokens}
                nonTerminals={mode === 'LL1' ? compiledLL1Data.ll1Table.nonTerminals : compiledLR0Data.lr0Table.gotoHeaders}
                terminals={mode === 'LL1' ? compiledLL1Data.ll1Table.terminals : compiledLR0Data.lr0Table.actionHeaders}
                isPlaying={isPlaying}
                onPlayToggle={() => setIsPlaying(!isPlaying)}
                onStepForward={handleStepForward}
                onStepBack={handleStepBack}
                onReset={handleReset}
                playbackSpeed={playbackSpeed}
                onSpeedChange={setPlaybackSpeed}
                totalSteps={activeSteps.length}
              />
            )}

            {/* STAGE 4 (LL1) or STAGE 5 (LR0): Parse Tree Full View */}
            {(activeView === 'll1-tree' || activeView === 'lr0-tree') && (
              <ParseTreeStageView
                mode={mode}
                currentStep={currentStep}
                totalSteps={activeSteps.length}
                isPlaying={isPlaying}
                onPlayToggle={() => setIsPlaying(!isPlaying)}
                onStepForward={handleStepForward}
                onStepBack={handleStepBack}
                onReset={handleReset}
                playbackSpeed={playbackSpeed}
                onSpeedChange={setPlaybackSpeed}
              />
            )}

            {/* STAGE 5 (LL1) or STAGE 6 (LR0): Complete Overview Split View */}
            {(activeView === 'll1-overview' || activeView === 'lr0-overview') && (
              <SplitOverviewStageView
                mode={mode}
                currentStep={currentStep}
                inputTokens={currentStep.inputTokens}
                ll1Table={compiledLL1Data.ll1Table}
                lr0Table={compiledLR0Data.lr0Table}
                nonTerminals={mode === 'LL1' ? compiledLL1Data.ll1Table.nonTerminals : compiledLR0Data.lr0Table.gotoHeaders}
                terminals={mode === 'LL1' ? compiledLL1Data.ll1Table.terminals : compiledLR0Data.lr0Table.actionHeaders}
                allSteps={activeSteps}
                currentStepIndex={currentStepIndex}
                onSelectStep={setCurrentStepIndex}
              />
            )}
          </div>

          {/* Footer Presentation Navigation Bar */}
          <div className="h-12 px-4 sm:px-6 border-t border-[#1E293B] bg-[#0A0F1D] flex items-center justify-between gap-2 z-10 shrink-0">
            <button
              onClick={handlePrevStage}
              disabled={currentViewIndex <= 0}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous Stage</span>
            </button>

            <div className="hidden sm:flex items-center gap-2">
              {currentSequence.map((stageId) => (
                <button
                  key={stageId}
                  onClick={() => setActiveView(stageId)}
                  className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                    activeView === stageId
                      ? mode === 'LL1' ? 'w-6 bg-cyan-400' : 'w-6 bg-indigo-400'
                      : 'bg-slate-700 hover:bg-slate-500'
                  }`}
                  title={stageId}
                />
              ))}
            </div>

            <button
              onClick={handleNextStage}
              disabled={currentViewIndex >= currentSequence.length - 1}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                mode === 'LL1'
                  ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              }`}
            >
              <span>Next Stage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </main>
      </div>

      {/* 3. Grammar & Input Modal / Drawer */}
      <GrammarModal
        isOpen={isGrammarModalOpen}
        onClose={() => setIsGrammarModalOpen(false)}
        mode={mode}
        onModeChange={handleModeChange}
        selectedPresetId={selectedPresetId}
        onPresetChange={handlePresetChange}
        grammarText={grammarText}
        onGrammarChange={handleGrammarTextChange}
        inputString={inputString}
        onInputChange={handleInputChange}
        onCompile={handleCompile}
        isCompiling={isCompiling}
        isCustomEdited={isCustomEdited}
      />
    </div>
  );
}

export default App;
