import type { NFA, RegexNode } from './types';
import { EPSILON } from './types';

// ============================================================
// Regex Parser — converts regex string to AST
// ============================================================

class RegexParser {
  private pos = 0;
  private input = '';

  parse(regex: string): RegexNode {
    this.pos = 0;
    this.input = regex;

    if (this.input.length === 0) {
      return { type: 'epsilon' };
    }

    const node = this.parseUnion();

    if (this.pos < this.input.length) {
      throw new Error(
        `Unexpected character '${this.input[this.pos]}' at position ${this.pos}`
      );
    }

    return node;
  }

  // union = concat ('|' concat)*
  private parseUnion(): RegexNode {
    let left = this.parseConcat();

    while (this.pos < this.input.length && this.input[this.pos] === '|') {
      this.pos++; // consume '|'
      const right = this.parseConcat();
      left = { type: 'union', left, right };
    }

    return left;
  }

  // concat = postfix+
  private parseConcat(): RegexNode {
    let left = this.parsePostfix();

    while (
      this.pos < this.input.length &&
      this.input[this.pos] !== '|' &&
      this.input[this.pos] !== ')'
    ) {
      const right = this.parsePostfix();
      left = { type: 'concat', left, right };
    }

    return left;
  }

  // postfix = atom ('*' | '+' | '?')*
  private parsePostfix(): RegexNode {
    let node = this.parseAtom();

    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch === '*') {
        this.pos++;
        node = { type: 'star', operand: node };
      } else if (ch === '+') {
        this.pos++;
        node = { type: 'plus', operand: node };
      } else if (ch === '?') {
        this.pos++;
        node = { type: 'optional', operand: node };
      } else {
        break;
      }
    }

    return node;
  }

  // atom = '(' union ')' | literal
  private parseAtom(): RegexNode {
    if (this.pos >= this.input.length) {
      throw new Error('Unexpected end of regex');
    }

    const ch = this.input[this.pos];

    if (ch === '(') {
      this.pos++; // consume '('
      const node = this.parseUnion();

      if (this.pos >= this.input.length || this.input[this.pos] !== ')') {
        throw new Error(`Expected ')' at position ${this.pos}`);
      }
      this.pos++; // consume ')'
      return node;
    }

    if (ch === '\\' && this.pos + 1 < this.input.length) {
      this.pos++; // consume '\'
      const escaped = this.input[this.pos];
      this.pos++;
      return { type: 'literal', value: escaped };
    }

    if ('|)*+?'.includes(ch)) {
      throw new Error(`Unexpected character '${ch}' at position ${this.pos}`);
    }

    this.pos++;
    return { type: 'literal', value: ch };
  }
}

// ============================================================
// Thompson's Construction — converts AST to ε-NFA
// ============================================================

let stateCounter = 0;

function newState(): string {
  return `s${stateCounter++}`;
}

interface NFAFragment {
  start: string;
  accept: string;
  states: string[];
  transitions: Record<string, Record<string, string[]>>;
}

