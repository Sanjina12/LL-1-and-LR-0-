import type { Grammar, Production } from './grammar';
import { EPSILON, EOF_SYMBOL } from './grammar';
import type { LR0Table } from '../types/parser';

export interface LR0Item {
  prodIndex: number;
  production: Production;
  dot: number;
  key: string;
}

export interface LR0State {
  id: number;
  name: string;
  items: LR0Item[];
  transitions: Map<string, number>;
  signature: string;
}

export interface LR0ActionEntry {
  type: 'shift' | 'reduce' | 'accept' | 'conflict';
  target?: number; // state for shift, ruleIndex for reduce
  production?: Production;
  text: string;
}

export interface LR0Conflict {
  state: number;
  symbol: string;
  type: 'SHIFT_REDUCE' | 'REDUCE_REDUCE';
  actions: LR0ActionEntry[];
  message: string;
}

export interface LR0AnalysisResult {
  augmentedGrammar: Grammar;
  states: LR0State[];
  actionHeaders: string[];
  gotoHeaders: string[];
  action: Record<number, Record<string, LR0ActionEntry[]>>;
  goto: Record<number, Record<string, number | null>>;
  conflicts: LR0Conflict[];
  isLR0: boolean;
  uiTable: LR0Table;
}

/**
 * Creates unique string key for a pure LR(0) item: [prodId:dot]
 */
export function itemKey(prodId: string, dot: number): string {
  return `${prodId}:${dot}`;
}

/**
 * Automatically augments the grammar with S' -> S as production 0
 */
export function augmentGrammar(grammar: Grammar): { augmentedGrammar: Grammar; augStartSymbol: string } {
  let augStart = `${grammar.startSymbol}'`;
  while (grammar.nonTerminals.includes(augStart)) {
    augStart = `_${augStart}`;
  }

  const augProduction: Production = {
    id: 'p0',
    head: augStart,
    body: [grammar.startSymbol],
    raw: `${augStart} -> ${grammar.startSymbol}`,
    isEpsilon: false,
  };

  // Re-index original productions starting from p1
  const reindexedProductions: Production[] = grammar.productions.map((p, idx) => ({
    ...p,
    id: `p${idx + 1}`,
  }));

  const productions = [augProduction, ...reindexedProductions];
  const nonTerminals = [augStart, ...grammar.nonTerminals];

  return {
    augmentedGrammar: {
      productions,
      nonTerminals,
      terminals: grammar.terminals,
      startSymbol: augStart,
      rawText: `${augProduction.raw}\n${grammar.rawText}`,
    },
    augStartSymbol: augStart,
  };
}

/**
 * Pure LR(0) closure:
 * If [A -> α • B β] is in I, add [B -> • γ] for all productions of B (no lookaheads).
 */
