'use client';

import { useState, useCallback } from 'react';
import type { DFA } from '@/lib/automata/types';
import TokenInput from './ui/TokenInput';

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
  const [states, setStates] = useState<string[]>(initialDFA?.states ?? []);
  const [alphabet, setAlphabet] = useState<string[]>(initialDFA?.alphabet ?? []);
  const [startState, setStartState] = useState(initialDFA?.startState ?? '');
  const [acceptStates, setAcceptStates] = useState<string[]>(initialDFA?.acceptStates ?? []);
  const [transitions, setTransitions] = useState<
    Record<string, Record<string, string>>
  >(initialDFA?.transitions ?? {});
  
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | boolean>>({});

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
      setStates(example.dfa.states);
      setAlphabet(example.dfa.alphabet);
      setStartState(example.dfa.startState);
      setAcceptStates(example.dfa.acceptStates);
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

  const focusFirstError = (fErrs: Record<string, string | boolean>) => {
    const fieldOrder = ['states', 'alphabet', 'startState', 'acceptStates'];
    for (const key of fieldOrder) {
      if (fErrs[key]) {
        const el = document.getElementById(`dfa-${key}`);
        if (el) {
          el.focus();
          break;
        }
      }
    }
  };

  const handleSubmit = () => {
    const errs: string[] = [];
    const warns: string[] = [];
    const fErrs: Record<string, string | boolean> = {};

    // 1. States
    if (states.length === 0) {
      errs.push('States (Q) tidak boleh kosong.');
      fErrs['states'] = 'States (Q) tidak boleh kosong.';
    } else {
      const seen = new Set<string>();
      for (const s of states) {
        if (seen.has(s)) {
          errs.push(`State "${s}" duplikat. Setiap state harus unik.`);
          fErrs['states'] = `State "${s}" duplikat.`;
        }
        seen.add(s);
      }
    }

    // 2. Alphabet
    if (alphabet.length === 0) {
      errs.push('Alphabet (Σ) tidak boleh kosong.');
      fErrs['alphabet'] = 'Alphabet (Σ) tidak boleh kosong.';
    } else {
      const seen = new Set<string>();
      for (const a of alphabet) {
        if (seen.has(a)) {
          errs.push(`Simbol "${a}" duplikat di alphabet.`);
          fErrs['alphabet'] = `Simbol "${a}" duplikat.`;
        }
        if (a.length !== 1) {
          errs.push(`Simbol alphabet harus 1 karakter, ditemukan: "${a}".`);
          fErrs['alphabet'] = `Simbol "${a}" bukan 1 karakter.`;
        }
        seen.add(a);
      }
    }

    // 3. Start state
    if (!startState) {
      errs.push('Start state (q₀) tidak boleh kosong.');
      fErrs['startState'] = 'Start state (q₀) tidak boleh kosong.';
    } else if (states.length > 0 && !states.includes(startState)) {
      errs.push(`Start state "${startState}" harus merupakan salah satu state di Q.`);
      fErrs['startState'] = `Harus berupa salah satu state di Q.`;
    }

    // 4. Accept states
    if (acceptStates.length === 0) {
      warns.push('Accept states (F) kosong. DFA tidak akan menerima string apapun.');
    } else {
      for (const a of acceptStates) {
        if (states.length > 0 && !states.includes(a)) {
          errs.push(`Accept state "${a}" bukan merupakan state di Q.`);
          fErrs['acceptStates'] = `State "${a}" bukan bagian dari Q.`;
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
    if (errs.length > 0) {
      setTimeout(() => focusFirstError(fErrs), 0);
      return;
    }

    onSubmit({ states, alphabet, transitions, startState, acceptStates });
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{label}</h3>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {EXAMPLE_DFAS.map((ex) => (
            <button key={ex.name} type="button" className="btn btn-secondary btn-sm" onClick={() => loadExample(ex)} title={ex.name}>
              {ex.name}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <div>
          <TokenInput
            id="dfa-states"
            label={<>States (Q)</>}
            value={states}
            onChange={(val) => { setStates(val); setFieldErrors((p) => ({ ...p, states: false })); }}
            placeholder="e.g., q0, q1…"
            error={fieldErrors['states']}
            required
          />
        </div>
        <div>
          <TokenInput
            id="dfa-alphabet"
            label={<>Alphabet (Σ)</>}
            value={alphabet}
            onChange={(val) => { setAlphabet(val); setFieldErrors((p) => ({ ...p, alphabet: false })); }}
            placeholder="e.g., a, b…"
            error={fieldErrors['alphabet']}
            required
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="dfa-startState" className="label" style={{ cursor: 'pointer', marginBottom: 0 }}>
            Start State (q₀) <span style={{ color: 'var(--error)' }}>*</span>
          </label>
          <input
            id="dfa-startState"
            name="dfa-startState"
            autoComplete="off"
            spellCheck={false}
            className="input input-mono"
            placeholder="e.g., q0…"
            value={startState}
            onChange={(e) => { setStartState(e.target.value.trim()); setFieldErrors((p) => ({ ...p, startState: false })); }}
            onKeyDown={handleInputKeyDown}
            style={fieldErrors['startState'] ? errorStyle : undefined}
          />
          {typeof fieldErrors['startState'] === 'string' && (
            <span style={{ fontSize: '12px', color: 'var(--error)' }}>{fieldErrors['startState']}</span>
          )}
          {startState && states.length > 0 && !states.includes(startState) && !fieldErrors['startState'] && (
            <span style={warningBadge}>&quot;{startState}&quot; belum ada di daftar states</span>
          )}
        </div>
        <div>
          <TokenInput
            id="dfa-acceptStates"
            label={<>Accept States (F)</>}
            value={acceptStates}
            onChange={(val) => { setAcceptStates(val); setFieldErrors((p) => ({ ...p, acceptStates: false })); }}
            placeholder="e.g., q2…"
            error={fieldErrors['acceptStates']}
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
                      {acceptStates.includes(state) && '* '}
                      {state}
                    </span>
                  </td>
                  {alphabet.map((sym) => {
                    const err = getTransitionError(state, sym);
                    return (
                      <td key={sym}>
                        <input
                          id={`dfa-trans-${state}-${sym}`}
                          name={`dfa-trans-${state}-${sym}`}
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="—"
                          value={transitions[state]?.[sym] ?? ''}
                          onChange={(e) => updateTransition(state, sym, e.target.value)}
                          onKeyDown={handleInputKeyDown}
                          style={err ? { borderColor: 'var(--error)', color: 'var(--error)', boxShadow: '0 0 0 2px var(--error-glow)' } : undefined}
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

      {/* Global Errors / Warnings */}
      {errors.length > 0 && (
        <div style={{ padding: '12px 14px', background: 'var(--error-glow)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.3)', color: 'var(--error)', fontSize: 13, marginBottom: 12 }} aria-live="polite">
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Terdapat error:</div>
          {errors.map((e, i) => (
            <div key={i} style={{ marginBottom: i < errors.length - 1 ? 4 : 0 }}>• {e}</div>
          ))}
        </div>
      )}

      {warnings.length > 0 && errors.length === 0 && (
        <div style={{ padding: '12px 14px', background: 'rgba(245, 158, 11, 0.08)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245, 158, 11, 0.3)', color: 'var(--warning)', fontSize: 13, marginBottom: 12 }} aria-live="polite">
          {warnings.map((w, i) => (
            <div key={i} style={{ marginBottom: i < warnings.length - 1 ? 4 : 0 }}>• {w}</div>
          ))}
        </div>
      )}

      <button type="button" className="btn btn-primary" onClick={handleSubmit}>Update DFA Configuration</button>
    </div>
  );
}
