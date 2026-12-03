export const EPSILON = 'ε';
export const EOF_SYMBOL = '$';

export interface Production {
  id: string;
  head: string;
  body: string[]; // List of symbols; empty array or ['ε'] represents epsilon
  raw: string;
  isEpsilon: boolean;
}

export interface Grammar {
  productions: Production[];
  nonTerminals: string[];
  terminals: string[];
  startSymbol: string;
  rawText: string;
}

export interface BuiltinPreset {
  id: string;
  name: string;
  mode: 'LL1' | 'LR1';
  description: string;
  grammar: string;
  defaultInput: string;
  isAmbiguous?: boolean;
}

/**
 * 4 Built-in Presets required by the specification:
 * 1. Arithmetic Expressions (id + id * id)
 * 2. Simple Assignment (id = id + id)
 * 3. Matched Parentheses (( ( ) ))
 * 4. Ambiguous Grammar (to demonstrate conflict detection)
 */
export const BUILTIN_PRESETS: BuiltinPreset[] = [
  {
    id: 'arithmetic-expressions',
    name: 'Arithmetic Expressions',
    mode: 'LL1',
    description: 'Classic LL(1) arithmetic grammar without left-recursion for +, * and parentheses.',
    grammar: `E  -> T E'
E' -> + T E' | ε
T  -> F T'
T' -> * F T' | ε
F  -> ( E ) | id`,
    defaultInput: 'id + id * id',
  },
  {
    id: 'simple-assignment',
    name: 'Simple Assignment',
    mode: 'LL1',
    description: 'Assignment statements with expressions, demonstrating statement-level parsing.',
    grammar: `S  -> id = E
E  -> T E'
E' -> + T E' | ε
T  -> id`,
    defaultInput: 'id = id + id',
  },
  {
    id: 'matched-parentheses',
    name: 'Matched Parentheses',
    mode: 'LL1',
    description: 'Dyck language of balanced parentheses using nullability and recursive brackets.',
    grammar: `S -> ( S ) S | ε`,
    defaultInput: '( ( ) )',
  },
  {
    id: 'ambiguous-grammar',
    name: 'Ambiguous Grammar',
    mode: 'LL1',
    description: 'Classic ambiguous grammar exhibiting immediate Left Recursion and FIRST/FIRST conflicts.',
    grammar: `E -> E + E | id`,
    defaultInput: 'id + id + id',
    isAmbiguous: true,
  },
  {
    id: 'lr1-assignment',
    name: 'LR(1) Pointer & Assignment',
    mode: 'LR1',
    description: 'Canonical LR(1) grammar for C-style pointers, lvalues and expressions.',
    grammar: `S -> L = R | R
L -> * R | id
R -> L`,
    defaultInput: '* id = id',
  },
  {
    id: 'lr1-expressions',
    name: 'LR(1) Left-Recursive Expressions',
    mode: 'LR1',
    description: 'Natural left-recursive grammar handled effortlessly by bottom-up LR(1) shift-reduce.',
    grammar: `E -> E + T | T
T -> T * F | F
F -> ( E ) | id`,
    defaultInput: 'id + id * id',
  },
];

const MULTI_OR_SINGLE_OP_REGEX = /(==|!=|<=|>=|&&|\|\||[()[\]{}+*\-/=,;<>!])/;

/**
 * Decomposes an alphanumeric chunk (like "TE'" or "aSb") when non-terminals are concatenated without spaces,
 * while preserving lowercase terminal keywords ("id", "int", "float", "else", etc.).
 */