export function closure(initialItems: LR0Item[], grammar: Grammar): LR0Item[] {
  const itemMap = new Map<string, LR0Item>();
  const queue: LR0Item[] = [];
  const nonTerminalsSet = new Set(grammar.nonTerminals);

  for (const item of initialItems) {
    if (!itemMap.has(item.key)) {
      itemMap.set(item.key, item);
      queue.push(item);
    }
  }

  while (queue.length > 0) {
    const item = queue.shift()!;
    const body = item.production.body;

    // If dot is before non-terminal B: [A -> α • B β]
    if (!item.production.isEpsilon && item.dot < body.length) {
      const B = body[item.dot];

      if (nonTerminalsSet.has(B)) {
        for (let pIdx = 0; pIdx < grammar.productions.length; pIdx++) {
          const prod = grammar.productions[pIdx];
          if (prod.head === B) {
            const key = itemKey(prod.id, 0);
            if (!itemMap.has(key)) {
              const newItem: LR0Item = {
                prodIndex: pIdx,
                production: prod,
                dot: 0,
                key,
              };
              itemMap.set(key, newItem);
              queue.push(newItem);
            }
          }
        }
      }
    }
  }

  return Array.from(itemMap.values()).sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Computes goto(items, symbol) for an LR(0) item set:
 * goto(I, X) = closure({ [A -> α X • β] | [A -> α • X β] ∈ I })
 */
export function lr0Goto(items: LR0Item[], symbol: string, grammar: Grammar): LR0Item[] {
  const movedItems: LR0Item[] = [];

  for (const item of items) {
    if (item.production.isEpsilon) continue;

    const body = item.production.body;
    if (item.dot < body.length && body[item.dot] === symbol) {
      const newDot = item.dot + 1;
      const key = itemKey(item.production.id, newDot);
      movedItems.push({
        prodIndex: item.prodIndex,
        production: item.production,
        dot: newDot,
        key,
      });
    }
  }

  if (movedItems.length === 0) {
    return [];
  }

  return closure(movedItems, grammar);
}

/**
 * Generates canonical signature for an LR(0) item set to identify duplicate states
 */
function stateSignature(items: LR0Item[]): string {
  return items.map((it) => it.key).sort().join(';');
}

/**
 * Builds Canonical Collection of LR(0) item sets (DFA states I0, I1, ...)
 */
export function buildCanonicalCollection(grammar: Grammar, augStartSymbol: string): LR0State[] {
  const startProd = grammar.productions[0];
  const initialItem: LR0Item = {
    prodIndex: 0,
    production: startProd,
    dot: 0,
    key: itemKey(startProd.id, 0),
  };

  const i0Items = closure([initialItem], grammar);
  const sig0 = stateSignature(i0Items);

  const states: LR0State[] = [
    {
      id: 0,
      name: 'I0',
      items: i0Items,
      transitions: new Map<string, number>(),
      signature: sig0,
    },
  ];

  const sigToStateId = new Map<string, number>();
  sigToStateId.set(sig0, 0);

  const symbols = [
    ...grammar.terminals.filter((t) => t !== EPSILON && t !== EOF_SYMBOL),
    ...grammar.nonTerminals.filter((nt) => nt !== augStartSymbol),
  ];

  let queueIdx = 0;
  const MAX_STATES = 150;

  while (queueIdx < states.length && states.length < MAX_STATES) {
    const currentState = states[queueIdx++];

    for (const X of symbols) {
      const targetItems = lr0Goto(currentState.items, X, grammar);
      if (targetItems.length === 0) continue;

      const targetSig = stateSignature(targetItems);
      let targetStateId: number;

      if (sigToStateId.has(targetSig)) {
        targetStateId = sigToStateId.get(targetSig)!;
      } else {
        targetStateId = states.length;
        states.push({
          id: targetStateId,
          name: `I${targetStateId}`,
          items: targetItems,
          transitions: new Map<string, number>(),
          signature: targetSig,
        });
        sigToStateId.set(targetSig, targetStateId);
      }

      currentState.transitions.set(X, targetStateId);
    }
  }

  return states;
}

/**
 * Constructs pure LR(0) ACTION & GOTO tables:
 * - Shift j on terminal a if [A -> α • a β] and goto(Ii, a) = Ij
 * - Reduce k across ALL terminals and $ if [A -> α •] (A ≠ S')
 * - Accept on $ if [S' -> S •]
 * - Detects Shift/Reduce and Reduce/Reduce conflicts
 */
export function buildLR0Table(grammar: Grammar): LR0AnalysisResult {
  const { augmentedGrammar, augStartSymbol } = augmentGrammar(grammar);
  const states = buildCanonicalCollection(augmentedGrammar, augStartSymbol);

  const actionHeaders = [
    ...grammar.terminals.filter((t) => t !== EPSILON && t !== EOF_SYMBOL),
    EOF_SYMBOL,
  ];
  const gotoHeaders = grammar.nonTerminals.filter((nt) => nt !== augStartSymbol);

  const action: Record<number, Record<string, LR0ActionEntry[]>> = {};
  const goto: Record<number, Record<string, number | null>> = {};

  for (const st of states) {
    action[st.id] = {};
    goto[st.id] = {};
    for (const a of actionHeaders) {
      action[st.id][a] = [];
    }
    for (const A of gotoHeaders) {
      goto[st.id][A] = null;
    }
  }

  const conflicts: LR0Conflict[] = [];

  for (const st of states) {
    for (const item of st.items) {
      const body = item.production.body;
      const isEps = item.production.isEpsilon;

      // Case A: [A -> α • a β] where a is a terminal -> SHIFT
      if (!isEps && item.dot < body.length) {
        const nextSym = body[item.dot];
        if (actionHeaders.includes(nextSym)) {
          const targetState = st.transitions.get(nextSym);
          if (targetState !== undefined) {
            const shiftEntry: LR0ActionEntry = {
              type: 'shift',
              target: targetState,
              text: `s${targetState}`,
            };
            if (!action[st.id][nextSym].some((e) => e.type === 'shift' && e.target === targetState)) {
              action[st.id][nextSym].push(shiftEntry);
            }
          }
        }
      }

      // Case B: [S' -> S •] -> ACCEPT on $
      if (item.production.head === augStartSymbol && item.dot === 1) {
        const acceptEntry: LR0ActionEntry = {
          type: 'accept',
          text: 'acc',
        };
        if (!action[st.id][EOF_SYMBOL].some((e) => e.type === 'accept')) {
          action[st.id][EOF_SYMBOL].push(acceptEntry);
        }
      }

      // Case C: [A -> α •] where A ≠ S' -> REDUCE across ALL terminals + $ (pure LR(0))
      if ((isEps && item.dot === 0) || (!isEps && item.dot === body.length)) {
        if (item.production.head !== augStartSymbol) {
          const ruleNum = item.prodIndex;
          const reduceEntry: LR0ActionEntry = {
            type: 'reduce',
            target: ruleNum,
            production: item.production,
            text: `r${ruleNum} (${item.production.head}→${item.production.body.join(' ')})`,
          };

          for (const term of actionHeaders) {
            if (!action[st.id][term].some((e) => e.type === 'reduce' && e.target === ruleNum)) {
              action[st.id][term].push(reduceEntry);
            }
          }
        }
      }
    }

    // 2. GOTO table for non-terminals
    for (const A of gotoHeaders) {
      const targetState = st.transitions.get(A);
      if (targetState !== undefined) {
        goto[st.id][A] = targetState;
      }
    }

    // 3. Conflict detection across cells
    for (const term of actionHeaders) {
      const cellEntries = action[st.id][term];
      if (cellEntries.length > 1) {
        const hasShift = cellEntries.some((e) => e.type === 'shift');
        const hasReduce = cellEntries.some((e) => e.type === 'reduce');

        let conflictType: LR0Conflict['type'] = 'REDUCE_REDUCE';
        let message = '';

        if (hasShift && hasReduce) {
          conflictType = 'SHIFT_REDUCE';
          const shiftEntry = cellEntries.find((e) => e.type === 'shift')!;
          const reduceEntry = cellEntries.find((e) => e.type === 'reduce')!;
          message = `Shift/Reduce conflict in state ${st.name} on '${term}': Shift ${shiftEntry.text} vs Reduce ${reduceEntry.text}`;
        } else {
          conflictType = 'REDUCE_REDUCE';
          message = `Reduce/Reduce conflict in state ${st.name} on '${term}': ${cellEntries.map((e) => e.text).join(' vs ')}`;
        }

        conflicts.push({
          state: st.id,
          symbol: term,
          type: conflictType,
          actions: cellEntries,
          message,
        });
      }
    }
  }

  // Format UI table
  const uiAction: Record<number, Record<string, { type: 'shift' | 'reduce' | 'accept' | 'error'; target?: number; text: string } | null>> = {};
  for (const st of states) {
    uiAction[st.id] = {};
    for (const a of actionHeaders) {
      const entries = action[st.id][a];
      if (entries.length === 0) {
        uiAction[st.id][a] = null;
      } else if (entries.length === 1) {
        uiAction[st.id][a] = {
          type: entries[0].type as 'shift' | 'reduce' | 'accept' | 'error',
          target: entries[0].target,
          text: entries[0].text,
        };
      } else {
        uiAction[st.id][a] = {
          type: 'error',
          text: entries.map((e) => e.text).join(' / '),
        };
      }
    }
  }

  const uiTable: LR0Table = {
    actionHeaders,
    gotoHeaders,
    states: states.map((s) => s.id),
    action: uiAction,
    goto,
  };

  return {
    augmentedGrammar,
    states,
    actionHeaders,
    gotoHeaders,
    action,
    goto,
    conflicts,
    isLR0: conflicts.length === 0,
    uiTable,
  };
}
