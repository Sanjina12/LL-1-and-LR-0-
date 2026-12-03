import type { Grammar, Production } from './grammar';
import { EPSILON, EOF_SYMBOL } from './grammar';
import { computeFirstOfSequence, computeFirstAndFollow } from './ll1';
import type { ParseStep, ParseTreeNode, LR0Table as LR1Table } from '../types/parser';

export interface LR1Item {
  prodIndex: number;
  production: Production;
  dot: number;
  lookahead: string;
  key: string;
}

export interface LR1State {
  id: number;
  name: string;
  items: LR1Item[];
  transitions: Map<string, number>;
  signature: string;
}

export interface LR1ActionEntry {
  type: 'shift' | 'reduce' | 'accept' | 'conflict';
  target?: number; // state for shift, ruleIndex for reduce
  production?: Production;
  text: string;
}

export interface LR1Conflict {
  state: number;
  symbol: string;
  type: 'SHIFT_REDUCE' | 'REDUCE_REDUCE';
  actions: LR1ActionEntry[];
  message: string;
}

export interface LR1AnalysisResult {
  augmentedGrammar: Grammar;
  states: LR1State[];
  actionHeaders: string[];
  gotoHeaders: string[];
  action: Record<number, Record<string, LR1ActionEntry[]>>;
  goto: Record<number, Record<string, number | null>>;
  conflicts: LR1Conflict[];
  isLR1: boolean;
  uiTable: LR1Table;
}

/**
 * Creates unique string key for an LR(1) item: [prodId:dot:lookahead]
 */
export function itemKey(prodId: string, dot: number, lookahead: string): string {
  return `${prodId}:${dot}:${lookahead}`;
}

/**
 * Automatically augments the grammar with S' -> S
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
 * Computes the closure of a set of LR(1) items
 * closure(I) = I ∪ { [B -> • γ, b] | [A -> α • B β, a] ∈ closure(I), B -> γ, b ∈ FIRST(β a) }
 */
