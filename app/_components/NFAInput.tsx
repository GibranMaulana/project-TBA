'use client';

import { useState, useCallback, useMemo } from 'react';
import type { NFA } from '@/lib/automata/types';
import { EPSILON } from '@/lib/automata/types';

interface NFAInputProps {
  onSubmit: (nfa: NFA) => void;
  label?: string;
  initialNFA?: NFA;
}

const EXAMPLE_NFAS: { name: string; nfa: NFA }[] = [
  {
    name: 'Berakhiran "ab"',
    nfa: {
      states: ['q0', 'q1', 'q2'],
      alphabet: ['a', 'b'],
      transitions: {
        q0: { a: ['q0', 'q1'], b: ['q0'] },
        q1: { a: [], b: ['q2'] },
        q2: { a: [], b: [] },
      },
      startState: 'q0',
      acceptStates: ['q2'],
    },
  },
  {
    name: 'ε-NFA sederhana',
    nfa: {
      states: ['q0', 'q1', 'q2'],
      alphabet: ['a', 'b'],
      transitions: {
        q0: { a: ['q1'], b: [], [EPSILON]: ['q2'] },
        q1: { a: ['q1'], b: ['q2'], [EPSILON]: [] },
        q2: { a: [], b: ['q2'], [EPSILON]: [] },
      },
      startState: 'q0',
      acceptStates: ['q2'],
    },
  },
  {
    name: '(a|b)*a',
    nfa: {
      states: ['q0', 'q1'],
      alphabet: ['a', 'b'],
      transitions: {
        q0: { a: ['q0', 'q1'], b: ['q0'] },
        q1: { a: [], b: [] },
      },
      startState: 'q0',
      acceptStates: ['q1'],
    },
  },
];

const errorStyle: React.CSSProperties = {
  borderColor: 'var(--error)',
  boxShadow: '0 0 0 2px var(--error-glow)',
};

