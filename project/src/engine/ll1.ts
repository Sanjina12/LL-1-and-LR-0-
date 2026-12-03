import type { Grammar, Production } from './grammar';
import { EPSILON, EOF_SYMBOL } from './grammar';
import type { ParseStep, ParseTreeNode } from '../types/parser';

export interface LL1Conflict {
  nonTerminal: string;
  terminal: string;
  productions: Production[];
  type: 'LEFT_RECURSION' | 'FIRST_FIRST' | 'FIRST_FOLLOW' | 'AMBIGUITY';
  message: string;
}

export interface LL1AnalysisResult {
  firstSets: Map<string, Set<string>>;
  followSets: Map<string, Set<string>>;
  nullableNonTerminals: Set<string>;
  table: Record<string, Record<string, Production[]>>;
  terminalsWithEOF: string[];
  conflicts: LL1Conflict[];
  isLL1: boolean;
  leftRecursiveRules: string[];
}

/**
 * Computes the FIRST set of a sequence of symbols α = X1 X2 ... Xn
 */
export function computeFirstOfSequence(
  sequence: string[],
  firstSets: Map<string, Set<string>>,
  nonTerminalsSet: Set<string>
): Set<string> {
  const result = new Set<string>();

  if (sequence.length === 0 || (sequence.length === 1 && sequence[0] === EPSILON)) {
    result.add(EPSILON);
    return result;
  }

  let allCanBeEpsilon = true;

  for (const sym of sequence) {
    if (sym === EPSILON) {
      continue;
    }

    if (!nonTerminalsSet.has(sym)) {
      // It is a terminal symbol
      result.add(sym);
      allCanBeEpsilon = false;
      break;
    }

    // It is a non-terminal
    const symFirst = firstSets.get(sym) || new Set<string>();
    for (const item of symFirst) {
      if (item !== EPSILON) {
        result.add(item);
      }
    }

    if (!symFirst.has(EPSILON)) {
      allCanBeEpsilon = false;
      break;
    }
  }

  if (allCanBeEpsilon) {
    result.add(EPSILON);
  }

  return result;
}

/**
 * Fixed-point iterative algorithm to compute FIRST and FOLLOW sets
 * for every non-terminal, properly handling ε transitions.
 */
export function computeFirstAndFollow(grammar: Grammar): {
  firstSets: Map<string, Set<string>>;
  followSets: Map<string, Set<string>>;
  nullableNonTerminals: Set<string>;
} {
  const nonTerminalsSet = new Set(grammar.nonTerminals);
  const firstSets = new Map<string, Set<string>>();
  const followSets = new Map<string, Set<string>>();
  const nullableNonTerminals = new Set<string>();

  // 1. Initialize empty sets for each non-terminal
  for (const nt of grammar.nonTerminals) {
    firstSets.set(nt, new Set<string>());
    followSets.set(nt, new Set<string>());
  }

  // 2. Fixed-point iteration to compute FIRST sets
  let changed = true;
  while (changed) {
    changed = false;

    for (const prod of grammar.productions) {
      const ntFirst = firstSets.get(prod.head)!;
      const initialSize = ntFirst.size;

      const bodyFirst = computeFirstOfSequence(prod.body, firstSets, nonTerminalsSet);
      for (const sym of bodyFirst) {
        ntFirst.add(sym);
        if (sym === EPSILON) {
          nullableNonTerminals.add(prod.head);
        }
      }

      if (ntFirst.size > initialSize) {
        changed = true;
      }
    }
  }

  // 3. Fixed-point iteration to compute FOLLOW sets
  // Place $ in FOLLOW(startSymbol)
  if (grammar.startSymbol && followSets.has(grammar.startSymbol)) {
    followSets.get(grammar.startSymbol)!.add(EOF_SYMBOL);
  }

  changed = true;
  while (changed) {
    changed = false;

    for (const prod of grammar.productions) {
      const headFollow = followSets.get(prod.head)!;
      const body = prod.body;

      if (body.length === 1 && body[0] === EPSILON) {
        continue;
      }

      for (let i = 0; i < body.length; i++) {
        const B = body[i];
        if (!nonTerminalsSet.has(B)) {
          continue; // Terminals have no FOLLOW set
        }

        const bFollow = followSets.get(B)!;
        const initialSize = bFollow.size;

        // Sequence of symbols β after B
        const beta = body.slice(i + 1);
        const betaFirst = computeFirstOfSequence(beta, firstSets, nonTerminalsSet);

        // Rule 1: Everything in FIRST(β) except ε is in FOLLOW(B)
        for (const sym of betaFirst) {
          if (sym !== EPSILON) {
            bFollow.add(sym);
          }
        }

        // Rule 2: If β can derive ε (or is empty), everything in FOLLOW(A) is in FOLLOW(B)
        if (betaFirst.has(EPSILON)) {
          for (const sym of headFollow) {
            bFollow.add(sym);
          }
        }

        if (bFollow.size > initialSize) {
          changed = true;
        }
      }
    }
  }

  return { firstSets, followSets, nullableNonTerminals };
}

