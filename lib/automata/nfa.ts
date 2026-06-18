import type { NFA, SimulationResult, TransitionStep } from './types';
import { EPSILON } from './types';

/**
 * Compute the epsilon closure of a set of NFA states.
 * Returns all states reachable from the given states via ε-transitions only.
 */
export function epsilonClosure(nfa: NFA, states: string[]): string[] {
  const closure = new Set<string>(states);
  const stack = [...states];

  while (stack.length > 0) {
    const state = stack.pop()!;
    const epsTargets = nfa.transitions[state]?.[EPSILON] ?? [];

    for (const target of epsTargets) {
      if (!closure.has(target)) {
        closure.add(target);
        stack.push(target);
      }
    }
  }

  return Array.from(closure).sort();
}

/**
 * Move: from a set of states, follow transitions on a given symbol.
 * Returns the set of states reachable.
 */
export function move(nfa: NFA, states: string[], symbol: string): string[] {
  const result = new Set<string>();

  for (const state of states) {
    const targets = nfa.transitions[state]?.[symbol] ?? [];
    for (const target of targets) {
      result.add(target);
    }
  }

  return Array.from(result).sort();
}

/**
 * Simulate an NFA on the given input string using subset construction on-the-fly.
 * Tracks all active states at each step.
 */
export function simulateNFA(nfa: NFA, input: string): SimulationResult {
  const steps: TransitionStep[] = [];
  const stateTrace: string[][] = [];

  // Start with epsilon closure of start state
  let currentStates = epsilonClosure(nfa, [nfa.startState]);
  stateTrace.push([...currentStates]);

  for (const symbol of input) {
    const nextStates = move(nfa, currentStates, symbol);
    const closedStates = epsilonClosure(nfa, nextStates);

    steps.push({
      fromState: `{${currentStates.join(', ')}}`,
      symbol,
      toState: closedStates.length > 0 ? `{${closedStates.join(', ')}}` : '∅',
    });

    currentStates = closedStates;
    stateTrace.push([...currentStates]);

    if (currentStates.length === 0) {
      // No active states — stuck
      return {
        accepted: false,
        steps,
        finalState: [],
        stateTrace,
      };
    }
  }

  const accepted = currentStates.some((s) => nfa.acceptStates.includes(s));

  return {
    accepted,
    steps,
    finalState: currentStates,
    stateTrace,
  };
}
