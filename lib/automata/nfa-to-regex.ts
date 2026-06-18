/**
 * NFA/DFA to Regular Expression conversion
 * Uses the State Elimination algorithm on a Generalized NFA (GNFA)
 */

import type { DFA, NFA } from './types';
import { EPSILON } from './types';

/**
 * A GNFA uses regex strings as transition labels instead of single symbols.
 * gnfa[from][to] = regex pattern (or null if no transition)
 */
type GNFA = Map<string, Map<string, string | null>>;

/** Wrap a regex in parentheses only if needed */
function paren(r: string): string {
  if (r.length <= 1) return r;
  // Already wrapped
  if (r.startsWith('(') && r.endsWith(')')) {
    // Check if the parens actually match (not nested like (a)(b))
    let depth = 0;
    for (let i = 0; i < r.length; i++) {
      if (r[i] === '(') depth++;
      else if (r[i] === ')') depth--;
      if (depth === 0 && i < r.length - 1) break;
      if (depth === 0 && i === r.length - 1) return r;
    }
  }
  return `(${r})`;
}

/** Simplify a regex union: r1|r2, handling ∅ and duplicates */
function regexUnion(r1: string | null, r2: string | null): string | null {
  if (r1 === null || r1 === '∅') return r2;
  if (r2 === null || r2 === '∅') return r1;
  if (r1 === r2) return r1;
  // ε|r = r? only if r is a single symbol; otherwise keep union
  return `${r1}|${r2}`;
}

/** Simplify a regex concatenation: r1.r2, handling ε and ∅ */
function regexConcat(r1: string | null, r2: string | null): string | null {
  if (r1 === null || r1 === '∅' || r2 === null || r2 === '∅') return null;
  if (r1 === 'ε' || r1 === '') return r2;
  if (r2 === 'ε' || r2 === '') return r1;

  // Wrap in parens if contains union at top level
  const left = r1.includes('|') ? paren(r1) : r1;
  const right = r2.includes('|') ? paren(r2) : r2;
  return `${left}${right}`;
}

/** Simplify a regex Kleene star: r*, handling ε and ∅ */
function regexStar(r: string | null): string {
  if (r === null || r === '∅' || r === 'ε' || r === '') return 'ε';
  if (r.length === 1) return `${r}*`;
  // If already starred like (r)*, don't double-star
  if (r.endsWith('*')) return r;
  return `${paren(r)}*`;
}

/**
 * Build a GNFA from a DFA.
 * Adds a new start state 'qs' and a new accept state 'qa'.
 */
function dfaToGNFA(dfa: DFA): { gnfa: GNFA; allStates: string[] } {
  const QS = '__qs__';
  const QA = '__qa__';
  const allStates = [QS, ...dfa.states, QA];

  const gnfa: GNFA = new Map();

  // Initialize all transitions to null
  for (const from of allStates) {
    gnfa.set(from, new Map());
    for (const to of allStates) {
      gnfa.get(from)!.set(to, null);
    }
  }

  // qs -> original start with ε
  gnfa.get(QS)!.set(dfa.startState, 'ε');

  // Original accept states -> qa with ε
  for (const acc of dfa.acceptStates) {
    gnfa.get(acc)!.set(QA, 'ε');
  }

  // Original transitions: merge same-edge symbols with union
  for (const state of dfa.states) {
    const trans = dfa.transitions[state];
    if (!trans) continue;
    for (const [symbol, target] of Object.entries(trans)) {
      const existing = gnfa.get(state)!.get(target as string) ?? null;
      gnfa.get(state)!.set(target as string, regexUnion(existing, symbol));
    }
  }

  return { gnfa, allStates };
}

/**
 * Build a GNFA from an NFA.
 */
function nfaToGNFA(nfa: NFA): { gnfa: GNFA; allStates: string[] } {
  const QS = '__qs__';
  const QA = '__qa__';
  const allStates = [QS, ...nfa.states, QA];

  const gnfa: GNFA = new Map();

  for (const from of allStates) {
    gnfa.set(from, new Map());
    for (const to of allStates) {
      gnfa.get(from)!.set(to, null);
    }
  }

  gnfa.get(QS)!.set(nfa.startState, 'ε');

  for (const acc of nfa.acceptStates) {
    gnfa.get(acc)!.set(QA, regexUnion(gnfa.get(acc)!.get(QA) ?? null, 'ε'));
  }

  for (const state of nfa.states) {
    const trans = nfa.transitions[state];
    if (!trans) continue;
    for (const [symbol, targets] of Object.entries(trans)) {
      const label = symbol === EPSILON ? 'ε' : symbol;
      for (const target of targets) {
        const existing = gnfa.get(state)!.get(target) ?? null;
        gnfa.get(state)!.set(target, regexUnion(existing, label));
      }
    }
  }

  return { gnfa, allStates };
}

/**
 * Eliminate a state from the GNFA.
 * For all pairs (qi, qj) where qi != state and qj != state:
 *   R(qi, qj) = R(qi, qj) | R(qi, state) . R(state, state)* . R(state, qj)
 */
