import type { DFA, MinimizationResult } from './types';

/**
 * Remove unreachable states from a DFA using BFS from start state.
 */
export function removeUnreachableStates(dfa: DFA): {
  dfa: DFA;
  removed: string[];
} {
  const reachable = new Set<string>();
  const queue = [dfa.startState];
  reachable.add(dfa.startState);

  while (queue.length > 0) {
    const state = queue.shift()!;
    const trans = dfa.transitions[state];
    if (!trans) continue;

    for (const symbol of dfa.alphabet) {
      const target = trans[symbol];
      if (target && !reachable.has(target)) {
        reachable.add(target);
        queue.push(target);
      }
    }
  }

  const removed = dfa.states.filter((s) => !reachable.has(s));
  const newTransitions: typeof dfa.transitions = {};

  for (const state of dfa.states) {
    if (reachable.has(state) && dfa.transitions[state]) {
      newTransitions[state] = { ...dfa.transitions[state] };
    }
  }

  return {
    dfa: {
      states: dfa.states.filter((s) => reachable.has(s)),
      alphabet: [...dfa.alphabet],
      transitions: newTransitions,
      startState: dfa.startState,
      acceptStates: dfa.acceptStates.filter((s) => reachable.has(s)),
    },
    removed,
  };
}

/**
 * Minimize a DFA using Hopcroft's table-filling (partition refinement) algorithm.
 */
export function minimizeDFA(originalDFA: DFA): MinimizationResult {
  // Step 1: Remove unreachable states
  const { dfa, removed } = removeUnreachableStates(originalDFA);

  const { states, alphabet, transitions, acceptStates } = dfa;
  const n = states.length;

  if (n === 0) {
    return {
      original: originalDFA,
      minimized: dfa,
      stateMapping: {},
      removedStates: removed,
      mergedGroups: [],
    };
  }

  // Step 2: Table-filling algorithm
  // Create a distinguishability table
  const distinguishable: boolean[][] = Array.from({ length: n }, () =>
    Array(n).fill(false)
  );

  const stateIndex = new Map<string, number>();
  states.forEach((s, i) => stateIndex.set(s, i));

  const isAccept = (s: string) => acceptStates.includes(s);

  // Base case: mark pairs (accept, non-accept) as distinguishable
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (isAccept(states[i]) !== isAccept(states[j])) {
        distinguishable[i][j] = true;
        distinguishable[j][i] = true;
      }
    }
  }

  // Iterate until no changes
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (distinguishable[i][j]) continue;

        // Check if any symbol leads to distinguishable states
        for (const symbol of alphabet) {
          const targetI = transitions[states[i]]?.[symbol];
          const targetJ = transitions[states[j]]?.[symbol];

          // If one has a transition and the other doesn't
          if ((targetI === undefined) !== (targetJ === undefined)) {
            distinguishable[i][j] = true;
            distinguishable[j][i] = true;
            changed = true;
            break;
          }

          if (targetI && targetJ) {
            const ti = stateIndex.get(targetI)!;
            const tj = stateIndex.get(targetJ)!;

            if (distinguishable[ti][tj]) {
              distinguishable[i][j] = true;
              distinguishable[j][i] = true;
              changed = true;
              break;
            }
          }
        }
      }
    }
  }

  // Step 3: Group equivalent states
  const visited = new Set<number>();
  const groups: string[][] = [];

  for (let i = 0; i < n; i++) {
    if (visited.has(i)) continue;

    const group = [states[i]];
    visited.add(i);

    for (let j = i + 1; j < n; j++) {
      if (!visited.has(j) && !distinguishable[i][j]) {
        group.push(states[j]);
        visited.add(j);
      }
    }

    groups.push(group);
  }

  // Step 4: Build minimized DFA
  const stateMapping: Record<string, string> = {};
  const newStates: string[] = [];

  for (let i = 0; i < groups.length; i++) {
    const newName = `q${i}`;
    newStates.push(newName);
    for (const old of groups[i]) {
      stateMapping[old] = newName;
    }
  }

  const newTransitions: typeof dfa.transitions = {};
  for (const newState of newStates) {
    newTransitions[newState] = {};
  }

  for (const group of groups) {
    const representative = group[0];
    const newState = stateMapping[representative];

    for (const symbol of alphabet) {
      const target = transitions[representative]?.[symbol];
      if (target) {
        newTransitions[newState][symbol] = stateMapping[target];
      }
    }
  }

  const newStartState = stateMapping[dfa.startState];
  const newAcceptStates = [
    ...new Set(acceptStates.map((s) => stateMapping[s])),
  ];

  const mergedGroups = groups.filter((g) => g.length > 1);

  return {
    original: originalDFA,
    minimized: {
      states: newStates,
      alphabet: [...alphabet],
      transitions: newTransitions,
      startState: newStartState,
      acceptStates: newAcceptStates,
    },
    stateMapping,
    removedStates: removed,
    mergedGroups,
  };
}