function buildNFA(node: RegexNode): NFAFragment {
  switch (node.type) {
    case 'literal': {
      const start = newState();
      const accept = newState();
      return {
        start,
        accept,
        states: [start, accept],
        transitions: {
          [start]: { [node.value]: [accept] },
        },
      };
    }

    case 'epsilon': {
      const start = newState();
      const accept = newState();
      return {
        start,
        accept,
        states: [start, accept],
        transitions: {
          [start]: { [EPSILON]: [accept] },
        },
      };
    }

    case 'concat': {
      const left = buildNFA(node.left);
      const right = buildNFA(node.right);

      // Merge left.accept with right.start via ε-transition
      const transitions = mergeTransitions(
        left.transitions,
        right.transitions
      );
      addTransition(transitions, left.accept, EPSILON, right.start);

      return {
        start: left.start,
        accept: right.accept,
        states: [...left.states, ...right.states],
        transitions,
      };
    }

    case 'union': {
      const start = newState();
      const accept = newState();
      const left = buildNFA(node.left);
      const right = buildNFA(node.right);

      const transitions = mergeTransitions(
        left.transitions,
        right.transitions
      );

      // start → left.start, start → right.start
      addTransition(transitions, start, EPSILON, left.start);
      addTransition(transitions, start, EPSILON, right.start);

      // left.accept → accept, right.accept → accept
      addTransition(transitions, left.accept, EPSILON, accept);
      addTransition(transitions, right.accept, EPSILON, accept);

      return {
        start,
        accept,
        states: [start, ...left.states, ...right.states, accept],
        transitions,
      };
    }

    case 'star': {
      const start = newState();
      const accept = newState();
      const inner = buildNFA(node.operand);

      const transitions = { ...inner.transitions };

      // start → inner.start (enter loop)
      addTransition(transitions, start, EPSILON, inner.start);
      // start → accept (skip / zero times)
      addTransition(transitions, start, EPSILON, accept);
      // inner.accept → inner.start (loop back)
      addTransition(transitions, inner.accept, EPSILON, inner.start);
      // inner.accept → accept (exit loop)
      addTransition(transitions, inner.accept, EPSILON, accept);

      return {
        start,
        accept,
        states: [start, ...inner.states, accept],
        transitions,
      };
    }

    case 'plus': {
      // a+ = a · a*
      const inner = buildNFA(node.operand);
      const start = newState();
      const accept = newState();

      const transitions = { ...inner.transitions };

      addTransition(transitions, start, EPSILON, inner.start);
      addTransition(transitions, inner.accept, EPSILON, accept);
      addTransition(transitions, inner.accept, EPSILON, inner.start);

      return {
        start,
        accept,
        states: [start, ...inner.states, accept],
        transitions,
      };
    }

    case 'optional': {
      // a? = a | ε
      const start = newState();
      const accept = newState();
      const inner = buildNFA(node.operand);

      const transitions = { ...inner.transitions };

      addTransition(transitions, start, EPSILON, inner.start);
      addTransition(transitions, start, EPSILON, accept);
      addTransition(transitions, inner.accept, EPSILON, accept);

      return {
        start,
        accept,
        states: [start, ...inner.states, accept],
        transitions,
      };
    }
  }
}

function addTransition(
  transitions: Record<string, Record<string, string[]>>,
  from: string,
  symbol: string,
  to: string
): void {
  if (!transitions[from]) {
    transitions[from] = {};
  }
  if (!transitions[from][symbol]) {
    transitions[from][symbol] = [];
  }
  if (!transitions[from][symbol].includes(to)) {
    transitions[from][symbol].push(to);
  }
}

function mergeTransitions(
  a: Record<string, Record<string, string[]>>,
  b: Record<string, Record<string, string[]>>
): Record<string, Record<string, string[]>> {
  const result: Record<string, Record<string, string[]>> = {};

  for (const [state, trans] of Object.entries(a)) {
    result[state] = { ...trans };
  }

  for (const [state, trans] of Object.entries(b)) {
    if (!result[state]) {
      result[state] = {};
    }
    for (const [symbol, targets] of Object.entries(trans)) {
      if (!result[state][symbol]) {
        result[state][symbol] = [];
      }
      for (const t of targets) {
        if (!result[state][symbol].includes(t)) {
          result[state][symbol].push(t);
        }
      }
    }
  }

  return result;
}

// ============================================================
// Public API
// ============================================================

const parser = new RegexParser();

/**
 * Parse a regex string into an AST.
 */
export function parseRegex(pattern: string): RegexNode {
  return parser.parse(pattern);
}

/**
 * Convert a regex string to an NFA using Thompson's Construction.
 */
export function regexToNFA(pattern: string): NFA {
  // Reset state counter for clean numbering
  stateCounter = 0;

  const ast = parser.parse(pattern);
  const fragment = buildNFA(ast);

  // Extract alphabet from transitions
  const alphabetSet = new Set<string>();
  for (const trans of Object.values(fragment.transitions)) {
    for (const symbol of Object.keys(trans)) {
      if (symbol !== EPSILON) {
        alphabetSet.add(symbol);
      }
    }
  }

  return {
    states: fragment.states,
    alphabet: Array.from(alphabetSet).sort(),
    transitions: fragment.transitions,
    startState: fragment.start,
    acceptStates: [fragment.accept],
  };
}

/**
 * Validate a regex string. Returns null if valid, error message if invalid.
 */
export function validateRegex(pattern: string): string | null {
  try {
    parser.parse(pattern);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}