function eliminateState(gnfa: GNFA, allStates: string[], state: string): string[] {
  const newStates = allStates.filter((s) => s !== state);

  const rSelf = gnfa.get(state)!.get(state) ?? null;
  const starSelf = regexStar(rSelf);

  for (const qi of newStates) {
    for (const qj of newStates) {
      const rQiState = gnfa.get(qi)!.get(state) ?? null;
      const rStateQj = gnfa.get(state)!.get(qj) ?? null;
      const rQiQj = gnfa.get(qi)!.get(qj) ?? null;

      // New path through eliminated state: R(qi,state) . R(state,state)* . R(state,qj)
      let throughState: string | null = null;
      if (rQiState !== null && rStateQj !== null) {
        if (starSelf === 'ε') {
          throughState = regexConcat(rQiState, rStateQj);
        } else {
          throughState = regexConcat(regexConcat(rQiState, starSelf), rStateQj);
        }
      }

      gnfa.get(qi)!.set(qj, regexUnion(rQiQj, throughState) ?? null);
    }
  }

  // Remove the eliminated state's entries
  gnfa.delete(state);
  for (const s of newStates) {
    gnfa.get(s)!.delete(state);
  }

  return newStates;
}

/**
 * Convert a DFA to a regular expression using State Elimination.
 */
export function dfaToRegex(dfa: DFA): string {
  if (dfa.states.length === 0 || dfa.acceptStates.length === 0) {
    return '∅';
  }

  const { gnfa, allStates } = dfaToGNFA(dfa);
  let states = allStates;

  // Eliminate all states except qs and qa
  const toEliminate = dfa.states.slice();

  for (const state of toEliminate) {
    states = eliminateState(gnfa, states, state);
  }

  // The result is R(qs, qa)
  const result = gnfa.get('__qs__')?.get('__qa__');
  return simplifyFinal(result ?? '∅');
}

/**
 * Convert an NFA to a regular expression using State Elimination.
 */
export function nfaToRegexConvert(nfa: NFA): string {
  if (nfa.states.length === 0 || nfa.acceptStates.length === 0) {
    return '∅';
  }

  const { gnfa, allStates } = nfaToGNFA(nfa);
  let states = allStates;

  const toEliminate = nfa.states.slice();

  for (const state of toEliminate) {
    states = eliminateState(gnfa, states, state);
  }

  const result = gnfa.get('__qs__')?.get('__qa__');
  return simplifyFinal(result ?? '∅');
}

/** Final simplification pass on the result regex */
function simplifyFinal(r: string): string {
  if (r === '∅' || r === 'ε') return r;

  // Remove leading/trailing ε concatenations
  let result = r;
  result = result.replace(/^ε/g, '');
  result = result.replace(/ε$/g, '');

  // Clean up empty result
  if (!result || result === 'ε') return result || 'ε';

  // Remove redundant outer parentheses
  if (result.startsWith('(') && result.endsWith(')')) {
    let depth = 0;
    let canRemove = true;
    for (let i = 0; i < result.length; i++) {
      if (result[i] === '(') depth++;
      else if (result[i] === ')') depth--;
      if (depth === 0 && i < result.length - 1) {
        canRemove = false;
        break;
      }
    }
    if (canRemove) result = result.slice(1, -1);
  }

  return result || 'ε';
}

export interface StateEliminationStep {
  /** The state being eliminated */
  eliminatedState: string;
  /** Remaining states after elimination */
  remainingStates: string[];
  /** Current regex expression (partial) */
  currentRegex: string | null;
}

/**
 * Convert a DFA to regex with step-by-step trace for visualization.
 */
export function dfaToRegexWithSteps(dfa: DFA): {
  regex: string;
  steps: StateEliminationStep[];
} {
  if (dfa.states.length === 0 || dfa.acceptStates.length === 0) {
    return { regex: '∅', steps: [] };
  }

  const { gnfa, allStates } = dfaToGNFA(dfa);
  let states = allStates;
  const steps: StateEliminationStep[] = [];

  const toEliminate = dfa.states.slice();

  for (const state of toEliminate) {
    states = eliminateState(gnfa, states, state);
    const currentResult = gnfa.get('__qs__')?.get('__qa__') ?? null;
    steps.push({
      eliminatedState: state,
      remainingStates: states.filter((s) => s !== '__qs__' && s !== '__qa__'),
      currentRegex: currentResult,
    });
  }

  const result = gnfa.get('__qs__')?.get('__qa__');
  return {
    regex: simplifyFinal(result ?? '∅'),
    steps,
  };
}

/**
 * Convert an NFA to regex with step-by-step trace for visualization.
 */
export function nfaToRegexWithSteps(nfa: NFA): {
  regex: string;
  steps: StateEliminationStep[];
} {
  if (nfa.states.length === 0 || nfa.acceptStates.length === 0) {
    return { regex: '∅', steps: [] };
  }

  const { gnfa, allStates } = nfaToGNFA(nfa);
  let states = allStates;
  const steps: StateEliminationStep[] = [];

  const toEliminate = nfa.states.slice();

  for (const state of toEliminate) {
    states = eliminateState(gnfa, states, state);
    const currentResult = gnfa.get('__qs__')?.get('__qa__') ?? null;
    steps.push({
      eliminatedState: state,
      remainingStates: states.filter((s) => s !== '__qs__' && s !== '__qa__'),
      currentRegex: currentResult,
    });
  }

  const result = gnfa.get('__qs__')?.get('__qa__');
  return {
    regex: simplifyFinal(result ?? '∅'),
    steps,
  };
}
