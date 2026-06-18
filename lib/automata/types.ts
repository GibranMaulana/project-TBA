// ============================================================
// Core Types for Automata Theory
// ============================================================

/** A single transition step during simulation */
export interface TransitionStep {
  fromState: string;
  symbol: string;
  toState: string | string[];
}

/** Result of simulating a string on an automaton */
export interface SimulationResult {
  accepted: boolean;
  steps: TransitionStep[];
  finalState: string | string[];
  /** For NFA: all active states at each step */
  stateTrace?: string[][];
}

// ============================================================
// DFA (Deterministic Finite Automaton)
// ============================================================

/**
 * Transition map for DFA.
 * Key: "state", Value: Map of symbol → next state
 * Example: { "q0": { "a": "q1", "b": "q0" } }
 */
export type DFATransitions = Record<string, Record<string, string>>;

export interface DFA {
  states: string[];
  alphabet: string[];
  transitions: DFATransitions;
  startState: string;
  acceptStates: string[];
}

/** Validation result for DFA */
export interface DFAValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// ============================================================
// NFA (Nondeterministic Finite Automaton)
// ============================================================

/** Epsilon symbol constant */
export const EPSILON = 'ε';

/**
 * Transition map for NFA.
 * Key: "state", Value: Map of symbol → set of next states
 * Epsilon transitions use EPSILON as the symbol key
 * Example: { "q0": { "a": ["q0", "q1"], "ε": ["q2"] } }
 */
export type NFATransitions = Record<string, Record<string, string[]>>;

export interface NFA {
  states: string[];
  alphabet: string[];
  transitions: NFATransitions;
  startState: string;
  acceptStates: string[];
}

// ============================================================
// Regex AST (Abstract Syntax Tree)
// ============================================================

export type RegexNode =
  | { type: 'literal'; value: string }
  | { type: 'epsilon' }
  | { type: 'concat'; left: RegexNode; right: RegexNode }
  | { type: 'union'; left: RegexNode; right: RegexNode }
  | { type: 'star'; operand: RegexNode }
  | { type: 'plus'; operand: RegexNode }
  | { type: 'optional'; operand: RegexNode };

// ============================================================
// DFA Minimization
// ============================================================

export interface MinimizationResult {
  original: DFA;
  minimized: DFA;
  /** Mapping from original states to minimized state */
  stateMapping: Record<string, string>;
  /** Removed unreachable states */
  removedStates: string[];
  /** Groups of equivalent states that were merged */
  mergedGroups: string[][];
}

// ============================================================
// DFA Equivalence
// ============================================================

export interface EquivalenceResult {
  equivalent: boolean;
  /** If not equivalent, a string accepted by one but not the other */
  counterExample?: string;
  /** Which DFA accepts the counter example */
  acceptedBy?: 'DFA1' | 'DFA2';
}