export default function NFAInput({
  onSubmit,
  label = 'Input NFA',
  initialNFA,
}: NFAInputProps) {
  const [statesStr, setStatesStr] = useState(
    initialNFA?.states.join(', ') ?? ''
  );
  const [alphabetStr, setAlphabetStr] = useState(
    initialNFA?.alphabet.join(', ') ?? ''
  );
  const [startState, setStartState] = useState(initialNFA?.startState ?? '');
  const [acceptStatesStr, setAcceptStatesStr] = useState(
    initialNFA?.acceptStates.join(', ') ?? ''
  );
  const [hasEpsilon, setHasEpsilon] = useState(false);
  const [transitions, setTransitions] = useState<
    Record<string, Record<string, string>>
  >(() => {
    if (!initialNFA) return {};
    // Convert NFA transitions (string[]) to comma-separated strings for inputs
    const t: Record<string, Record<string, string>> = {};
    for (const [state, trans] of Object.entries(initialNFA.transitions)) {
      t[state] = {};
      for (const [sym, targets] of Object.entries(trans)) {
        t[state][sym] = targets.join(', ');
      }
    }
    return t;
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});

  const states = useMemo(
    () => statesStr.split(',').map((s) => s.trim()).filter(Boolean),
    [statesStr]
  );
  const alphabet = useMemo(
    () => alphabetStr.split(',').map((s) => s.trim()).filter(Boolean),
    [alphabetStr]
  );

  // All symbols including optional epsilon
  const allSymbols = useMemo(
    () => (hasEpsilon ? [...alphabet, EPSILON] : alphabet),
    [alphabet, hasEpsilon]
  );

  const updateTransition = useCallback(
    (state: string, symbol: string, value: string) => {
      setTransitions((prev) => ({
        ...prev,
        [state]: { ...prev[state], [symbol]: value },
      }));
    },
    []
  );

  const loadExample = useCallback(
    (example: (typeof EXAMPLE_NFAS)[number]) => {
      setStatesStr(example.nfa.states.join(', '));
      setAlphabetStr(example.nfa.alphabet.join(', '));
      setStartState(example.nfa.startState);
      setAcceptStatesStr(example.nfa.acceptStates.join(', '));
      // Check if example has epsilon transitions
      let hasEps = false;
      const t: Record<string, Record<string, string>> = {};
      for (const [state, trans] of Object.entries(example.nfa.transitions)) {
        t[state] = {};
        for (const [sym, targets] of Object.entries(trans)) {
          t[state][sym] = targets.join(', ');
          if (sym === EPSILON && targets.length > 0) hasEps = true;
        }
      }
      setHasEpsilon(hasEps);
      setTransitions(t);
      setErrors([]);
      setWarnings([]);
      setFieldErrors({});
    },
    []
  );

  const handleSubmit = () => {
    const errs: string[] = [];
    const warns: string[] = [];
    const fErrs: Record<string, boolean> = {};

    if (states.length === 0) {
      errs.push('States (Q) tidak boleh kosong.');
      fErrs['states'] = true;
    } else {
      const seen = new Set<string>();
      for (const s of states) {
        if (seen.has(s)) {
          errs.push(`State "${s}" duplikat.`);
          fErrs['states'] = true;
        }
        seen.add(s);
      }
    }

    if (alphabet.length === 0) {
      errs.push('Alphabet (Σ) tidak boleh kosong.');
      fErrs['alphabet'] = true;
    }

    if (!startState) {
      errs.push('Start state (q₀) tidak boleh kosong.');
      fErrs['startState'] = true;
    } else if (states.length > 0 && !states.includes(startState)) {
      errs.push(`Start state "${startState}" bukan state yang valid.`);
      fErrs['startState'] = true;
    }

    const acceptStates = acceptStatesStr.split(',').map((s) => s.trim()).filter(Boolean);
    if (acceptStates.length === 0) {
      warns.push('Accept states (F) kosong.');
      fErrs['acceptStates'] = true;
    } else {
      for (const a of acceptStates) {
        if (states.length > 0 && !states.includes(a)) {
          errs.push(`Accept state "${a}" bukan state yang valid.`);
          fErrs['acceptStates'] = true;
        }
      }
    }

    // Build NFA transitions: parse comma-separated targets
    const nfaTransitions: Record<string, Record<string, string[]>> = {};
    for (const state of states) {
      nfaTransitions[state] = {};
      for (const sym of allSymbols) {
        const raw = transitions[state]?.[sym] ?? '';
        const targets = raw.split(',').map((s) => s.trim()).filter(Boolean);
        // Validate each target
        for (const t of targets) {
          if (!states.includes(t)) {
            errs.push(`Transisi δ(${state}, ${sym === EPSILON ? 'ε' : sym}) → "${t}" bukan state yang valid.`);
          }
        }
        nfaTransitions[state][sym] = targets;
      }
    }

    setErrors(errs);
    setWarnings(warns);
    setFieldErrors(fErrs);
    if (errs.length > 0) return;

    onSubmit({
      states,
      alphabet,
      transitions: nfaTransitions,
      startState,
      acceptStates,
    });
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{label}</h3>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {EXAMPLE_NFAS.map((ex) => (
            <button key={ex.name} className="btn btn-secondary btn-sm" onClick={() => loadExample(ex)} title={ex.name}>
              {ex.name}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <div>
          <label className="label">States (Q) <span style={{ color: 'var(--error)' }}>*</span></label>
          <input
            className="input input-mono"
            placeholder="q0, q1, q2"
            value={statesStr}
            onChange={(e) => { setStatesStr(e.target.value); setFieldErrors((p) => ({ ...p, states: false })); }}
            style={fieldErrors['states'] ? errorStyle : undefined}
          />
        </div>
        <div>
          <label className="label">Alphabet (Σ) <span style={{ color: 'var(--error)' }}>*</span></label>
          <input
            className="input input-mono"
            placeholder="a, b"
            value={alphabetStr}
            onChange={(e) => { setAlphabetStr(e.target.value); setFieldErrors((p) => ({ ...p, alphabet: false })); }}
            style={fieldErrors['alphabet'] ? errorStyle : undefined}
          />
        </div>
        <div>
          <label className="label">Start State (q₀) <span style={{ color: 'var(--error)' }}>*</span></label>
          <input
            className="input input-mono"
            placeholder="q0"
            value={startState}
            onChange={(e) => { setStartState(e.target.value.trim()); setFieldErrors((p) => ({ ...p, startState: false })); }}
            style={fieldErrors['startState'] ? errorStyle : undefined}
          />
        </div>
        <div>
          <label className="label">Accept States (F)</label>
          <input
            className="input input-mono"
            placeholder="q2"
            value={acceptStatesStr}
            onChange={(e) => { setAcceptStatesStr(e.target.value); setFieldErrors((p) => ({ ...p, acceptStates: false })); }}
            style={fieldErrors['acceptStates'] ? { borderColor: 'var(--warning)' } : undefined}
          />
        </div>
      </div>

      {/* Epsilon toggle */}
      <div style={{ marginBottom: 16 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
          <input
            type="checkbox"
            checked={hasEpsilon}
            onChange={(e) => setHasEpsilon(e.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <span style={{ color: 'var(--text-secondary)' }}>Sertakan transisi ε (epsilon)</span>
        </label>
      </div>

      {/* Transition Table — NFA style (multiple targets) */}
      {states.length > 0 && alphabet.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <label className="label">
            Transition Function (δ) <span style={{ color: 'var(--error)' }}>*</span>
            <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>
              Pisahkan target dengan koma untuk multi-target. Kosongkan jika tidak ada transisi.
            </span>
          </label>
          <table className="transition-table">
            <thead>
              <tr>
                <th>δ</th>
                {alphabet.map((sym) => (<th key={sym}>{sym}</th>))}
                {hasEpsilon && <th>ε</th>}
              </tr>
            </thead>
            <tbody>
              {states.map((state) => (
                <tr key={state}>
                  <td>
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {state === startState && '→ '}
                      {acceptStatesStr.split(',').map((s) => s.trim()).includes(state) && '* '}
                      {state}
                    </span>
                  </td>
                  {allSymbols.map((sym) => (
                    <td key={sym}>
                      <input
                        placeholder="∅"
                        value={transitions[state]?.[sym] ?? ''}
                        onChange={(e) => updateTransition(state, sym, e.target.value)}
                        style={{ minWidth: 70 }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Errors */}
      {errors.length > 0 && (
        <div style={{ padding: '12px 14px', background: 'var(--error-glow)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.3)', color: 'var(--error)', fontSize: 13, marginBottom: 12 }}>
          {errors.map((e, i) => (
            <div key={i} style={{ marginBottom: i < errors.length - 1 ? 4 : 0 }}>• {e}</div>
          ))}
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && errors.length === 0 && (
        <div style={{ padding: '12px 14px', background: 'rgba(245, 158, 11, 0.08)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245, 158, 11, 0.3)', color: 'var(--warning)', fontSize: 13, marginBottom: 12 }}>
          {warnings.map((w, i) => (
            <div key={i} style={{ marginBottom: i < warnings.length - 1 ? 4 : 0 }}>• {w}</div>
          ))}
        </div>
      )}

      <button className="btn btn-primary" onClick={handleSubmit}>Set NFA</button>
    </div>
  );
}
