import type { DFA, EquivalenceResult } from './types';

/**
 * Check if two DFAs are equivalent using product construction + BFS.
 * If not equivalent, returns a counterexample string.
 */
export function checkEquivalence(dfa1: DFA, dfa2: DFA): EquivalenceResult {
  // Ensure both DFAs use the same alphabet
  const alphabet = [...new Set([...dfa1.alphabet, ...dfa2.alphabet])].sort();

  // BFS on the product automaton
  type ProductState = [string, string];

  const startPair: ProductState = [dfa1.startState, dfa2.startState];
  const visited = new Set<string>();
  const queue: { state: ProductState; path: string }[] = [
    { state: startPair, path: '' },
  ];

  const key = (pair: ProductState) => `${pair[0]}|${pair[1]}`;
  visited.add(key(startPair));

  // Check start state
  const s1Accept = dfa1.acceptStates.includes(dfa1.startState);
  const s2Accept = dfa2.acceptStates.includes(dfa2.startState);

  if (s1Accept !== s2Accept) {
    return {
      equivalent: false,
      counterExample: '', // empty string is the counter example
      acceptedBy: s1Accept ? 'DFA1' : 'DFA2',
    };
  }

  while (queue.length > 0) {
    const { state, path } = queue.shift()!;
    const [q1, q2] = state;

    for (const symbol of alphabet) {
      const next1 = dfa1.transitions[q1]?.[symbol];
      const next2 = dfa2.transitions[q2]?.[symbol];

      // Handle missing transitions: treat as trap/dead state
      const n1 = next1 ?? '__dead1__';
      const n2 = next2 ?? '__dead2__';

      const nextPair: ProductState = [n1, n2];
      const k = key(nextPair);

      if (visited.has(k)) continue;
      visited.add(k);

      const newPath = path + symbol;

      // Check if this product state distinguishes the two DFAs
      const isAccept1 =
        n1 !== '__dead1__' && dfa1.acceptStates.includes(n1);
      const isAccept2 =
        n2 !== '__dead2__' && dfa2.acceptStates.includes(n2);

      if (isAccept1 !== isAccept2) {
        return {
          equivalent: false,
          counterExample: newPath,
          acceptedBy: isAccept1 ? 'DFA1' : 'DFA2',
        };
      }

      // Only continue exploring if states are valid (not dead)
      queue.push({ state: nextPair, path: newPath });
    }
  }

  return { equivalent: true };
}
