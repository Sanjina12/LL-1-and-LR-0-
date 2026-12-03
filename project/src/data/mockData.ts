import type { GrammarPreset, FirstFollowSet, LL1Table, LR0Table, ParseStep } from '../types/parser';

// ================= PRESETS =================
export const PRESETS: GrammarPreset[] = [
  {
    id: 'll1-arithmetic',
    name: 'LL(1) Arithmetic Expressions',
    mode: 'LL1',
    category: 'LL1',
    description: 'Classic LL(1) non-left-recursive grammar for arithmetic operations with + and *.',
    grammar: `E  -> T E'
E' -> + T E' | ε
T  -> F T'
T' -> * F T' | ε
F  -> ( E ) | id`,
    defaultInput: 'id + id * id',
    sampleInputs: ['id + id * id', '( id + id ) * id'],
  },
  {
    id: 'll1-booleans',
    name: 'LL(1) Boolean Logic',
    mode: 'LL1',
    category: 'LL1',
    description: 'Boolean propositional logic parser with AND, OR and NOT.',
    grammar: `B  -> C B'
B' -> or C B' | ε
C  -> D C'
C' -> and D C' | ε
D  -> not D | ( B ) | true | false`,
    defaultInput: 'true and ( false or true )',
    sampleInputs: ['true and ( false or true )', 'not true or false'],
  },
  {
    id: 'lr0-parens',
    name: 'LR(0) Balanced Parentheses',
    mode: 'LR0',
    category: 'LR0',
    description: 'LR(0) grammar for balanced parentheses around terminal a.',
    grammar: `S -> ( S ) | a`,
    defaultInput: '( a )',
    sampleInputs: ['( a )', '( ( a ) )'],
  },
  {
    id: 'lr0-concat',
    name: 'LR(0) Simple Concatenation',
    mode: 'LR0',
    category: 'LR0',
    description: 'Non-left-recursive concatenation handled cleanly by LR(0) shift-reduce.',
    grammar: `S -> A B
A -> a
B -> b`,
    defaultInput: 'a b',
    sampleInputs: ['a b'],
  },
];

// ================= LL(1) FIRST & FOLLOW =================
export const LL1_FIRST_FOLLOW: FirstFollowSet[] = [
  {
    symbol: 'E',
    first: ['(', 'id'],
    follow: [')', '$'],
    isNullable: false,
  },
  {
    symbol: "E'",
    first: ['+', 'ε'],
    follow: [')', '$'],
    isNullable: true,
  },
  {
    symbol: 'T',
    first: ['(', 'id'],
    follow: ['+', ')', '$'],
    isNullable: false,
  },
  {
    symbol: "T'",
    first: ['*', 'ε'],
    follow: ['+', ')', '$'],
    isNullable: true,
  },
  {
    symbol: 'F',
    first: ['(', 'id'],
    follow: ['*', '+', ')', '$'],
    isNullable: false,
  },
];

// ================= LR(1) FIRST & FOLLOW =================
export const LR1_FIRST_FOLLOW: FirstFollowSet[] = [
  {
    symbol: "S'",
    first: ['*', 'id'],
    follow: ['$'],
    isNullable: false,
  },
  {
    symbol: 'S',
    first: ['*', 'id'],
    follow: ['$'],
    isNullable: false,
  },
  {
    symbol: 'L',
    first: ['*', 'id'],
    follow: ['=', '$'],
    isNullable: false,
  },
  {
    symbol: 'R',
    first: ['*', 'id'],
    follow: ['=', '$'],
    isNullable: false,
  },
];

