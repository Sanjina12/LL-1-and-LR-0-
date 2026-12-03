import type { Grammar } from './grammar';
import { EPSILON, EOF_SYMBOL } from './grammar';
import type { LL1AnalysisResult } from './ll1';
import type { LR0AnalysisResult } from './lr0';
import type { ParseTreeNode } from '../types/parser';

export interface LR0StackFrame {
  state: number;
  symbol?: string;
}

export interface SimulatorToken {
  id: string;
  symbol: string;
  index: number;
  isConsumed: boolean;
  isCurrent: boolean;
}

export interface ParseTreeGraphNode {
  id: string;
  label: string;
  isTerminal: boolean;
  status: 'active' | 'completed' | 'pending' | 'reduced';
  depth: number;
  x: number;
  y: number;
}

export interface ParseTreeGraphEdge {
  id: string;
  from: string;
  to: string;
  status?: 'active' | 'completed' | 'pending';
}

export interface SimulationStep {
  stepNumber: number;
  stack: (string | LR0StackFrame)[]; // symbols for LL(1); interleaved { state, symbol } objects for LR(0)
  inputTokens: SimulatorToken[];
  currentIndex: number;
  activeCell: { row: string | number; col: string } | null;
  actionDescription: string;
  actionType: 'PREDICT' | 'MATCH' | 'SHIFT' | 'REDUCE' | 'ACCEPT' | 'ERROR';
  ruleApplied?: string;
  status: 'running' | 'accepted' | 'error';
  treeNodes: ParseTreeGraphNode[];
  treeEdges: ParseTreeGraphEdge[];
  tree?: ParseTreeNode;
}

interface InternalTreeNode {
  id: string;
  label: string;
  isTerminal: boolean;
  status: 'active' | 'completed' | 'pending' | 'reduced';
  children: InternalTreeNode[];
  depth?: number;
  x?: number;
  y?: number;
}

/**
 * Calculates hierarchical 2D layout coordinates (x, y) for an array of tree roots (forest)
 */
export function layoutTreeForest(
  roots: InternalTreeNode[],
  width = 540,
  baseY = 40,
  levelHeight = 55
): { nodes: ParseTreeGraphNode[]; edges: ParseTreeGraphEdge[] } {
  const nodes: ParseTreeGraphNode[] = [];
  const edges: ParseTreeGraphEdge[] = [];

  if (roots.length === 0) {
    return { nodes, edges };
  }

  // Count leaves in a subtree to allocate horizontal spacing proportionally
  function countLeaves(node: InternalTreeNode): number {
    if (!node.children || node.children.length === 0) {
      return 1;
    }
    return node.children.reduce((acc, c) => acc + countLeaves(c), 0);
  }

  const totalLeaves = roots.reduce((acc, r) => acc + countLeaves(r), 0);
  const paddingX = 40;
  const usableWidth = Math.max(width - paddingX * 2, totalLeaves * 50);
  const leafSpacing = usableWidth / Math.max(totalLeaves, 1);

  let currentLeafX = paddingX + leafSpacing / 2;

  function layoutSubtree(node: InternalTreeNode, depth: number): number {
    node.depth = depth;
    node.y = baseY + depth * levelHeight;

    if (!node.children || node.children.length === 0) {
      node.x = currentLeafX;
      currentLeafX += leafSpacing;
    } else {
      const childXs = node.children.map((c) => layoutSubtree(c, depth + 1));
      node.x = (childXs[0] + childXs[childXs.length - 1]) / 2;
    }

    nodes.push({
      id: node.id,
      label: node.label,
      isTerminal: node.isTerminal,
      status: node.status,
      depth: node.depth,
      x: Math.round(node.x),
      y: Math.round(node.y),
    });

    for (const child of node.children) {
      edges.push({
        id: `edge-${node.id}->${child.id}`,
        from: node.id,
        to: child.id,
        status: child.status === 'pending' ? 'pending' : 'completed',
      });
    }

    return node.x;
  }

  for (const root of roots) {
    layoutSubtree(root, 0);
  }

  return { nodes, edges };
}

/**
 * Helper to clone internal tree nodes
 */
function cloneInternalTree(node: InternalTreeNode): InternalTreeNode {
  return {
    id: node.id,
    label: node.label,
    isTerminal: node.isTerminal,
    status: node.status,
    children: (node.children || []).map(cloneInternalTree),
  };
}

/**
 * Builds token array for the tape
 */
