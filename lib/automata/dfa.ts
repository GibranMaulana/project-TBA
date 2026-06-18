import type { DFA, DFAValidation, SimulationResult, TransitionStep } from './types';

/**
 * Validate a DFA definition for correctness.
 * Checks: deterministic transitions, complete transition function,
 * valid start/accept states, and alphabet consistency.
 */
export function validateDFA(dfa: DFA): DFAValidation {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check start state exists
  if (!dfa.states.includes(dfa.startState)) {
    errors.push(`Start state "${dfa.startState}" is not in the set of states.`);
  }

  // Check accept states exist
  for (const acc of dfa.acceptStates) {
    if (!dfa.states.includes(acc)) {
      errors.push(`Accept state "${acc}" is not in the set of states.`);
    }
  }

  // Check transitions
  for (const state of dfa.states) {
    if (!dfa.transitions[state]) {
      warnings.push(`State "${state}" has no transitions defined.`);
      continue;
    }

    for (const symbol of dfa.alphabet) {
      const target = dfa.transitions[state]?.[symbol];
      if (target === undefined || target === '') {
        warnings.push(`Missing transition: δ(${state}, ${symbol}) is undefined.`);
      } else if (!dfa.states.includes(target)) {
        errors.push(
          `Transition δ(${state}, ${symbol}) = "${target}" goes to a state not in Q.`
        );
      }
    }

    // Check for symbols not in alphabet
    for (const symbol of Object.keys(dfa.transitions[state] || {})) {
      if (!dfa.alphabet.includes(symbol)) {
        warnings.push(
          `Transition δ(${state}, ${symbol}) uses symbol not in alphabet.`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Simulate a DFA on the given input string.
 * Returns the result with step-by-step transitions.
 */
export function simulateDFA(dfa: DFA, input: string): SimulationResult {
  const steps: TransitionStep[] = [];
  let currentState = dfa.startState;

  for (const symbol of input) {
    const nextState = dfa.transitions[currentState]?.[symbol];

    if (nextState === undefined) {
      // No transition — stuck, reject
      steps.push({
        fromState: currentState,
        symbol,
        toState: '∅', // dead/trap
      });
      return {
        accepted: false,
        steps,
        finalState: '∅',
      };
    }

    steps.push({
      fromState: currentState,
      symbol,
      toState: nextState,
    });

    currentState = nextState;
  }

  return {
    accepted: dfa.acceptStates.includes(currentState),
    steps,
    finalState: currentState,
  };
}
