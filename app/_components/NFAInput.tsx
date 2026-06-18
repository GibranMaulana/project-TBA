'use client';

import { useState, useCallback, useMemo } from 'react';
import type { NFA } from '@/lib/automata/types';
import { EPSILON } from '@/lib/automata/types';
import TokenInput from './ui/TokenInput';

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
  const [states, setStates] = useState<string[]>(initialNFA?.states ?? []);
  const [alphabet, setAlphabet] = useState<string[]>(initialNFA?.alphabet ?? []);
  const [startState, setStartState] = useState(initialNFA?.startState ?? '');
  const [acceptStates, setAcceptStates] = useState<string[]>(initialNFA?.acceptStates ?? []);
  const [hasEpsilon, setHasEpsilon] = useState(false);
  const [transitions, setTransitions] = useState<
    Record<string, Record<string, string>>
  >(() => {
    if (!initialNFA) return {};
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | boolean>>({});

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
      setStates(example.nfa.states);
      setAlphabet(example.nfa.alphabet);
      setStartState(example.nfa.startState);
      setAcceptStates(example.nfa.acceptStates);
      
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

  const focusFirstError = (fErrs: Record<string, string | boolean>) => {
    const fieldOrder = ['states', 'alphabet', 'startState', 'acceptStates'];
    for (const key of fieldOrder) {
      if (fErrs[key]) {
        const el = document.getElementById(`nfa-${key}`);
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

    if (states.length === 0) {
      errs.push('States (Q) tidak boleh kosong.');
      fErrs['states'] = 'States (Q) tidak boleh kosong.';
    } else {
      const seen = new Set<string>();
      for (const s of states) {
        if (seen.has(s)) {
          errs.push(`State "${s}" duplikat.`);
          fErrs['states'] = `State "${s}" duplikat.`;
        }
        seen.add(s);
      }
    }

    if (alphabet.length === 0) {
      errs.push('Alphabet (Σ) tidak boleh kosong.');
      fErrs['alphabet'] = 'Alphabet (Σ) tidak boleh kosong.';
    }

    if (!startState) {
      errs.push('Start state (q₀) tidak boleh kosong.');
      fErrs['startState'] = 'Start state (q₀) tidak boleh kosong.';
    } else if (states.length > 0 && !states.includes(startState)) {
      errs.push(`Start state "${startState}" bukan state yang valid.`);
      fErrs['startState'] = `Bukan state yang valid.`;
    }

    if (acceptStates.length === 0) {
      warns.push('Accept states (F) kosong.');
    } else {
      for (const a of acceptStates) {
        if (states.length > 0 && !states.includes(a)) {
          errs.push(`Accept state "${a}" bukan state yang valid.`);
          fErrs['acceptStates'] = `State "${a}" bukan state yang valid.`;
        }
      }
    }

    const nfaTransitions: Record<string, Record<string, string[]>> = {};
    for (const state of states) {
      nfaTransitions[state] = {};
      for (const sym of allSymbols) {
        const raw = transitions[state]?.[sym] ?? '';
        const targets = raw.split(',').map((s) => s.trim()).filter(Boolean);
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
    if (errs.length > 0) {
      setTimeout(() => focusFirstError(fErrs), 0);
      return;
    }

    onSubmit({
      states,
      alphabet,
      transitions: nfaTransitions,
      startState,
      acceptStates,
    });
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
          {EXAMPLE_NFAS.map((ex) => (
            <button key={ex.name} type="button" className="btn btn-secondary btn-sm" onClick={() => loadExample(ex)} title={ex.name}>
              {ex.name}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <div>
          <TokenInput
            id="nfa-states"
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
            id="nfa-alphabet"
            label={<>Alphabet (Σ)</>}
            value={alphabet}
            onChange={(val) => { setAlphabet(val); setFieldErrors((p) => ({ ...p, alphabet: false })); }}
            placeholder="e.g., a, b…"
            error={fieldErrors['alphabet']}
            required
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label htmlFor="nfa-startState" className="label" style={{ cursor: 'pointer', marginBottom: 0 }}>
            Start State (q₀) <span style={{ color: 'var(--error)' }}>*</span>
          </label>
          <input
            id="nfa-startState"
            name="nfa-startState"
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
        </div>
        <div>
          <TokenInput
            id="nfa-acceptStates"
            label={<>Accept States (F)</>}
            value={acceptStates}
            onChange={(val) => { setAcceptStates(val); setFieldErrors((p) => ({ ...p, acceptStates: false })); }}
            placeholder="e.g., q2…"
            error={fieldErrors['acceptStates']}
          />
        </div>
      </div>

      {/* Epsilon toggle */}
      <div style={{ marginBottom: 16 }}>
        <label htmlFor="nfa-epsilon" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
          <input
            id="nfa-epsilon"
            name="nfa-epsilon"
            type="checkbox"
            checked={hasEpsilon}
            onChange={(e) => setHasEpsilon(e.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <span style={{ color: 'var(--text-secondary)' }}>Sertakan transisi ε (epsilon)</span>
        </label>
      </div>

      {/* Transition Table */}
      {states.length > 0 && alphabet.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <label className="label">
            Transition Function (δ) <span style={{ color: 'var(--error)' }}>*</span>
            <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>
              Pisahkan target dengan koma. Kosongkan jika ∅.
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
                      {acceptStates.includes(state) && '* '}
                      {state}
                    </span>
                  </td>
                  {allSymbols.map((sym) => {
                    const raw = transitions[state]?.[sym] ?? '';
                    const targets = raw.split(',').map((s) => s.trim()).filter(Boolean);
                    const invalidTargets = targets.filter((t) => !states.includes(t));
                    const err = invalidTargets.length > 0 ? true : false;
                    
                    return (
                      <td key={sym}>
                        <input
                          id={`nfa-trans-${state}-${sym}`}
                          name={`nfa-trans-${state}-${sym}`}
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="∅"
                          value={transitions[state]?.[sym] ?? ''}
                          onChange={(e) => updateTransition(state, sym, e.target.value)}
                          onKeyDown={handleInputKeyDown}
                          style={err ? { borderColor: 'var(--error)', color: 'var(--error)', boxShadow: '0 0 0 2px var(--error-glow)' } : { minWidth: 70 }}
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

      <button type="button" className="btn btn-primary" onClick={handleSubmit}>Update NFA Configuration</button>
    </div>
  );
}
