import React, { useRef, useEffect } from 'react';
import { 
  X, 
  Code2, 
  Terminal, 
  Wand2, 
  Copy, 
  Check, 
  BookOpen
} from 'lucide-react';
import type { ParserMode } from '../types/parser';
import { PRESET_GRAMMARS } from '../data/presets';

interface GrammarModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: ParserMode;
  onModeChange: (mode: ParserMode) => void;
  selectedPresetId: string;
  onPresetChange: (presetId: string) => void;
  grammarText: string;
  onGrammarChange: (text: string) => void;
  inputString: string;
  onInputChange: (val: string) => void;
  onCompile: () => void;
  isCompiling: boolean;
  isCustomEdited: boolean;
}

export const GrammarModal: React.FC<GrammarModalProps> = ({
  isOpen,
  onClose,
  mode,
  onModeChange,
  selectedPresetId,
  onPresetChange,
  grammarText,
  onGrammarChange,
  inputString,
  onInputChange,
  onCompile,
  isCompiling,
  isCustomEdited,
}) => {
  const [copied, setCopied] = React.useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activePreset = PRESET_GRAMMARS.find((p) => p.id === selectedPresetId);
  const sampleInputs = activePreset?.sampleInputs || ['id + id', 'id * id'];

  const ll1Presets = PRESET_GRAMMARS.filter((p) => p.category === 'LL1');
  const lr0Presets = PRESET_GRAMMARS.filter((p) => p.category === 'LR0');

  // Focus textarea when custom mode is chosen or modal opens
  useEffect(() => {
    if (isOpen && selectedPresetId === 'custom' && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isOpen, selectedPresetId]);

  if (!isOpen) return null;

  // Handle typing in textarea with automatic epsilon shortcut (eps or epsilon -> ε)
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    let text = e.target.value;
    // Replace standalone word "epsilon" or "eps" with "ε"
    text = text.replace(/\b(eps|epsilon)\b/gi, 'ε');
    onGrammarChange(text);
  };

  // Insert symbol helper
  const insertSymbol = (sym: string) => {
    onGrammarChange(grammarText + (grammarText.endsWith('\n') || grammarText.length === 0 ? '' : ' ') + sym);
  };

  const copyGrammar = () => {
    navigator.clipboard.writeText(grammarText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const lines = grammarText.split('\n');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-2xl bg-[#0D1322] border border-[#1E293B] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-slide-in-top"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="h-14 px-5 border-b border-[#1E293B] flex items-center justify-between bg-[#0A0E18]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-950/80 border border-cyan-800/80 flex items-center justify-center text-cyan-400">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white font-sans flex items-center gap-2">
                Grammar & Input Configuration
                {isCustomEdited && (
                  <span className="text-[9px] font-mono font-bold bg-amber-950/80 border border-amber-600/80 text-amber-300 px-1.5 py-0.5 rounded">
                    Custom Edited
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-400">
                Choose a pre-built grammar or type custom productions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Preset Selector Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-cyan-400" /> Choose Preset or Custom Mode
              </span>
              <div className="flex items-center gap-1.5 bg-[#0B0F19] border border-[#1E293B] rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => onModeChange('LL1')}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    mode === 'LL1' 
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  LL(1)
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('LR0')}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    mode === 'LR0' 
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-xs' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  LR(0)
                </button>
              </div>
            </label>
            <div className="relative">
              <select
                value={selectedPresetId}
                onChange={(e) => onPresetChange(e.target.value)}
                className="w-full px-3 py-2 bg-[#111827] border border-[#1E293B] rounded-xl text-xs text-slate-200 font-sans focus:outline-none focus:border-cyan-500 cursor-pointer shadow-inner"
              >
                <option value="custom" className="bg-[#0D1322] text-amber-300 font-bold py-1">
                  ✍️ Custom / Write Your Own Grammar
                </option>
                <optgroup label="─── Category A: LL(1) Simple Grammars (6 Presets) ───" className="bg-[#0D1322] text-cyan-400 font-semibold">
                  {ll1Presets.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#0D1322] text-slate-200 font-normal">
                      {p.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="─── Category B: LR(0) Valid Grammars (6 Presets) ───" className="bg-[#0D1322] text-indigo-400 font-semibold">
                  {lr0Presets.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#0D1322] text-slate-200 font-normal">
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Grammar Editor Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <span>Grammar Rules (CFG)</span>
                <span className="text-[10px] text-slate-500 font-normal">
                  (Type <code className="text-amber-300 bg-slate-900 px-1 rounded">eps</code> for <code className="text-cyan-300">ε</code>)
                </span>
              </label>

              {/* Quick symbol insertion toolbar */}
              <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400 bg-[#111827] px-2 py-0.5 rounded-lg border border-[#1E293B]">
                <span className="text-[10px] text-slate-500 mr-1">Insert:</span>
                {['ε', '->', '|', '$', 'id'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => insertSymbol(sym)}
                    className="px-1.5 py-0.2 hover:bg-slate-800 hover:text-cyan-300 rounded text-slate-300 transition-colors cursor-pointer"
                  >
                    {sym}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={copyGrammar}
                  title="Copy Grammar"
                  className="ml-1 pl-1 border-l border-slate-700 text-slate-400 hover:text-white"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>

            {/* Line Numbered Textarea */}
            <div className="relative flex rounded-xl border border-[#1E293B] bg-[#080C16] overflow-hidden focus-within:border-cyan-500/70 transition-colors shadow-inner">
              <div className="py-2.5 px-2.5 bg-[#0A0F1D] border-r border-[#1E293B] text-right select-none font-mono text-xs text-slate-600 flex flex-col leading-6 min-w-[32px]">
                {lines.map((_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={grammarText}
                onChange={handleTextareaChange}
                spellCheck={false}
                rows={6}
                className="w-full p-2.5 bg-transparent font-mono text-xs text-cyan-200 leading-6 resize-none focus:outline-none placeholder:text-slate-600"
                placeholder="E -> T E'&#10;E' -> + T E' | ε&#10;T -> id"
              />
            </div>
          </div>

          {/* Input String Tokens & Sample Input Chips */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" /> Input String Tokens
              </span>
              <span className="text-[10px] font-mono text-slate-500">Space-separated tokens</span>
            </label>
            <input
              type="text"
              value={inputString}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="e.g. id + id"
              className="w-full px-3 py-2 bg-[#111827] border border-[#1E293B] rounded-xl font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/80 shadow-inner"
            />

            {/* Quick Sample Input Chips */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] text-slate-500 font-sans uppercase font-bold">Sample Inputs:</span>
              {sampleInputs.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onInputChange(sample)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono transition-all cursor-pointer ${
                    inputString === sample
                      ? 'bg-cyan-950 border border-cyan-500 text-cyan-200 font-bold shadow-xs'
                      : 'bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300'
                  }`}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="h-16 px-5 border-t border-[#1E293B] bg-[#0A0E18] flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            {activePreset ? activePreset.description : 'Custom user-defined grammar active'}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onCompile();
                onClose();
              }}
              disabled={isCompiling}
              className="px-4 py-1.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-semibold text-xs rounded-lg shadow-md shadow-cyan-500/20 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Compile & Run Simulator</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