/**
 * Builds the 2D LL(1) Parsing Table mapping [NonTerminal][Terminal] -> Production[]
 * Automatically detects and diagnoses LL(1) conflicts.
 */
export function buildLL1ParsingTable(grammar: Grammar): LL1AnalysisResult {
  const { firstSets, followSets, nullableNonTerminals } = computeFirstAndFollow(grammar);
  const nonTerminalsSet = new Set(grammar.nonTerminals);

  // Terminals list including $
  const terminalsWithEOF = [...grammar.terminals.filter((t) => t !== EPSILON && t !== EOF_SYMBOL), EOF_SYMBOL];

  // Initialize empty table
  const table: Record<string, Record<string, Production[]>> = {};
  for (const nt of grammar.nonTerminals) {
    table[nt] = {};
    for (const term of terminalsWithEOF) {
      table[nt][term] = [];
    }
  }

  // Populate table based on LL(1) predictive parsing rules
  for (const prod of grammar.productions) {
    const bodyFirst = computeFirstOfSequence(prod.body, firstSets, nonTerminalsSet);

    // Rule 1: For each terminal a in FIRST(α), add A -> α to M[A, a]
    for (const a of bodyFirst) {
      if (a !== EPSILON && table[prod.head]?.[a]) {
        // Avoid duplicate production entries
        if (!table[prod.head][a].some((p) => p.id === prod.id)) {
          table[prod.head][a].push(prod);
        }
      }
    }

    // Rule 2: If ε is in FIRST(α), for each terminal b in FOLLOW(A) (including $), add A -> α to M[A, b]
    if (bodyFirst.has(EPSILON)) {
      const headFollow = followSets.get(prod.head) || new Set<string>();
      for (const b of headFollow) {
        if (table[prod.head]?.[b]) {
          if (!table[prod.head][b].some((p) => p.id === prod.id)) {
            table[prod.head][b].push(prod);
          }
        }
      }
    }
  }

  // Detect left recursive rules
  const leftRecursiveRules: string[] = [];
  for (const prod of grammar.productions) {
    if (prod.body.length > 0 && prod.body[0] === prod.head) {
      leftRecursiveRules.push(prod.raw);
    }
  }

  // Detect and categorize LL(1) Conflicts
  const conflicts: LL1Conflict[] = [];

  for (const nt of grammar.nonTerminals) {
    for (const term of terminalsWithEOF) {
      const cellProductions = table[nt]?.[term] || [];
      if (cellProductions.length > 1) {
        const prodStrings = cellProductions.map((p) => p.raw);
        let conflictType: LL1Conflict['type'] = 'AMBIGUITY';
        let message = '';

        const hasLeftRec = cellProductions.some((p) => p.body[0] === p.head);
        const hasEpsilon = cellProductions.some((p) => p.isEpsilon);

        if (hasLeftRec) {
          conflictType = 'LEFT_RECURSION';
          message = `Direct Left Recursion detected in [${nt}, '${term}']. Rules: ${prodStrings.join(' vs ')}. Left-recursive grammars cannot be parsed by LL(1) without refactoring.`;
        } else if (hasEpsilon) {
          conflictType = 'FIRST_FOLLOW';
          message = `FIRST/FOLLOW Conflict in [${nt}, '${term}']. Production derives ε while '${term}' is in FOLLOW(${nt}), overlapping with: ${prodStrings.join(' vs ')}.`;
        } else {
          conflictType = 'FIRST_FIRST';
          message = `FIRST/FIRST Conflict in [${nt}, '${term}']. Multiple distinct productions can predict lookahead token '${term}': ${prodStrings.join(' vs ')}.`;
        }

        conflicts.push({
          nonTerminal: nt,
          terminal: term,
          productions: cellProductions,
          type: conflictType,
          message,
        });
      }
    }
  }

  return {
    firstSets,
    followSets,
    nullableNonTerminals,
    table,
    terminalsWithEOF,
    conflicts,
    isLL1: conflicts.length === 0 && leftRecursiveRules.length === 0,
    leftRecursiveRules,
  };
}