// ================= LL(1) PARSING TABLE =================
export const LL1_PARSING_TABLE: LL1Table = {
  terminals: ['id', '+', '*', '(', ')', '$'],
  nonTerminals: ['E', "E'", 'T', "T'", 'F'],
  table: {
    'E': {
      'id': "T E'",
      '+': null,
      '*': null,
      '(': "T E'",
      ')': null,
      '$': null,
    },
    "E'": {
      'id': null,
      '+': "+ T E'",
      '*': null,
      '(': null,
      ')': 'ε',
      '$': 'ε',
    },
    'T': {
      'id': "F T'",
      '+': null,
      '*': null,
      '(': "F T'",
      ')': null,
      '$': null,
    },
    "T'": {
      'id': null,
      '+': 'ε',
      '*': "* F T'",
      '(': null,
      ')': 'ε',
      '$': 'ε',
    },
    'F': {
      'id': 'id',
      '+': null,
      '*': null,
      '(': '( E )',
      ')': null,
      '$': null,
    },
  },
};

// ================= LR(0) PARSING TABLE =================
export const LR1_PARSING_TABLE: LR0Table = {
  actionHeaders: ['*', 'id', '=', '$'],
  gotoHeaders: ['S', 'L', 'R'],
  states: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  action: {
    0: {
      '*': { type: 'shift', target: 4, text: 's4' },
      'id': { type: 'shift', target: 5, text: 's5' },
      '=': null,
      '$': null,
    },
    1: {
      '*': null,
      'id': null,
      '=': null,
      '$': { type: 'accept', text: 'acc' },
    },
    2: {
      '*': null,
      'id': null,
      '=': { type: 'shift', target: 6, text: 's6' },
      '$': { type: 'reduce', target: 3, text: 'r3 (R→L)' },
    },
    3: {
      '*': null,
      'id': null,
      '=': null,
      '$': { type: 'reduce', target: 2, text: 'r2 (S→R)' },
    },
    4: {
      '*': { type: 'shift', target: 4, text: 's4' },
      'id': { type: 'shift', target: 5, text: 's5' },
      '=': null,
      '$': null,
    },
    5: {
      '*': null,
      'id': null,
      '=': { type: 'reduce', target: 5, text: 'r5 (L→id)' },
      '$': { type: 'reduce', target: 5, text: 'r5 (L→id)' },
    },
    6: {
      '*': { type: 'shift', target: 4, text: 's4' },
      'id': { type: 'shift', target: 5, text: 's5' },
      '=': null,
      '$': null,
    },
    7: {
      '*': null,
      'id': null,
      '=': { type: 'reduce', target: 4, text: 'r4 (L→*R)' },
      '$': { type: 'reduce', target: 4, text: 'r4 (L→*R)' },
    },
    8: {
      '*': null,
      'id': null,
      '=': { type: 'reduce', target: 6, text: 'r6 (R→L)' },
      '$': { type: 'reduce', target: 6, text: 'r6 (R→L)' },
    },
    9: {
      '*': null,
      'id': null,
      '=': null,
      '$': { type: 'reduce', target: 1, text: 'r1 (S→L=R)' },
    },
  },
  goto: {
    0: { 'S': 1, 'L': 2, 'R': 3 },
    1: { 'S': null, 'L': null, 'R': null },
    2: { 'S': null, 'L': null, 'R': null },
    3: { 'S': null, 'L': null, 'R': null },
    4: { 'S': null, 'L': 8, 'R': 7 },
    5: { 'S': null, 'L': null, 'R': null },
    6: { 'S': null, 'L': 8, 'R': 9 },
    7: { 'S': null, 'L': null, 'R': null },
    8: { 'S': null, 'L': null, 'R': null },
    9: { 'S': null, 'L': null, 'R': null },
  },
};