export function closure(
  initialItems: LR1Item[],
  grammar: Grammar,
  firstSets: Map<string, Set<string>>
): LR1Item[] {
  const itemMap = new Map<string, LR1Item>();
  const queue: LR1Item[] = [];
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

    // Check if dot is before a symbol: A -> α • B β
    if (item.dot < body.length && !item.production.isEpsilon) {
      const B = body[item.dot];

      // If B is a non-terminal, expand its productions
      if (nonTerminalsSet.has(B)) {
        // β is the sequence following B: body.slice(dot + 1)
        const beta = body.slice(item.dot + 1);
        const betaAndA = [...beta, item.lookahead];

        // Compute FIRST(β a)
        const lookaheadsForB = computeFirstOfSequence(betaAndA, firstSets, nonTerminalsSet);

        // Find all productions with head B
        for (let pIdx = 0; pIdx < grammar.productions.length; pIdx++) {
          const prod = grammar.productions[pIdx];
          if (prod.head === B) {
            for (const b of lookaheadsForB) {
              if (b === EPSILON) continue;

              const key = itemKey(prod.id, 0, b);
              if (!itemMap.has(key)) {
                const newItem: LR1Item = {
                  prodIndex: pIdx,
                  production: prod,
                  dot: 0,
                  lookahead: b,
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
  }

  return Array.from(itemMap.values()).sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Computes goto(items, symbol) for an LR(1) item set:
 * goto(I, X) = closure({ [A -> α X • β, a] | [A -> α • X β, a] ∈ I })
 */
export function lr1Goto(
  items: LR1Item[],
  symbol: string,
  grammar: Grammar,
  firstSets: Map<string, Set<string>>
): LR1Item[] {
  const movedItems: LR1Item[] = [];

  for (const item of items) {
    if (item.production.isEpsilon) continue;

    const body = item.production.body;
    if (item.dot < body.length && body[item.dot] === symbol) {
      const newDot = item.dot + 1;
      const key = itemKey(item.production.id, newDot, item.lookahead);
      movedItems.push({
        prodIndex: item.prodIndex,
        production: item.production,
        dot: newDot,
        lookahead: item.lookahead,
        key,
      });
    }
  }

  if (movedItems.length === 0) {
    return [];
  }

  return closure(movedItems, grammar, firstSets);
}

/**
 * Generates canonical signature for an item set to identify duplicate states
 */
function stateSignature(items: LR1Item[]): string {
  return items.map((it) => it.key).sort().join(';');
}

/**
 * Builds Canonical Collection of LR(1) item sets (DFA states I0, I1, ...)
 */
export function buildCanonicalCollection(
  grammar: Grammar,
  firstSets: Map<string, Set<string>>,
  augStartSymbol: string
): LR1State[] {
  // Initial item for augmented production [S' -> • S, $]
  const startProd = grammar.productions[0];
  const initialItem: LR1Item = {
    prodIndex: 0,
    production: startProd,
    dot: 0,
    lookahead: EOF_SYMBOL,
    key: itemKey(startProd.id, 0, EOF_SYMBOL),
  };

  const i0Items = closure([initialItem], grammar, firstSets);
  const sig0 = stateSignature(i0Items);

  const states: LR1State[] = [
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

  // All grammar symbols for transitions
  const symbols = [
    ...grammar.terminals.filter((t) => t !== EPSILON && t !== EOF_SYMBOL),
    ...grammar.nonTerminals.filter((nt) => nt !== augStartSymbol),
  ];

  let queueIdx = 0;
  const MAX_STATES = 150; // Guard against infinite states on malformed grammars

  while (queueIdx < states.length && states.length < MAX_STATES) {
    const currentState = states[queueIdx++];

    for (const X of symbols) {
      const targetItems = lr1Goto(currentState.items, X, grammar, firstSets);
      if (targetItems.length === 0) continue;

      const targetSig = stateSignature(targetItems);
      let targetStateId: number;

      if (sigToStateId.has(targetSig)) {
        targetStateId = sigToStateId.get(targetSig)!;
      } else {
        targetStateId = states.length;
        const newState: LR1State = {
          id: targetStateId,
          name: `I${targetStateId}`,
          items: targetItems,
          transitions: new Map<string, number>(),
          signature: targetSig,
        };
        states.push(newState);
        sigToStateId.set(targetSig, targetStateId);
      }

      currentState.transitions.set(X, targetStateId);
    }
  }

  return states;
}

/**
 * Constructs the LR(1) ACTION & GOTO tables and detects Shift/Reduce & Reduce/Reduce conflicts
 */
export function buildLR1Table(grammar: Grammar): LR1AnalysisResult {
  const { augmentedGrammar, augStartSymbol } = augmentGrammar(grammar);
  const { firstSets } = computeFirstAndFollow(augmentedGrammar);

  const states = buildCanonicalCollection(augmentedGrammar, firstSets, augStartSymbol);

  const actionHeaders = [
    ...grammar.terminals.filter((t) => t !== EPSILON && t !== EOF_SYMBOL),
    EOF_SYMBOL,
  ];
  const gotoHeaders = grammar.nonTerminals.filter((nt) => nt !== augStartSymbol);

  // Initialize tables
  const action: Record<number, Record<string, LR1ActionEntry[]>> = {};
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

  const conflicts: LR1Conflict[] = [];

  // Populate ACTION and GOTO tables
  for (const st of states) {
    // 1. Shift and Accept / Reduce actions from items
    for (const item of st.items) {
      const body = item.production.body;
      const isEps = item.production.isEpsilon;

      // Case A: [A -> α • a β, b] where a is a terminal -> SHIFT
      if (!isEps && item.dot < body.length) {
        const nextSym = body[item.dot];
        if (actionHeaders.includes(nextSym)) {
          const targetState = st.transitions.get(nextSym);
          if (targetState !== undefined) {
            const shiftEntry: LR1ActionEntry = {
              type: 'shift',
              target: targetState,
              text: `s${targetState}`,
            };
            // Avoid duplicate shift entry
            if (!action[st.id][nextSym].some((e) => e.type === 'shift' && e.target === targetState)) {
              action[st.id][nextSym].push(shiftEntry);
            }
          }
        }
      }

      // Case B: [S' -> S •, $] -> ACCEPT
      if (item.production.head === augStartSymbol && item.dot === 1 && item.lookahead === EOF_SYMBOL) {
        const acceptEntry: LR1ActionEntry = {
          type: 'accept',
          text: 'acc',
        };
        if (!action[st.id][EOF_SYMBOL].some((e) => e.type === 'accept')) {
          action[st.id][EOF_SYMBOL].push(acceptEntry);
        }
      }

      // Case C: [A -> α •, a] where A ≠ S' -> REDUCE
      if ((isEps && item.dot === 0) || (!isEps && item.dot === body.length)) {
        if (item.production.head !== augStartSymbol) {
          const ruleNum = item.prodIndex; // 1-indexed production in augmented grammar
          const reduceEntry: LR1ActionEntry = {
            type: 'reduce',
            target: ruleNum,
            production: item.production,
            text: `r${ruleNum} (${item.production.head}→${item.production.body.join('')})`,
          };

          const lookahead = item.lookahead;
          if (action[st.id][lookahead]) {
            if (!action[st.id][lookahead].some((e) => e.type === 'reduce' && e.target === ruleNum)) {
              action[st.id][lookahead].push(reduceEntry);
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

    // 3. Check for conflicts in state
    for (const term of actionHeaders) {
      const cellEntries = action[st.id][term];
      if (cellEntries.length > 1) {
        const hasShift = cellEntries.some((e) => e.type === 'shift');
        const hasReduce = cellEntries.some((e) => e.type === 'reduce');

        let conflictType: LR1Conflict['type'] = 'REDUCE_REDUCE';
        let message = '';

        if (hasShift && hasReduce) {
          conflictType = 'SHIFT_REDUCE';
          const shiftEntry = cellEntries.find((e) => e.type === 'shift')!;
          const reduceEntry = cellEntries.find((e) => e.type === 'reduce')!;
          message = `Shift/Reduce conflict in state ${st.name} on '${term}': Shift to ${shiftEntry.text} vs Reduce by ${reduceEntry.text}`;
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

  // Format UI compatible table
  const uiAction: Record<number, Record<string, { type: 'shift' | 'reduce' | 'accept' | 'error'; target?: number; text: string } | null>> = {};
  for (const st of states) {
    uiAction[st.id] = {};
    for (const a of actionHeaders) {
      const entries = action[st.id][a];
      if (entries.length === 0) {
        uiAction[st.id][a] = null;
      } else if (entries.length === 1) {
        uiAction[st.id][a] = {
          type: entries[0].type as any,
          target: entries[0].target,
          text: entries[0].text,
        };
      } else {
        // Multi-action conflict cell
        uiAction[st.id][a] = {
          type: 'error',
          text: entries.map((e) => e.text).join(' / '),
        };
      }
    }
  }

  const uiTable: LR1Table = {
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
    isLR1: conflicts.length === 0,
    uiTable,
  };
}

/**
 * Dynamic Step-by-step Bottom-Up LR(1) Shift-Reduce Simulation
 */
export function simulateLR1Parse(
  grammar: Grammar,
  analysis: LR1AnalysisResult,
  rawInput: string
): ParseStep[] {
  const steps: ParseStep[] = [];
  const tokens = rawInput.trim().split(/\s+/).filter(Boolean);
  const inputBuffer = [...tokens, EOF_SYMBOL];

  let bufferIndex = 0;
  // Stack contains alternating symbols and state numbers: ["$", 0]
  const symbolStack: string[] = [EOF_SYMBOL];
  const stateStack: number[] = [0];

  // Tree nodes tracking stack
  const nodeStack: ParseTreeNode[] = [];

  function formatStack(): string[] {
    const res: string[] = [];
    for (let i = 0; i < stateStack.length; i++) {
      if (i === 0) {
        res.push(`$ 0`);
      } else {
        res.push(`${symbolStack[i]} ${stateStack[i]}`);
      }
    }
    return res;
  }

  function currentForestTree(): ParseTreeNode {
    return {
      id: 'lr1-forest-root',
      name: 'Forest',
      status: 'active',
      children: [...nodeStack],
    };
  }

  // Initial Step 0
  const initialLookahead = inputBuffer[bufferIndex] || EOF_SYMBOL;
  const initialActions = analysis.action[0]?.[initialLookahead] || [];
  const firstAction = initialActions[0];

  steps.push({
    stepNumber: 0,
    actionType: 'SHIFT',
    actionDescription: `Initialize LR(1) Parser in state 0. Lookahead is '${initialLookahead}'. Table Action[0, '${initialLookahead}'] = ${
      firstAction ? firstAction.text : 'error'
    }.`,
    ruleApplied: firstAction ? firstAction.text : 'Init',
    stack: formatStack(),
    inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
    lookahead: initialLookahead,
    inputIndex: bufferIndex,
    highlightedCell: { row: 0, col: initialLookahead },
    tree: currentForestTree(),
  });

  const MAX_STEPS = 60;
  let stepCount = 0;
  let nodeIdCounter = 0;

  while (stepCount++ < MAX_STEPS) {
    const currentState = stateStack[stateStack.length - 1];
    const lookahead = inputBuffer[bufferIndex] || EOF_SYMBOL;

    const actionEntries = analysis.action[currentState]?.[lookahead] || [];

    if (actionEntries.length === 0) {
      steps.push({
        stepNumber: steps.length,
        actionType: 'ERROR',
        actionDescription: `Syntax Error: No action defined in Action[${currentState}, '${lookahead}']. Parse rejected.`,
        ruleApplied: 'Error',
        stack: formatStack(),
        inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
        lookahead,
        inputIndex: bufferIndex,
        highlightedCell: { row: currentState, col: lookahead },
        tree: currentForestTree(),
      });
      break;
    }

    const action = actionEntries[0];

    // Case 1: ACCEPT
    if (action.type === 'accept') {
      const finalRoot: ParseTreeNode = nodeStack.length === 1 ? nodeStack[0] : {
        id: `node-${nodeIdCounter++}`,
        name: grammar.startSymbol,
        status: 'completed',
        children: [...nodeStack],
      };
      finalRoot.status = 'completed';

      steps.push({
        stepNumber: steps.length,
        actionType: 'ACCEPT',
        actionDescription: `Parse Successful! Action[${currentState}, '$'] = accept. Valid LR(1) derivation completed.`,
        ruleApplied: 'Accept (acc)',
        stack: formatStack(),
        inputRemaining: EOF_SYMBOL,
        lookahead: EOF_SYMBOL,
        inputIndex: bufferIndex,
        highlightedCell: { row: currentState, col: EOF_SYMBOL },
        tree: finalRoot,
      });
      break;
    }

    // Case 2: SHIFT
    if (action.type === 'shift') {
      const targetState = action.target!;
      symbolStack.push(lookahead);
      stateStack.push(targetState);

      const leafNode: ParseTreeNode = {
        id: `node-${nodeIdCounter++}`,
        name: lookahead,
        isTerminal: true,
        status: 'completed',
      };
      nodeStack.push(leafNode);

      bufferIndex++;
      const nextLookahead = inputBuffer[bufferIndex] || EOF_SYMBOL;

      steps.push({
        stepNumber: steps.length,
        actionType: 'SHIFT',
        actionDescription: `Shift '${lookahead}' onto stack and transition to state ${targetState}. Next lookahead: '${nextLookahead}'.`,
        ruleApplied: `Shift ${targetState}`,
        stack: formatStack(),
        inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
        lookahead: nextLookahead,
        inputIndex: bufferIndex,
        highlightedCell: { row: targetState, col: nextLookahead },
        tree: currentForestTree(),
      });
      continue;
    }

    // Case 3: REDUCE
    if (action.type === 'reduce') {
      const prod = action.production!;
      const popCount = prod.isEpsilon ? 0 : prod.body.length;

      // Pop symbols and states
      const poppedChildren: ParseTreeNode[] = [];
      for (let i = 0; i < popCount; i++) {
        symbolStack.pop();
        stateStack.pop();
        if (nodeStack.length > 0) {
          poppedChildren.unshift(nodeStack.pop()!);
        }
      }

      const topState = stateStack[stateStack.length - 1];
      const gotoState = analysis.goto[topState]?.[prod.head];

      if (gotoState === null || gotoState === undefined) {
        steps.push({
          stepNumber: steps.length,
          actionType: 'ERROR',
          actionDescription: `Goto Error: No valid transition GOTO[${topState}, ${prod.head}].`,
          ruleApplied: 'Goto Error',
          stack: formatStack(),
          inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
          lookahead,
          inputIndex: bufferIndex,
          tree: currentForestTree(),
        });
        break;
      }

      // Push non-terminal and goto state
      symbolStack.push(prod.head);
      stateStack.push(gotoState);

      const reducedNode: ParseTreeNode = {
        id: `node-${nodeIdCounter++}`,
        name: prod.head,
        status: 'completed',
        children: poppedChildren,
      };
      nodeStack.push(reducedNode);

      steps.push({
        stepNumber: steps.length,
        actionType: 'REDUCE',
        actionDescription: `Reduce by rule ${action.target}: ${prod.raw}. Pop ${popCount} symbol(s), lookup GOTO[${topState}, ${prod.head}] = ${gotoState}.`,
        ruleApplied: action.text,
        stack: formatStack(),
        inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
        lookahead,
        inputIndex: bufferIndex,
        highlightedCell: { row: gotoState, col: lookahead },
        tree: currentForestTree(),
      });
      continue;
    }

    // Default error
    break;
  }

  return steps;
}
