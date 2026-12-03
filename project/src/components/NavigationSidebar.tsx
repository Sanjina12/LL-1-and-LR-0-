import React from 'react';
import { 
  Layers, 
  Sparkles, 
  ChevronDown, 
  ChevronRight, 
  Code2, 
  Database, 
  Terminal, 
  GitBranch, 
  LayoutDashboard,
  CheckCircle2,
  AlertTriangle,
  Boxes,
  X
} from 'lucide-react';
import type { ParserMode, DashboardView } from '../types/parser';

interface NavigationSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ParserMode;
  onModeChange: (mode: ParserMode) => void;
  activeView: DashboardView;
  onViewChange: (view: DashboardView) => void;
  ll1Status: 'ready' | 'conflict' | 'accepted';
  lr0Status: 'ready' | 'conflict' | 'accepted';
  ll1ConflictCount: number;
  lr0ConflictCount: number;
}

export const NavigationSidebar: React.FC<NavigationSidebarProps> = ({
  isOpen,
  onClose,
  mode,
  onModeChange,
  activeView,
  onViewChange,
  ll1Status,
  lr0Status,
  ll1ConflictCount,
  lr0ConflictCount,
}) => {
  const [ll1Expanded, setLl1Expanded] = React.useState<boolean>(mode === 'LL1' || true);
  const [lr0Expanded, setLr0Expanded] = React.useState<boolean>(mode === 'LR0' || true);

  const handleSelectView = (view: DashboardView, targetMode?: ParserMode) => {
    if (targetMode) {
      onModeChange(targetMode);
    }
    onViewChange(view);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onClose();
    }
  };

  const isLl1Active = mode === 'LL1';
  const isLr0Active = mode === 'LR0';

  // Status Badge Renderer
  const renderStatusBadge = (status: 'ready' | 'conflict' | 'accepted', conflictCount: number) => {
    if (status === 'accepted') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-950/80 border border-emerald-600/80 text-emerald-300">
          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" /> Accepted
        </span>
      );
    }
    if (status === 'conflict' || conflictCount > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-950/80 border border-rose-600/80 text-rose-300">
          <AlertTriangle className="w-2.5 h-2.5 text-rose-400" /> {conflictCount} Conflict{conflictCount > 1 ? 's' : ''}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-slate-800/80 border border-slate-700 text-slate-300">
        Ready
      </span>
    );
  };

  // LL(1) Navigation Items
  const ll1Items: { id: DashboardView; number: string; title: string; icon: React.ElementType }[] = [
    { id: 'll1-grammar', number: '01', title: 'Grammar & FIRST / FOLLOW', icon: Code2 },
    { id: 'll1-table', number: '02', title: 'LL(1) Parsing Table', icon: Database },
    { id: 'll1-stack', number: '03', title: 'Step-by-Step Stack & Tape', icon: Terminal },
    { id: 'll1-tree', number: '04', title: 'Top-Down Parse Tree', icon: GitBranch },
    { id: 'll1-overview', number: '05', title: 'Complete Overview (Split View)', icon: LayoutDashboard },
  ];

  // LR(0) Navigation Items
  const lr0Items: { id: DashboardView; number: string; title: string; icon: React.ElementType }[] = [
    { id: 'lr0-grammar', number: '01', title: 'Augmented Grammar', icon: Code2 },
    { id: 'lr0-items', number: '02', title: 'LR(0) Canonical Items (DFA States)', icon: Boxes },
    { id: 'lr0-table', number: '03', title: 'LR(0) ACTION & GOTO Table', icon: Database },
    { id: 'lr0-stack', number: '04', title: 'Shift-Reduce Stack & Tape', icon: Terminal },
    { id: 'lr0-tree', number: '05', title: 'Bottom-Up Parse Tree', icon: GitBranch },
    { id: 'lr0-overview', number: '06', title: 'Complete Overview (Split View)', icon: LayoutDashboard },
  ];

  return (
    <>
      {/* Mobile / Tablet Slide-Over Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 lg:static lg:z-20 bg-[#0D1322] border-[#1E293B] flex flex-col h-full shrink-0 select-none overflow-hidden shadow-xl transition-all duration-300 ease-in-out ${
          isOpen
            ? 'translate-x-0 w-[270px] border-r'
            : '-translate-x-full w-[270px] border-r lg:translate-x-0 lg:w-0 lg:border-r-0'
        }`}
      >
        <div className="w-[270px] h-full flex flex-col shrink-0">
          {/* Sidebar Header */}
          <div className="h-12 px-4 border-b border-[#1E293B] flex items-center justify-between bg-[#0A0F1D]">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <span>Technique Explorer</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500">
                2 Parsers
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sidebar"
                className="lg:hidden p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

      {/* Accordion Navigation Tree */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {/* ================= SECTION 1: LL(1) TOP-DOWN PARSER ================= */}
        <div className={`rounded-xl border transition-all duration-200 overflow-hidden ${
          isLl1Active
            ? 'bg-[#111827]/90 border-cyan-500/40 shadow-sm shadow-cyan-500/10'
            : 'bg-[#0E1526]/60 border-[#1E293B] hover:border-slate-700'
        }`}>
          {/* Section Header Accordion Trigger */}
          <div
            onClick={() => {
              onModeChange('LL1');
              setLl1Expanded(true);
              if (!activeView.startsWith('ll1-')) {
                onViewChange('ll1-overview');
              }
            }}
            className={`p-3 flex items-center justify-between cursor-pointer transition-colors relative ${
              isLl1Active ? 'bg-cyan-950/25' : 'hover:bg-slate-800/40'
            }`}
          >
            {/* Active Left Accent Bar */}
            {isLl1Active && (
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-cyan-400 rounded-r shadow-[0_0_8px_#06B6D4]" />
            )}

            <div className="flex items-center gap-2 pl-1">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                isLl1Active ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'bg-slate-800 text-slate-400'
              }`}>
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>LL(1) Top-Down</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">
                  Predictive CFG Parser
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {renderStatusBadge(ll1Status, ll1ConflictCount)}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLl1Expanded(!ll1Expanded);
                }}
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                {ll1Expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Sub-Step Items */}
          {ll1Expanded && (
            <div className="p-1.5 pt-0 space-y-1 border-t border-[#1E293B]/60">
              {ll1Items.map((item) => {
                const isActive = activeView === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectView(item.id, 'LL1')}
                    className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center gap-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-800/90 text-white font-semibold border border-cyan-500/50 shadow-xs'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <span className={`text-[10px] font-mono font-bold ${
                      isActive ? 'text-cyan-400' : 'text-slate-600'
                    }`}>
                      {item.number}
                    </span>
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-cyan-300' : 'text-slate-500'
                    }`} />
                    <span className="truncate">{item.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ================= SECTION 2: LR(0) BOTTOM-UP PARSER ================= */}
        <div className={`rounded-xl border transition-all duration-200 overflow-hidden ${
          isLr0Active
            ? 'bg-[#111827]/90 border-indigo-500/40 shadow-sm shadow-indigo-500/10'
            : 'bg-[#0E1526]/60 border-[#1E293B] hover:border-slate-700'
        }`}>
          {/* Section Header Accordion Trigger */}
          <div
            onClick={() => {
              onModeChange('LR0');
              setLr0Expanded(true);
              if (!activeView.startsWith('lr0-')) {
                onViewChange('lr0-overview');
              }
            }}
            className={`p-3 flex items-center justify-between cursor-pointer transition-colors relative ${
              isLr0Active ? 'bg-indigo-950/25' : 'hover:bg-slate-800/40'
            }`}
          >
            {/* Active Left Accent Bar */}
            {isLr0Active && (
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-400 rounded-r shadow-[0_0_8px_#818CF8]" />
            )}

            <div className="flex items-center gap-2 pl-1">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                isLr0Active ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40' : 'bg-slate-800 text-slate-400'
              }`}>
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>LR(0) Bottom-Up</span>
                </div>
                <div className="text-[10px] text-slate-400 font-sans">
                  Shift-Reduce DFA Parser
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {renderStatusBadge(lr0Status, lr0ConflictCount)}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLr0Expanded(!lr0Expanded);
                }}
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                {lr0Expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Sub-Step Items */}
          {lr0Expanded && (
            <div className="p-1.5 pt-0 space-y-1 border-t border-[#1E293B]/60">
              {lr0Items.map((item) => {
                const isActive = activeView === item.id;
                const Icon = item.icon;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectView(item.id, 'LR0')}
                    className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center gap-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-800/90 text-white font-semibold border border-indigo-500/50 shadow-xs'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                    }`}
                  >
                    <span className={`text-[10px] font-mono font-bold ${
                      isActive ? 'text-indigo-400' : 'text-slate-600'
                    }`}>
                      {item.number}
                    </span>
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-indigo-300' : 'text-slate-500'
                    }`} />
                    <span className="truncate">{item.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sidebar Footer Info */}
      <div className="p-3 border-t border-[#1E293B] bg-[#0A0F1D] text-[10px] text-slate-500 font-mono text-center">
        <span>Click stages 01 → 06 to inspect</span>
      </div>
        </div>
      </aside>
    </>
  );
};