function splitConcatenatedChunk(chunk: string, sortedNonTerminals: string[]): string[] {
  if (sortedNonTerminals.length === 0) return [chunk];
  // Only split if chunk contains an uppercase letter / prime OR can be partitioned strictly into known NTs
  const hasUpperOrPrime = /[A-Z']/.test(chunk);

  const tokens: string[] = [];
  let i = 0;
  let matchedAnyNt = false;

  while (i < chunk.length) {
    let matchedNt: string | null = null;
    for (const nt of sortedNonTerminals) {
      if (chunk.startsWith(nt, i)) {
        matchedNt = nt;
        break;
      }
    }

    if (matchedNt && hasUpperOrPrime) {
      tokens.push(matchedNt);
      matchedAnyNt = true;
      i += matchedNt.length;
    } else if (hasUpperOrPrime) {
      // Accumulate consecutive lowercase terminal characters until next uppercase/prime or end
      let j = i + 1;
      while (j < chunk.length && !/[A-Z']/.test(chunk[j])) {
        // Also stop if a known multi-char non-terminal starts here
        const startsNt = sortedNonTerminals.some((nt) => /[A-Z']/.test(nt) && chunk.startsWith(nt, j));
        if (startsNt) break;
        j++;
      }
      tokens.push(chunk.slice(i, j));
      i = j;
    } else {
      return [chunk];
    }
  }

  return matchedAnyNt ? tokens : [chunk];
}

/**
 * Tokenize a production RHS into individual grammar symbols.
 * Handles both space-separated tokens ("+ T E'") and unspaced expressions ("E+T", "(S)", "aSb").
 */
function tokenizeRhs(rhsStr: string, knownNonTerminals: Set<string>): string[] {
  const trimmed = rhsStr.trim();
  if (!trimmed || trimmed === EPSILON || trimmed.toLowerCase() === 'epsilon' || trimmed.toLowerCase() === 'eps' || trimmed === "''" || trimmed === '""') {
    return [EPSILON];
  }

  const sortedNTs = Array.from(knownNonTerminals).sort((a, b) => b.length - a.length);
  const spaceTokens = trimmed.split(/\s+/).filter(Boolean);
  const result: string[] = [];

  for (const rawTok of spaceTokens) {
    const lower = rawTok.toLowerCase();
    if (rawTok === EPSILON || lower === 'epsilon' || lower === 'eps') {
      result.push(EPSILON);
      continue;
    }

    if (knownNonTerminals.has(rawTok)) {
      result.push(rawTok);
      continue;
    }

    // Split around operators & delimiters while preserving multi-char operators (==, !=, etc.)
    const opParts = rawTok.split(MULTI_OR_SINGLE_OP_REGEX).filter((p) => p.length > 0);
    for (const part of opParts) {
      if (part === EPSILON || part.toLowerCase() === 'epsilon' || part.toLowerCase() === 'eps') {
        result.push(EPSILON);
      } else if (knownNonTerminals.has(part) || MULTI_OR_SINGLE_OP_REGEX.test(part)) {
        result.push(part);
      } else {
        result.push(...splitConcatenatedChunk(part, sortedNTs));
      }
    }
  }

  return result.length === 0 ? [EPSILON] : result;
}

export interface ValidatedGrammarResult {
  grammar: Grammar;
  errors: string[];
}

/**
 * Validates grammar syntax & formatting line-by-line and parses into structured Grammar.
 */
export function validateAndParseGrammar(grammarText: string): ValidatedGrammarResult {
  const rawLines = grammarText.split(/\r?\n/);
  const errors: string[] = [];
  const rawRules: { head: string; alternatives: string[] }[] = [];
  const nonTerminalSet = new Set<string>();

  let nonEmptyCount = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const lineNum = i + 1;
    const line = rawLines[i].trim();
    if (!line || line.startsWith('//') || line.startsWith('#')) continue;
    nonEmptyCount++;

    // Multi-line continuation starting with '|'
    if (line.startsWith('|')) {
      if (rawRules.length === 0) {
        errors.push(`Line ${lineNum}: Alternative "|" found before any production rule.`);
        continue;
      }
      const rest = line.slice(1);
      const contAlts = rest.split('|').map((a) => a.trim());
      if (contAlts.some((a) => a.length === 0)) {
        errors.push(`Line ${lineNum} ("${line}"): Empty alternative around "|". Use "ε" or "eps" for an epsilon branch.`);
        continue;
      }
      rawRules[rawRules.length - 1].alternatives.push(...contAlts);
      continue;
    }

    const arrowMatch = line.match(/^([A-Za-z0-9_']+)\s*(?:->|→|::=)(.*)$/);
    if (!arrowMatch) {
      errors.push(
        `Line ${lineNum} ("${line}"): Invalid production syntax. Expected "NonTerminal -> Symbols" using "->", "→", or "::=".`
      );
      continue;
    }

    const head = arrowMatch[1].trim();
    const rhs = arrowMatch[2].trim();

    if (!rhs) {
      errors.push(
        `Line ${lineNum} ("${line}"): Empty right-hand side. Use "ε" or "eps" for an epsilon production.`
      );
      continue;
    }

    const alts = rhs.split('|').map((alt) => alt.trim());
    if (alts.some((alt) => alt.length === 0)) {
      errors.push(
        `Line ${lineNum} ("${line}"): Empty alternative around "|". Use "ε" or "eps" for an empty branch.`
      );
      continue;
    }

    nonTerminalSet.add(head);
    rawRules.push({ head, alternatives: alts });
  }

  if (nonEmptyCount === 0) {
    errors.push('Please enter a grammar before checking (Example: E -> E + T | T).');
  } else if (rawRules.length === 0 && errors.length === 0) {
    errors.push('No valid productions found. Make sure each rule uses "->" or "→" (Example: E -> E + T | T).');
  }

  const nonTerminals = Array.from(nonTerminalSet);
  const startSymbol = nonTerminals.length > 0 ? nonTerminals[0] : 'S';

  const productions: Production[] = [];
  const terminalSet = new Set<string>();
  let prodIndex = 0;

  for (const rule of rawRules) {
    for (const alt of rule.alternatives) {
      const symbols = tokenizeRhs(alt, nonTerminalSet);
      const isEps = symbols.length === 0 || (symbols.length === 1 && symbols[0] === EPSILON);
      const cleanBody = isEps ? [EPSILON] : symbols;

      for (const sym of cleanBody) {
        if (sym !== EPSILON && !nonTerminalSet.has(sym) && sym !== EOF_SYMBOL) {
          terminalSet.add(sym);
        }
      }

      productions.push({
        id: `p${prodIndex++}`,
        head: rule.head,
        body: cleanBody,
        raw: `${rule.head} -> ${cleanBody.join(' ')}`,
        isEpsilon: isEps,
      });
    }
  }

  const grammar: Grammar = {
    productions,
    nonTerminals,
    terminals: Array.from(terminalSet),
    startSymbol,
    rawText: grammarText,
  };

  return { grammar, errors };
}

/**
 * Parses user-provided context-free grammar text into structured Grammar object.
 * Format:
 *   E  -> T E'
 *   E' -> + T E' | ε
 * Supports arrows: '->', '→', '::='
 * Supports pipe '|' for alternative rules
 */
export function parseGrammar(grammarText: string): Grammar {
  return validateAndParseGrammar(grammarText).grammar;
}