/**
 * Executes a step-by-step LL(1) predictive parse simulation using the generated table
 */
export function simulateLL1Parse(
  grammar: Grammar,
  analysis: LL1AnalysisResult,
  rawInput: string
): ParseStep[] {
  const steps: ParseStep[] = [];
  const tokens = rawInput.trim().split(/\s+/).filter(Boolean);
  const inputBuffer = [...tokens, EOF_SYMBOL];

  let bufferIndex = 0;
  const stack: string[] = [EOF_SYMBOL, grammar.startSymbol];

  // Tree tracking nodes
  let nodeIdCounter = 0;
  interface MutableTreeNode {
    id: string;
    name: string;
    isTerminal?: boolean;
    status: 'active' | 'completed' | 'pending';
    children: MutableTreeNode[];
  }

  const rootNode: MutableTreeNode = {
    id: `node-${nodeIdCounter++}`,
    name: grammar.startSymbol,
    status: 'active',
    children: [],
  };

  // Stack of matching tree nodes parallel to the grammar symbol stack
  const nodeStack: (MutableTreeNode | null)[] = [null, rootNode];

  function cloneTree(node: MutableTreeNode): ParseTreeNode {
    return {
      id: node.id,
      name: node.name,
      isTerminal: node.isTerminal,
      status: node.status,
      children: node.children.map(cloneTree),
    };
  }

  // Initial step 0
  steps.push({
    stepNumber: 0,
    actionType: 'PREDICT',
    actionDescription: `Initialize LL(1) Parser: Stack pushed with bottom marker '$' and start symbol '${grammar.startSymbol}'.`,
    ruleApplied: 'Start',
    stack: [...stack],
    inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
    lookahead: inputBuffer[bufferIndex] || EOF_SYMBOL,
    inputIndex: bufferIndex,
    highlightedCell: {
      row: grammar.startSymbol,
      col: inputBuffer[bufferIndex] || EOF_SYMBOL,
    },
    tree: cloneTree(rootNode),
  });

  const MAX_STEPS = 50;
  let stepCount = 0;

  while (stack.length > 0 && stepCount++ < MAX_STEPS) {
    const top = stack[stack.length - 1];
    const topNode = nodeStack[nodeStack.length - 1];
    const lookahead = inputBuffer[bufferIndex] || EOF_SYMBOL;

    // 1. Both stack top and lookahead are $ -> Acceptance!
    if (top === EOF_SYMBOL && lookahead === EOF_SYMBOL) {
      stack.pop();
      nodeStack.pop();
      if (topNode) topNode.status = 'completed';

      steps.push({
        stepNumber: steps.length,
        actionType: 'ACCEPT',
        actionDescription: `Parse Successful! Stack contains only '$' and input reached EOF. String accepted by LL(1) grammar.`,
        ruleApplied: 'Accept',
        stack: ['$'],
        inputRemaining: EOF_SYMBOL,
        lookahead: EOF_SYMBOL,
        inputIndex: bufferIndex,
        tree: cloneTree(rootNode),
      });
      break;
    }

    // 2. Stack top is terminal or $
    if (!grammar.nonTerminals.includes(top)) {
      if (top === lookahead) {
        stack.pop();
        nodeStack.pop();
        if (topNode) {
          topNode.status = 'completed';
          topNode.isTerminal = true;
        }
        bufferIndex++;

        steps.push({
          stepNumber: steps.length,
          actionType: 'MATCH',
          actionDescription: `Matched terminal token '${top}': Popped '${top}' from stack, advanced lookahead to '${inputBuffer[bufferIndex] || EOF_SYMBOL}'.`,
          ruleApplied: `Match '${top}'`,
          stack: [...stack],
          inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
          lookahead: inputBuffer[bufferIndex] || EOF_SYMBOL,
          inputIndex: bufferIndex,
          tree: cloneTree(rootNode),
        });
      } else {
        // Mismatch syntax error
        steps.push({
          stepNumber: steps.length,
          actionType: 'ERROR',
          actionDescription: `Syntax Error: Stack top terminal '${top}' does not match lookahead token '${lookahead}'.`,
          ruleApplied: 'Error',
          stack: [...stack],
          inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
          lookahead,
          inputIndex: bufferIndex,
          tree: cloneTree(rootNode),
        });
        break;
      }
      continue;
    }

    // 3. Stack top is a non-terminal -> Look up table M[top, lookahead]
    const candidates = analysis.table[top]?.[lookahead] || [];

    if (candidates.length === 0) {
      steps.push({
        stepNumber: steps.length,
        actionType: 'ERROR',
        actionDescription: `Syntax Error: No production entry in parsing table M[${top}, '${lookahead}']. Parse rejected.`,
        ruleApplied: 'Error / Blank Table Cell',
        stack: [...stack],
        inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
        lookahead,
        inputIndex: bufferIndex,
        highlightedCell: { row: top, col: lookahead },
        tree: cloneTree(rootNode),
      });
      break;
    }

    // Use candidate rule (if multiple due to conflict, use first and note conflict)
    const rule = candidates[0];
    stack.pop();
    nodeStack.pop();

    if (topNode) {
      topNode.status = 'completed';
    }

    // Build children in tree
    const newChildNodes: MutableTreeNode[] = [];
    if (rule.isEpsilon || (rule.body.length === 1 && rule.body[0] === EPSILON)) {
      const epsNode: MutableTreeNode = {
        id: `node-${nodeIdCounter++}`,
        name: EPSILON,
        isTerminal: true,
        status: 'completed',
        children: [],
      };
      if (topNode) topNode.children.push(epsNode);
    } else {
      // Non-epsilon: push symbols in reverse order onto stack
      for (const sym of rule.body) {
        const child: MutableTreeNode = {
          id: `node-${nodeIdCounter++}`,
          name: sym,
          isTerminal: !grammar.nonTerminals.includes(sym),
          status: 'pending',
          children: [],
        };
        newChildNodes.push(child);
        if (topNode) topNode.children.push(child);
      }

      for (let i = rule.body.length - 1; i >= 0; i--) {
        stack.push(rule.body[i]);
        nodeStack.push(newChildNodes[i]);
      }
      if (nodeStack[nodeStack.length - 1]) {
        nodeStack[nodeStack.length - 1]!.status = 'active';
      }
    }

    steps.push({
      stepNumber: steps.length,
      actionType: 'PREDICT',
      actionDescription: `Apply rule M[${top}, '${lookahead}']: ${rule.raw}${
        candidates.length > 1 ? ` (Warning: LL(1) Conflict! ${candidates.length} rules match)` : ''
      }`,
      ruleApplied: rule.raw,
      stack: [...stack],
      inputRemaining: inputBuffer.slice(bufferIndex).join(' '),
      lookahead,
      inputIndex: bufferIndex,
      highlightedCell: { row: top, col: lookahead },
      tree: cloneTree(rootNode),
    });
  }

  return steps;
}