function buildTokens(rawTokens: string[], currentIndex: number): SimulatorToken[] {
  return rawTokens.map((token, index) => ({
    id: `tok-${index}-${token}`,
    symbol: token,
    index,
    isConsumed: index < currentIndex,
    isCurrent: index === currentIndex,
  }));
}

/**
 * Converts internal tree to standard ParseTreeNode
 */
function toParseTreeNode(node: InternalTreeNode): ParseTreeNode {
  return {
    id: node.id,
    name: node.label,
    isTerminal: node.isTerminal,
    status: node.status,
    children: (node.children || []).map(toParseTreeNode),
  };
}

/**
 * Generates step-by-step execution snapshots for LL(1) Top-Down parsing
 * Progressively expands the tree from ROOT to LEAF
 */
export function generateLL1Simulation(
  grammar: Grammar,
  analysis: LL1AnalysisResult,
  inputStr: string
): SimulationStep[] {
  const steps: SimulationStep[] = [];
  const rawTokens = inputStr.trim().split(/\s+/).filter(Boolean);
  const inputBuffer = [...rawTokens, EOF_SYMBOL];

  let currentIndex = 0;
  const stack: string[] = [EOF_SYMBOL, grammar.startSymbol];

  let nodeIdGen = 0;
  const rootNode: InternalTreeNode = {
    id: `node-${nodeIdGen++}`,
    label: grammar.startSymbol,
    isTerminal: false,
    status: 'active',
    children: [],
  };

  // Node stack parallel to symbol stack
  const nodeStack: (InternalTreeNode | null)[] = [null, rootNode];

  // Helper to record step
  const recordStep = (
    actionType: SimulationStep['actionType'],
    actionDescription: string,
    ruleApplied: string | undefined,
    activeCell: { row: string | number; col: string } | null,
    status: 'running' | 'accepted' | 'error'
  ) => {
    const { nodes, edges } = layoutTreeForest([cloneInternalTree(rootNode)]);

    steps.push({
      stepNumber: steps.length,
      stack: [...stack], // String array for LL(1)
      inputTokens: buildTokens(inputBuffer, currentIndex),
      currentIndex,
      activeCell,
      actionDescription,
      actionType,
      ruleApplied,
      status,
      treeNodes: nodes,
      treeEdges: edges,
      tree: toParseTreeNode(rootNode),
    });
  };

  // Step 0: Initialize
  const initialLookahead = inputBuffer[0] || EOF_SYMBOL;
  recordStep(
    'PREDICT',
    `Initialize LL(1) Parser: Stack initialized with bottom marker '$' and start symbol '${grammar.startSymbol}'.`,
    'Start',
    { row: grammar.startSymbol, col: initialLookahead },
    'running'
  );

  const MAX_STEPS = 60;
  let iterations = 0;

  while (stack.length > 0 && iterations++ < MAX_STEPS) {
    const top = stack[stack.length - 1];
    const topNode = nodeStack[nodeStack.length - 1];
    const lookahead = inputBuffer[currentIndex] || EOF_SYMBOL;

    // Acceptance condition
    if (top === EOF_SYMBOL && lookahead === EOF_SYMBOL) {
      stack.pop();
      nodeStack.pop();
      if (topNode) topNode.status = 'completed';

      recordStep(
        'ACCEPT',
        `Parse Successful! Stack contains only '$' and input reached EOF. Derivation accepted by LL(1) grammar.`,
        'Accept',
        null,
        'accepted'
      );
      break;
    }

    // Terminal on stack top: Match
    if (!grammar.nonTerminals.includes(top)) {
      if (top === lookahead) {
        stack.pop();
        nodeStack.pop();
        if (topNode) {
          topNode.status = 'completed';
          topNode.isTerminal = true;
        }
        currentIndex++;

        const nextLookahead = inputBuffer[currentIndex] || EOF_SYMBOL;
        recordStep(
          'MATCH',
          `Match terminal '${top}': Popped '${top}' from stack, advanced lookahead to '${nextLookahead}'.`,
          `Match '${top}'`,
          null,
          'running'
        );
      } else {
        recordStep(
          'ERROR',
          `Syntax Error: Stack top terminal '${top}' does not match lookahead token '${lookahead}'.`,
          'Error',
          null,
          'error'
        );
        break;
      }
      continue;
    }

    // Non-terminal on stack top: Predict using table M[top, lookahead]
    const candidates = analysis.table[top]?.[lookahead] || [];

    if (candidates.length === 0) {
      recordStep(
        'ERROR',
        `Syntax Error: Blank entry in parsing table M[${top}, '${lookahead}']. Parse rejected.`,
        'Error',
        { row: top, col: lookahead },
        'error'
      );
      break;
    }

    const rule = candidates[0];
    stack.pop();
    nodeStack.pop();

    if (topNode) {
      topNode.status = 'completed';
    }

    // Expand tree downwards (Root-to-Leaf)
    const newChildNodes: InternalTreeNode[] = [];
    if (rule.isEpsilon || (rule.body.length === 1 && rule.body[0] === EPSILON)) {
      const epsNode: InternalTreeNode = {
        id: `node-${nodeIdGen++}`,
        label: EPSILON,
        isTerminal: true,
        status: 'completed',
        children: [],
      };
      if (topNode) topNode.children.push(epsNode);
    } else {
      for (const sym of rule.body) {
        const isTerm = !grammar.nonTerminals.includes(sym);
        const child: InternalTreeNode = {
          id: `node-${nodeIdGen++}`,
          label: sym,
          isTerminal: isTerm,
          status: 'pending',
          children: [],
        };
        newChildNodes.push(child);
        if (topNode) topNode.children.push(child);
      }

      // Push to stack in reverse order
      for (let i = rule.body.length - 1; i >= 0; i--) {
        stack.push(rule.body[i]);
        nodeStack.push(newChildNodes[i]);
      }
      if (nodeStack[nodeStack.length - 1]) {
        nodeStack[nodeStack.length - 1]!.status = 'active';
      }
    }

    recordStep(
      'PREDICT',
      `Expand ${rule.raw} using table M[${top}, '${lookahead}']${
        candidates.length > 1 ? ` (Warning: LL(1) Conflict, ${candidates.length} rules match)` : ''
      }.`,
      rule.raw,
      { row: top, col: lookahead },
      'running'
    );
  }

  return steps;
}

