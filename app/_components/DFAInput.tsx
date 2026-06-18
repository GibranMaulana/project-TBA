'use client';

import { useState, useCallback, useMemo } from 'react';
import type { DFA } from '@/lib/automata/types';

interface DFAInputProps {
  onSubmit: (dfa: DFA) => void;
  label?: string;
  initialDFA?: DFA;
}

const EXAMPLE_DFAS: { name: string; dfa: DFA }[] = [
  {
    name: 'Berakhiran "ab"',
    dfa: {
      states: ['q0', 'q1', 'q2'],
      alphabet: ['a', 'b'],
      transitions: {
        q0: { a: 'q1', b: 'q0' },
        q1: { a: 'q1', b: 'q2' },
        q2: { a: 'q1', b: 'q0' },
      },
      startState: 'q0',
      acceptStates: ['q2'],
    },
  },
  {
    name: 'Genap jumlah "a"',
    dfa: {
      states: ['q0', 'q1'],
      alphabet: ['a', 'b'],
      transitions: {
        q0: { a: 'q1', b: 'q0' },
        q1: { a: 'q0', b: 'q1' },
      },
      startState: 'q0',
      acceptStates: ['q0'],
    },
  },
  {
    name: 'Mengandung "01"',
    dfa: {
      states: ['q0', 'q1', 'q2'],
      alphabet: ['0', '1'],
      transitions: {
        q0: { '0': 'q1', '1': 'q0' },
        q1: { '0': 'q1', '1': 'q2' },
        q2: { '0': 'q2', '1': 'q2' },
      },
      startState: 'q0',
      acceptStates: ['q2'],
    },
  },
];

const errorStyle: React.CSSProperties = {
  borderColor: 'var(--error)',
  boxShadow: '0 0 0 2px var(--error-glow)',
};

const warningBadge: React.CSSProperties = {
  fontSize: 11,
  color: 'var(--warning)',
  marginTop: 4,
  display: 'block',
};

