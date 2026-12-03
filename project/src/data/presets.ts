import type { ParserMode } from '../types/parser';

export interface PresetGrammar {
  id: string;
  name: string;
  mode: ParserMode;
  category: 'LL1' | 'LR0';
  description: string;
  grammar: string;
  defaultInput: string;
  sampleInputs: string[];
}

export const PRESET_GRAMMARS: PresetGrammar[] = [
  // ================= CATEGORY A: LL(1) SIMPLE GRAMMARS (6 PRESETS) =================
  {
    id: 'll1-basic-addition',
    name: 'LL(1) #1: Basic Addition',
    mode: 'LL1',
    category: 'LL1',
    description: 'Minimal non-left-recursive addition grammar for id + id.',
    grammar: `E  -> T E'
E' -> + T E' | ε
T  -> id`,
    defaultInput: 'id + id',
    sampleInputs: ['id + id', 'id + id + id'],
  },
  {
    id: 'll1-arithmetic-precedence',
    name: 'LL(1) #2: Arithmetic Precedence',
    mode: 'LL1',
    category: 'LL1',
    description: 'Classic LL(1) arithmetic grammar respecting operator precedence (+ and *).',
    grammar: `E  -> T E'
E' -> + T E' | ε
T  -> F T'
T' -> * F T' | ε
F  -> ( E ) | id`,
    defaultInput: 'id + id * id',
    sampleInputs: ['id + id * id', '( id + id ) * id'],
  },
  {
    id: 'll1-matched-parentheses',
    name: 'LL(1) #3: Matched Parentheses',
    mode: 'LL1',
    category: 'LL1',
    description: 'Balanced recursive parentheses with nullability (Dyck language).',
    grammar: `S -> ( S ) S | ε`,
    defaultInput: '( ( ) )',
    sampleInputs: ['( )', '( ( ) )'],
  },
  {
    id: 'll1-simple-assignment',
    name: 'LL(1) #4: Simple Assignment',
    mode: 'LL1',
    category: 'LL1',
    description: 'Basic variable assignment with addition expression.',
    grammar: `S -> id = E
E -> id + id | id`,
    defaultInput: 'id = id + id',
    sampleInputs: ['id = id + id', 'id = id'],
  },
  {
    id: 'll1-if-then-else',
    name: 'LL(1) #5: If-Then-Else Statement',
    mode: 'LL1',
    category: 'LL1',
    description: 'Structured conditional statement with explicit terminator "fi".',
    grammar: `S -> if E then S else S fi | id
E -> id == id | id`,
    defaultInput: 'if id then id else id fi',
    sampleInputs: ['if id then id else id fi', 'if id == id then id else id fi'],
  },
  {
    id: 'll1-array-items',
    name: 'LL(1) #6: Array / List Items',
    mode: 'LL1',
    category: 'LL1',
    description: 'Bracketed list of comma-separated identifier items.',
    grammar: `L -> [ I ]
I -> id R
R -> , id R | ε`,
    defaultInput: '[ id , id , id ]',
    sampleInputs: ['[ id , id , id ]', '[ id ]'],
  },

  // ================= CATEGORY B: LR(0) VALID GRAMMARS (6 PRESETS) =================
  {
    id: 'lr0-balanced-parens',
    name: 'LR(0) #1: Balanced Parentheses',
    mode: 'LR0',
    category: 'LR0',
    description: 'Pure LR(0) balanced parentheses enclosing terminal "a" with zero conflicts.',
    grammar: `S -> ( S ) | a`,
    defaultInput: '( ( a ) )',
    sampleInputs: ['( a )', '( ( a ) )'],
  },
  {
    id: 'lr0-simple-concat',
    name: 'LR(0) #2: Simple Concatenation',
    mode: 'LR0',
    category: 'LR0',
    description: 'Non-left-recursive concatenation demonstrating clean shifts and reductions.',
    grammar: `S -> A B
A -> a
B -> b`,
    defaultInput: 'a b',
    sampleInputs: ['a b'],
  },
  {
    id: 'lr0-nested-brackets',
    name: 'LR(0) #3: Nested Bracketed List',
    mode: 'LR0',
    category: 'LR0',
    description: 'Classic LR(0) recursive list grammar with nested brackets and commas.',
    grammar: `S -> [ L ] | a
L -> L , S | S`,
    defaultInput: '[ a , [ a , a ] ]',
    sampleInputs: ['[ a , a ]', '[ a , [ a , a ] ]'],
  },
  {
    id: 'lr0-equal-a-b',
    name: 'LR(0) #4: Equal a\'s and b\'s (a^n b^n)',
    mode: 'LR0',
    category: 'LR0',
    description: 'Zero-conflict LR(0) grammar generating equal matching pairs of a and b.',
    grammar: `S -> a S b | a b`,
    defaultInput: 'a a b b',
    sampleInputs: ['a a b b', 'a b'],
  },
  {
    id: 'lr0-terminated-addition',
    name: 'LR(0) #5: Terminated Addition',
    mode: 'LR0',
    category: 'LR0',
    description: 'Left-recursive addition statement delimited by ";" with zero LR(0) conflicts.',
    grammar: `S -> id = E ;
E -> E + T | T
T -> id`,
    defaultInput: 'id = id + id ;',
    sampleInputs: ['id = id + id ;', 'id = id ;'],
  },
  {
    id: 'lr0-typed-declaration',
    name: 'LR(0) #6: Typed Variable Declaration',
    mode: 'LR0',
    category: 'LR0',
    description: 'Semicolon-terminated typed declaration list validated by pure LR(0).',
    grammar: `D -> T L ;
T -> int | float
L -> L , id | id`,
    defaultInput: 'int id , id ;',
    sampleInputs: ['int id , id ;', 'float id ;'],
  },
];