/**
 * Generates step-by-step execution snapshots for LR(0) Bottom-Up parsing
 * Progressively builds the tree from LEAF to ROOT (shift terminals, group into parents on reduce)
 */
export function generateLR0Simulation(
  _grammar: Grammar,
  analysis: LR0AnalysisResult,
  inputStr: string
): SimulationStep[] {
  const steps: SimulationStep[] = [];
  const rawTokens = inputStr.trim().split(/\s+/).filter(Boolean);
  const inputBuffer = [...rawTokens, EOF_SYMBOL];

  let currentIndex = 0;
  // Interleaved stack representation: { state: number, symbol?: string }
  const stack: LR0StackFrame[] = [{ state: 0, symbol: '$' }];

  // Forest of tree nodes built bottom-up
  const forest: InternalTreeNode[] = [];
  let nodeIdGen = 0;

  const recordStep = (
    actionType: SimulationStep['actionType'],
    actionDescription: string,
    ruleApplied: string | undefined,
    activeCell: { row: string | number; col: string } | null,
    status: 'running' | 'accepted' | 'error'
  ) => {
    const { nodes, edges } = layoutTreeForest(forest.map(cloneInternalTree));

    const treeStatus: 'active' | 'completed' = status === 'accepted' ? 'completed' : 'active';
    const finalTree: ParseTreeNode = forest.length === 1 ? toParseTreeNode(forest[0]) : {
      id: 'lr-forest-root',
      name: 'Forest',
      status: treeStatus,
      children: forest.map(toParseTreeNode),
    };

    steps.push({
      stepNumber: steps.length,
      stack: stack.map((s) => ({ state: s.state, symbol: s.symbol })), // Interleaved objects for LR(0)
      inputTokens: buildTokens(inputBuffer, currentIndex),
      currentIndex,
      activeCell,
      actionDescription,
      actionType,
      ruleApplied,
      status,
      treeNodes: nodes,
      treeEdges: edges,
      tree: finalTree,
    });
  };

  // Step 0: Initialize
  const initialLookahead = inputBuffer[0] || EOF_SYMBOL;
  const initialActions = analysis.action[0]?.[initialLookahead] || [];
  const firstAction = initialActions[0];

  recordStep(
    'SHIFT',
    `Initialize LR(0) Parser in state 0. Current token is '${initialLookahead}'. Table Action[0, '${initialLookahead}'] = ${
      initialActions.length > 1
        ? initialActions.map((a) => a.text).join(' / ')
        : firstAction
        ? firstAction.text
        : 'error'
    }.`,
    firstAction ? firstAction.text : 'Init',
    { row: 0, col: initialLookahead },
    'running'
  );

  const MAX_STEPS = 60;
  let iterations = 0;

  while (iterations++ < MAX_STEPS) {
    const currentState = stack[stack.length - 1].state;
    const lookahead = inputBuffer[currentIndex] || EOF_SYMBOL;

    const actionEntries = analysis.action[currentState]?.[lookahead] || [];

    if (actionEntries.length === 0) {
      recordStep(
        'ERROR',
        `Syntax Error: Blank entry in Action[${currentState}, '${lookahead}']. Parse rejected.`,
        'Error',
        { row: currentState, col: lookahead },
        'error'
      );
      break;
    }

    if (actionEntries.length > 1) {
      const hasShift = actionEntries.some((e) => e.type === 'shift');
      const hasReduce = actionEntries.some((e) => e.type === 'reduce');
      const conflictKind = hasShift && hasReduce ? 'Shift/Reduce' : 'Reduce/Reduce';
      recordStep(
        'ERROR',
        `LR(0) ${conflictKind} Conflict at Action[${currentState}, '${lookahead}']: Multiple actions (${actionEntries
          .map((e) => e.text)
          .join(' / ')}). Parse halted.`,
        'Conflict',
        { row: currentState, col: lookahead },
        'error'
      );
      break;
    }

    const action = actionEntries[0];

    // Case 1: ACCEPT
    if (action.type === 'accept') {
      if (forest.length > 0) {
        forest[forest.length - 1].status = 'completed';
      }

      recordStep(
        'ACCEPT',
        `ACCEPT: Action[${currentState}, '$'] = accept. Valid LR(0) derivation completed.`,
        'ACCEPT',
        { row: currentState, col: EOF_SYMBOL },
        'accepted'
      );
      break;
    }

    // Case 2: SHIFT
    if (action.type === 'shift') {
      const targetState = action.target!;
      stack.push({ state: targetState, symbol: lookahead });

      // Create a new leaf terminal node in the bottom-up forest
      const leafNode: InternalTreeNode = {
        id: `node-${nodeIdGen++}`,
        label: lookahead,
        isTerminal: true,
        status: 'completed',
        children: [],
      };
      forest.push(leafNode);

      currentIndex++;
      const nextLookahead = inputBuffer[currentIndex] || EOF_SYMBOL;

      recordStep(
        'SHIFT',
        `Shift to State ${targetState}: Shifted token '${lookahead}', next lookahead '${nextLookahead}'.`,
        action.text,
        { row: targetState, col: nextLookahead },
        'running'
      );
      continue;
    }

    // Case 3: REDUCE (Leaf-to-Root Grouping)
    if (action.type === 'reduce') {
      const prod = action.production!;
      const popCount = prod.isEpsilon ? 0 : prod.body.length;

      // Pop state frames and pop matching child nodes from forest
      const childNodes: InternalTreeNode[] = [];
      for (let i = 0; i < popCount; i++) {
        stack.pop();
        if (forest.length > 0) {
          childNodes.unshift(forest.pop()!);
        }
      }

      const topState = stack[stack.length - 1].state;
      const gotoState = analysis.goto[topState]?.[prod.head];

      if (gotoState === null || gotoState === undefined) {
        recordStep(
          'ERROR',
          `Goto Error: No valid transition GOTO[${topState}, ${prod.head}].`,
          'Goto Error',
          null,
          'error'
        );
        break;
      }

      // Push reduced non-terminal and goto state
      stack.push({ state: gotoState, symbol: prod.head });

      // Create parent node grouping the popped children
      const parentNode: InternalTreeNode = {
        id: `node-${nodeIdGen++}`,
        label: prod.head,
        isTerminal: false,
        status: 'completed',
        children: childNodes,
      };

      if (prod.isEpsilon) {
        parentNode.children.push({
          id: `node-${nodeIdGen++}`,
          label: EPSILON,
          isTerminal: true,
          status: 'completed',
          children: [],
        });
      }

      forest.push(parentNode);

      recordStep(
        'REDUCE',
        `Reduce by ${prod.head} -> ${prod.body.join(' ')}: Grouped ${popCount} symbol(s), GOTO[${topState}, ${prod.head}] = ${gotoState}.`,
        action.text,
        { row: gotoState, col: lookahead },
        'running'
      );
      continue;
    }

    break;
  }

  return steps;
}