export default function DFAInput({
  onSubmit,
  label = 'Input DFA',
  initialDFA,
}: DFAInputProps) {
  const [statesStr, setStatesStr] = useState(
    initialDFA?.states.join(', ') ?? ''
  );
  const [alphabetStr, setAlphabetStr] = useState(
    initialDFA?.alphabet.join(', ') ?? ''
  );
  const [startState, setStartState] = useState(initialDFA?.startState ?? '');
  const [acceptStatesStr, setAcceptStatesStr] = useState(
    initialDFA?.acceptStates.join(', ') ?? ''
  );
  const [transitions, setTransitions] = useState<
    Record<string, Record<string, string>>
  >(initialDFA?.transitions ?? {});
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

  const updateTransition = useCallback(
    (state: string, symbol: string, value: string) => {
      setTransitions((prev) => ({
        ...prev,
        [state]: { ...prev[state], [symbol]: value.trim() },
      }));
    },
    []
  );

  const loadExample = useCallback(
    (example: (typeof EXAMPLE_DFAS)[number]) => {
      setStatesStr(example.dfa.states.join(', '));
      setAlphabetStr(example.dfa.alphabet.join(', '));
      setStartState(example.dfa.startState);
      setAcceptStatesStr(example.dfa.acceptStates.join(', '));
      setTransitions(example.dfa.transitions);
      setErrors([]);
      setWarnings([]);
      setFieldErrors({});
    },
    []
  );

  const getTransitionError = useCallback(
    (state: string, symbol: string): string | null => {
      const val = transitions[state]?.[symbol];
      if (!val) return null;
      if (!states.includes(val)) return `"${val}" bukan state yang valid`;
      return null;
    },
    [transitions, states]
  );

  const handleSubmit = () => {
    const errs: string[] = [];
    const warns: string[] = [];
    const fErrs: Record<string, boolean> = {};

    // 1. States
    if (states.length === 0) {
      errs.push('States (Q) tidak boleh kosong.');
      fErrs['states'] = true;
    } else {
      const seen = new Set<string>();
      for (const s of states) {
        if (seen.has(s)) {
          errs.push(`State "${s}" duplikat. Setiap state harus unik.`);
          fErrs['states'] = true;
        }
        seen.add(s);
      }
    }

    // 2. Alphabet
    if (alphabet.length === 0) {
      errs.push('Alphabet (Σ) tidak boleh kosong.');
      fErrs['alphabet'] = true;
    } else {
      const seen = new Set<string>();
      for (const a of alphabet) {
        if (seen.has(a)) {
          errs.push(`Simbol "${a}" duplikat di alphabet.`);
          fErrs['alphabet'] = true;
        }
        if (a.length !== 1) {
          errs.push(`Simbol alphabet harus 1 karakter, ditemukan: "${a}".`);
          fErrs['alphabet'] = true;
        }
        seen.add(a);
      }
    }

    // 3. Start state
    if (!startState) {
      errs.push('Start state (q₀) tidak boleh kosong.');
      fErrs['startState'] = true;
    } else if (states.length > 0 && !states.includes(startState)) {
      errs.push(`Start state "${startState}" harus merupakan salah satu state di Q.`);
      fErrs['startState'] = true;
    }

    // 4. Accept states
    const acceptStates = acceptStatesStr.split(',').map((s) => s.trim()).filter(Boolean);
    if (acceptStates.length === 0) {
      warns.push('Accept states (F) kosong. DFA tidak akan menerima string apapun.');
      fErrs['acceptStates'] = true;
    } else {
      for (const a of acceptStates) {
        if (states.length > 0 && !states.includes(a)) {
          errs.push(`Accept state "${a}" bukan merupakan state di Q.`);
          fErrs['acceptStates'] = true;
        }
      }
    }

    // 5. Transitions
    if (states.length > 0 && alphabet.length > 0) {
      let missingCount = 0;
      for (const state of states) {
        for (const symbol of alphabet) {
          const target = transitions[state]?.[symbol];
          if (!target) {
            missingCount++;
          } else if (!states.includes(target)) {
            errs.push(`Transisi δ(${state}, ${symbol}) = "${target}" menuju state yang tidak ada di Q.`);
          }
        }
      }
      if (missingCount > 0) {
        warns.push(`${missingCount} transisi belum diisi. DFA mungkin tidak lengkap (partial DFA).`);
      }
    }

    setErrors(errs);
    setWarnings(warns);
    setFieldErrors(fErrs);
    if (errs.length > 0) return;

    onSubmit({ states, alphabet, transitions, startState, acceptStates });
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{label}</h3>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {EXAMPLE_DFAS.map((ex) => (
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
          {states.length > 0 && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              {states.length} state terdefinisi
            </span>
          )}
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
          {alphabet.length > 0 && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
              {alphabet.length} simbol: {`{${alphabet.join(', ')}}`}
            </span>
          )}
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
          {startState && states.length > 0 && !states.includes(startState) && (
            <span style={warningBadge}>&quot;{startState}&quot; belum ada di daftar states</span>
          )}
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

      {/* Transition Table */}
      {states.length > 0 && alphabet.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <label className="label">Transition Function (δ) <span style={{ color: 'var(--error)' }}>*</span></label>
          <table className="transition-table">
            <thead>
              <tr>
                <th>δ</th>
                {alphabet.map((sym) => (<th key={sym}>{sym}</th>))}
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
                  {alphabet.map((sym) => {
                    const err = getTransitionError(state, sym);
                    return (
                      <td key={sym}>
                        <input
                          placeholder="—"
                          value={transitions[state]?.[sym] ?? ''}
                          onChange={(e) => updateTransition(state, sym, e.target.value)}
                          style={err ? { borderColor: 'var(--error)', color: 'var(--error)' } : undefined}
                          title={err ?? undefined}
                        />
                      </td>
                    );
                  })}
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

      <button className="btn btn-primary" onClick={handleSubmit}>Set DFA</button>
    </div>
  );
}