// ================= LL(1) EXECUTION TRACE =================
export const LL1_STEPS: ParseStep[] = [
  {
    stepNumber: 0,
    actionType: 'PREDICT',
    actionDescription: 'Initialize parser: Stack pushed with bottom marker $ and start symbol E.',
    ruleApplied: 'Initial State',
    stack: ['$', 'E'],
    inputRemaining: 'id + id * id $',
    lookahead: 'id',
    inputIndex: 0,
    highlightedCell: { row: 'E', col: 'id' },
    tree: {
      id: 'root-0',
      name: 'E',
      status: 'active',
      children: [],
    },
  },
  {
    stepNumber: 1,
    actionType: 'PREDICT',
    actionDescription: "Apply rule M[E, id]: Replace E with T E'",
    ruleApplied: "E -> T E'",
    stack: ['$', "E'", 'T'],
    inputRemaining: 'id + id * id $',
    lookahead: 'id',
    inputIndex: 0,
    highlightedCell: { row: 'E', col: 'id' },
    tree: {
      id: 'root-1',
      name: 'E',
      status: 'completed',
      children: [
        { id: 't-1', name: 'T', status: 'active', children: [] },
        { id: 'ep-1', name: "E'", status: 'pending', children: [] },
      ],
    },
  },
  {
    stepNumber: 2,
    actionType: 'PREDICT',
    actionDescription: "Apply rule M[T, id]: Replace T with F T'",
    ruleApplied: "T -> F T'",
    stack: ['$', "E'", "T'", 'F'],
    inputRemaining: 'id + id * id $',
    lookahead: 'id',
    inputIndex: 0,
    highlightedCell: { row: 'T', col: 'id' },
    tree: {
      id: 'root-2',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-2',
          name: 'T',
          status: 'completed',
          children: [
            { id: 'f-2', name: 'F', status: 'active', children: [] },
            { id: 'tp-2', name: "T'", status: 'pending', children: [] },
          ],
        },
        { id: 'ep-2', name: "E'", status: 'pending', children: [] },
      ],
    },
  },
  {
    stepNumber: 3,
    actionType: 'PREDICT',
    actionDescription: 'Apply rule M[F, id]: Replace F with id',
    ruleApplied: 'F -> id',
    stack: ['$', "E'", "T'", 'id'],
    inputRemaining: 'id + id * id $',
    lookahead: 'id',
    inputIndex: 0,
    highlightedCell: { row: 'F', col: 'id' },
    tree: {
      id: 'root-3',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-3',
          name: 'T',
          status: 'completed',
          children: [
            {
              id: 'f-3',
              name: 'F',
              status: 'completed',
              children: [{ id: 'id-3', name: 'id', isTerminal: true, status: 'active' }],
            },
            { id: 'tp-3', name: "T'", status: 'pending', children: [] },
          ],
        },
        { id: 'ep-3', name: "E'", status: 'pending', children: [] },
      ],
    },
  },
  {
    stepNumber: 4,
    actionType: 'MATCH',
    actionDescription: 'Matched terminal token "id": Popped "id" from stack, advance lookahead to "+".',
    ruleApplied: 'Match Terminal',
    stack: ['$', "E'", "T'"],
    inputRemaining: '+ id * id $',
    lookahead: '+',
    inputIndex: 1,
    tree: {
      id: 'root-4',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-4',
          name: 'T',
          status: 'completed',
          children: [
            {
              id: 'f-4',
              name: 'F',
              status: 'completed',
              children: [{ id: 'id-4', name: 'id', isTerminal: true, status: 'completed' }],
            },
            { id: 'tp-4', name: "T'", status: 'active', children: [] },
          ],
        },
        { id: 'ep-4', name: "E'", status: 'pending', children: [] },
      ],
    },
  },
  {
    stepNumber: 5,
    actionType: 'PREDICT',
    actionDescription: "Apply rule M[T', +]: Replace T' with ε (epsilon production)",
    ruleApplied: "T' -> ε",
    stack: ['$', "E'"],
    inputRemaining: '+ id * id $',
    lookahead: '+',
    inputIndex: 1,
    highlightedCell: { row: "T'", col: '+' },
    tree: {
      id: 'root-5',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-5',
          name: 'T',
          status: 'completed',
          children: [
            {
              id: 'f-5',
              name: 'F',
              status: 'completed',
              children: [{ id: 'id-5', name: 'id', isTerminal: true, status: 'completed' }],
            },
            {
              id: 'tp-5',
              name: "T'",
              status: 'completed',
              children: [{ id: 'eps-5', name: 'ε', isTerminal: true, status: 'completed' }],
            },
          ],
        },
        { id: 'ep-5', name: "E'", status: 'active', children: [] },
      ],
    },
  },
  {
    stepNumber: 6,
    actionType: 'PREDICT',
    actionDescription: "Apply rule M[E', +]: Replace E' with + T E'",
    ruleApplied: "E' -> + T E'",
    stack: ['$', "E'", 'T', '+'],
    inputRemaining: '+ id * id $',
    lookahead: '+',
    inputIndex: 1,
    highlightedCell: { row: "E'", col: '+' },
    tree: {
      id: 'root-6',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-6',
          name: 'T',
          status: 'completed',
          children: [
            { id: 'f-6', name: 'F', status: 'completed', children: [{ id: 'id-6', name: 'id', isTerminal: true, status: 'completed' }] },
            { id: 'tp-6', name: "T'", status: 'completed', children: [{ id: 'eps-6', name: 'ε', isTerminal: true, status: 'completed' }] },
          ],
        },
        {
          id: 'ep-6',
          name: "E'",
          status: 'completed',
          children: [
            { id: 'plus-6', name: '+', isTerminal: true, status: 'active' },
            { id: 't2-6', name: 'T', status: 'pending', children: [] },
            { id: 'ep2-6', name: "E'", status: 'pending', children: [] },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 7,
    actionType: 'MATCH',
    actionDescription: 'Matched terminal token "+": Popped "+" from stack, advance lookahead to "id".',
    ruleApplied: 'Match Terminal',
    stack: ['$', "E'", 'T'],
    inputRemaining: 'id * id $',
    lookahead: 'id',
    inputIndex: 2,
    tree: {
      id: 'root-7',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-7',
          name: 'T',
          status: 'completed',
          children: [
            { id: 'f-7', name: 'F', status: 'completed', children: [{ id: 'id-7', name: 'id', isTerminal: true, status: 'completed' }] },
            { id: 'tp-7', name: "T'", status: 'completed', children: [{ id: 'eps-7', name: 'ε', isTerminal: true, status: 'completed' }] },
          ],
        },
        {
          id: 'ep-7',
          name: "E'",
          status: 'completed',
          children: [
            { id: 'plus-7', name: '+', isTerminal: true, status: 'completed' },
            { id: 't2-7', name: 'T', status: 'active', children: [] },
            { id: 'ep2-7', name: "E'", status: 'pending', children: [] },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 8,
    actionType: 'PREDICT',
    actionDescription: "Apply rule M[T, id]: Replace T with F T'",
    ruleApplied: "T -> F T'",
    stack: ['$', "E'", "T'", 'F'],
    inputRemaining: 'id * id $',
    lookahead: 'id',
    inputIndex: 2,
    highlightedCell: { row: 'T', col: 'id' },
    tree: {
      id: 'root-8',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-8',
          name: 'T',
          status: 'completed',
          children: [
            { id: 'f-8', name: 'F', status: 'completed', children: [{ id: 'id-8', name: 'id', isTerminal: true, status: 'completed' }] },
            { id: 'tp-8', name: "T'", status: 'completed', children: [{ id: 'eps-8', name: 'ε', isTerminal: true, status: 'completed' }] },
          ],
        },
        {
          id: 'ep-8',
          name: "E'",
          status: 'completed',
          children: [
            { id: 'plus-8', name: '+', isTerminal: true, status: 'completed' },
            {
              id: 't2-8',
              name: 'T',
              status: 'completed',
              children: [
                { id: 'f2-8', name: 'F', status: 'active', children: [] },
                { id: 'tp2-8', name: "T'", status: 'pending', children: [] },
              ],
            },
            { id: 'ep2-8', name: "E'", status: 'pending', children: [] },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 9,
    actionType: 'MATCH',
    actionDescription: 'Matched terminal "id", then expanded T\' to * F T\' and matched "*".',
    ruleApplied: 'F -> id; Match; T\' -> * F T\'',
    stack: ['$', "E'", "T'", 'F'],
    inputRemaining: 'id $',
    lookahead: 'id',
    inputIndex: 4,
    tree: {
      id: 'root-9',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-9',
          name: 'T',
          status: 'completed',
          children: [
            { id: 'f-9', name: 'F', status: 'completed', children: [{ id: 'id-9', name: 'id', isTerminal: true, status: 'completed' }] },
            { id: 'tp-9', name: "T'", status: 'completed', children: [{ id: 'eps-9', name: 'ε', isTerminal: true, status: 'completed' }] },
          ],
        },
        {
          id: 'ep-9',
          name: "E'",
          status: 'completed',
          children: [
            { id: 'plus-9', name: '+', isTerminal: true, status: 'completed' },
            {
              id: 't2-9',
              name: 'T',
              status: 'completed',
              children: [
                { id: 'f2-9', name: 'F', status: 'completed', children: [{ id: 'id2-9', name: 'id', isTerminal: true, status: 'completed' }] },
                {
                  id: 'tp2-9',
                  name: "T'",
                  status: 'completed',
                  children: [
                    { id: 'star-9', name: '*', isTerminal: true, status: 'completed' },
                    { id: 'f3-9', name: 'F', status: 'active', children: [] },
                    { id: 'tp3-9', name: "T'", status: 'pending', children: [] },
                  ],
                },
              ],
            },
            { id: 'ep2-9', name: "E'", status: 'pending', children: [] },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 10,
    actionType: 'ACCEPT',
    actionDescription: 'Parse successful! Stack contains $ and remaining input is $. The input string was validated by LL(1).',
    ruleApplied: 'Accept',
    stack: ['$'],
    inputRemaining: '$',
    lookahead: '$',
    inputIndex: 5,
    tree: {
      id: 'root-final',
      name: 'E',
      status: 'completed',
      children: [
        {
          id: 't-final',
          name: 'T',
          status: 'completed',
          children: [
            { id: 'f-f', name: 'F', status: 'completed', children: [{ id: 'id-f1', name: 'id', isTerminal: true, status: 'completed' }] },
            { id: 'tp-f', name: "T'", status: 'completed', children: [{ id: 'eps-f1', name: 'ε', isTerminal: true, status: 'completed' }] },
          ],
        },
        {
          id: 'ep-final',
          name: "E'",
          status: 'completed',
          children: [
            { id: 'plus-f', name: '+', isTerminal: true, status: 'completed' },
            {
              id: 't2-final',
              name: 'T',
              status: 'completed',
              children: [
                { id: 'f2-f', name: 'F', status: 'completed', children: [{ id: 'id-f2', name: 'id', isTerminal: true, status: 'completed' }] },
                {
                  id: 'tp2-final',
                  name: "T'",
                  status: 'completed',
                  children: [
                    { id: 'star-f', name: '*', isTerminal: true, status: 'completed' },
                    { id: 'f3-f', name: 'F', status: 'completed', children: [{ id: 'id-f3', name: 'id', isTerminal: true, status: 'completed' }] },
                    { id: 'tp3-f', name: "T'", status: 'completed', children: [{ id: 'eps-f2', name: 'ε', isTerminal: true, status: 'completed' }] },
                  ],
                },
              ],
            },
            { id: 'ep2-final', name: "E'", status: 'completed', children: [{ id: 'eps-f3', name: 'ε', isTerminal: true, status: 'completed' }] },
          ],
        },
      ],
    },
  },
];

// ================= LR(1) EXECUTION TRACE =================
export const LR1_STEPS: ParseStep[] = [
  {
    stepNumber: 0,
    actionType: 'SHIFT',
    actionDescription: 'Initialize state 0 on stack. Lookahead is "*". Action table Action[0, *] = s4 (Shift state 4).',
    ruleApplied: 'Shift 4',
    stack: ['$ 0'],
    inputRemaining: '* id = id $',
    lookahead: '*',
    inputIndex: 0,
    highlightedCell: { row: 0, col: '*' },
    tree: {
      id: 'lr-root-0',
      name: 'Forest',
      status: 'active',
      children: [],
    },
  },
  {
    stepNumber: 1,
    actionType: 'SHIFT',
    actionDescription: 'Shifted "*" and pushed state 4 to stack. Lookahead is now "id". Action[4, id] = s5.',
    ruleApplied: 'Shift 5',
    stack: ['$ 0', '* 4'],
    inputRemaining: 'id = id $',
    lookahead: 'id',
    inputIndex: 1,
    highlightedCell: { row: 4, col: 'id' },
    tree: {
      id: 'lr-root-1',
      name: 'Forest',
      status: 'active',
      children: [{ id: 'lr-star-1', name: '*', isTerminal: true, status: 'completed' }],
    },
  },
  {
    stepNumber: 2,
    actionType: 'REDUCE',
    actionDescription: 'Shifted "id" and state 5. Action[5, =] = r5 (Reduce by rule 5: L -> id). Pop 1 symbol.',
    ruleApplied: 'Reduce L -> id',
    stack: ['$ 0', '* 4', 'id 5'],
    inputRemaining: '= id $',
    lookahead: '=',
    inputIndex: 2,
    highlightedCell: { row: 5, col: '=' },
    tree: {
      id: 'lr-root-2',
      name: 'Forest',
      status: 'active',
      children: [
        { id: 'lr-star-2', name: '*', isTerminal: true, status: 'completed' },
        { id: 'lr-id-2', name: 'id', isTerminal: true, status: 'active' },
      ],
    },
  },
  {
    stepNumber: 3,
    actionType: 'REDUCE',
    actionDescription: 'Reduced to L. Look up Goto[4, L] = 8. Then Action[8, =] = r6 (Reduce by rule 6: R -> L).',
    ruleApplied: 'Goto[4, L] = 8; Reduce R -> L',
    stack: ['$ 0', '* 4', 'L 8'],
    inputRemaining: '= id $',
    lookahead: '=',
    inputIndex: 2,
    highlightedCell: { row: 8, col: '=' },
    tree: {
      id: 'lr-root-3',
      name: 'Forest',
      status: 'active',
      children: [
        { id: 'lr-star-3', name: '*', isTerminal: true, status: 'completed' },
        {
          id: 'lr-r-3',
          name: 'R',
          status: 'completed',
          children: [
            {
              id: 'lr-l-3',
              name: 'L',
              status: 'completed',
              children: [{ id: 'lr-id-3', name: 'id', isTerminal: true, status: 'completed' }],
            },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 4,
    actionType: 'REDUCE',
    actionDescription: 'Reduced to R. Goto[4, R] = 7. Next Action[7, =] = r4 (Reduce by rule 4: L -> * R). Pop 2 symbols (*, R).',
    ruleApplied: 'Reduce L -> * R',
    stack: ['$ 0', '* 4', 'R 7'],
    inputRemaining: '= id $',
    lookahead: '=',
    inputIndex: 2,
    highlightedCell: { row: 7, col: '=' },
    tree: {
      id: 'lr-root-4',
      name: 'Forest',
      status: 'active',
      children: [
        {
          id: 'lr-l-4',
          name: 'L',
          status: 'completed',
          children: [
            { id: 'lr-star-4', name: '*', isTerminal: true, status: 'completed' },
            {
              id: 'lr-r-4',
              name: 'R',
              status: 'completed',
              children: [
                {
                  id: 'lr-l4-inner',
                  name: 'L',
                  status: 'completed',
                  children: [{ id: 'lr-id-4', name: 'id', isTerminal: true, status: 'completed' }],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 5,
    actionType: 'SHIFT',
    actionDescription: 'Pushed L and Goto[0, L] = 2. Action[2, =] = s6 (Shift "=" and state 6).',
    ruleApplied: 'Shift 6',
    stack: ['$ 0', 'L 2'],
    inputRemaining: '= id $',
    lookahead: '=',
    inputIndex: 2,
    highlightedCell: { row: 2, col: '=' },
    tree: {
      id: 'lr-root-5',
      name: 'Forest',
      status: 'active',
      children: [
        {
          id: 'lr-l-5',
          name: 'L',
          status: 'completed',
          children: [
            { id: 'lr-star-5', name: '*', isTerminal: true, status: 'completed' },
            { id: 'lr-r-5', name: 'R', status: 'completed', children: [{ id: 'lr-id-5', name: 'id', isTerminal: true, status: 'completed' }] },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 6,
    actionType: 'SHIFT',
    actionDescription: 'Shifted "=" to stack. Stack is now [$ 0, L 2, = 6]. Lookahead is "id". Action[6, id] = s5.',
    ruleApplied: 'Shift 5',
    stack: ['$ 0', 'L 2', '= 6'],
    inputRemaining: 'id $',
    lookahead: 'id',
    inputIndex: 3,
    highlightedCell: { row: 6, col: 'id' },
    tree: {
      id: 'lr-root-6',
      name: 'Forest',
      status: 'active',
      children: [
        {
          id: 'lr-l-6',
          name: 'L',
          status: 'completed',
          children: [
            { id: 'lr-star-6', name: '*', isTerminal: true, status: 'completed' },
            { id: 'lr-r-6', name: 'R', status: 'completed', children: [{ id: 'lr-id-6', name: 'id', isTerminal: true, status: 'completed' }] },
          ],
        },
        { id: 'lr-eq-6', name: '=', isTerminal: true, status: 'completed' },
      ],
    },
  },
  {
    stepNumber: 7,
    actionType: 'REDUCE',
    actionDescription: 'Shifted "id 5". Action[5, $] = r5 (Reduce L -> id). Goto[6, L] = 8. Action[8, $] = r6 (Reduce R -> L).',
    ruleApplied: 'Reduce R -> L',
    stack: ['$ 0', 'L 2', '= 6', 'R 9'],
    inputRemaining: '$',
    lookahead: '$',
    inputIndex: 4,
    highlightedCell: { row: 9, col: '$' },
    tree: {
      id: 'lr-root-7',
      name: 'Forest',
      status: 'active',
      children: [
        {
          id: 'lr-l-7',
          name: 'L',
          status: 'completed',
          children: [
            { id: 'lr-star-7', name: '*', isTerminal: true, status: 'completed' },
            { id: 'lr-r-7', name: 'R', status: 'completed', children: [{ id: 'lr-id-7', name: 'id', isTerminal: true, status: 'completed' }] },
          ],
        },
        { id: 'lr-eq-7', name: '=', isTerminal: true, status: 'completed' },
        {
          id: 'lr-r-7',
          name: 'R',
          status: 'completed',
          children: [
            {
              id: 'lr-l-r7',
              name: 'L',
              status: 'completed',
              children: [{ id: 'lr-id-r7', name: 'id', isTerminal: true, status: 'completed' }],
            },
          ],
        },
      ],
    },
  },
  {
    stepNumber: 8,
    actionType: 'ACCEPT',
    actionDescription: 'Action[9, $] = r1 (Reduce S -> L = R). Stack reduces to S. Goto[0, S] = 1. Action[1, $] = accept! Input string is valid LR(1).',
    ruleApplied: 'Accept (acc)',
    stack: ['$ 0', 'S 1'],
    inputRemaining: '$',
    lookahead: '$',
    inputIndex: 4,
    highlightedCell: { row: 1, col: '$' },
    tree: {
      id: 'lr-root-final',
      name: 'S',
      status: 'completed',
      children: [
        {
          id: 'final-l',
          name: 'L',
          status: 'completed',
          children: [
            { id: 'final-star', name: '*', isTerminal: true, status: 'completed' },
            { id: 'final-r-inner', name: 'R', status: 'completed', children: [{ id: 'final-l-inner', name: 'L', status: 'completed', children: [{ id: 'final-id1', name: 'id', isTerminal: true, status: 'completed' }] }] },
          ],
        },
        { id: 'final-eq', name: '=', isTerminal: true, status: 'completed' },
        {
          id: 'final-r',
          name: 'R',
          status: 'completed',
          children: [
            {
              id: 'final-r-l',
              name: 'L',
              status: 'completed',
              children: [{ id: 'final-id2', name: 'id', isTerminal: true, status: 'completed' }],
            },
          ],
        },
      ],
    },
  },
];
