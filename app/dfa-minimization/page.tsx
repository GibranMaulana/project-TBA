'use client';

import { useState, useCallback } from 'react';
import type { DFA, MinimizationResult } from '@/lib/automata/types';
import { minimizeDFA } from '@/lib/automata/minimize';
import DFAInput from '@/app/_components/DFAInput';
import AutomataVisualizer from '@/app/_components/AutomataVisualizer';

const NON_MINIMAL_EXAMPLE: DFA = {
  states: ['q0', 'q1', 'q2', 'q3', 'q4'],
  alphabet: ['a', 'b'],
  transitions: {
    q0: { a: 'q1', b: 'q2' },
    q1: { a: 'q1', b: 'q3' },
    q2: { a: 'q1', b: 'q2' },
    q3: { a: 'q1', b: 'q4' },
    q4: { a: 'q1', b: 'q2' },
  },
  startState: 'q0',
  acceptStates: ['q4'],
};

export default function DFAMinimizationPage() {
  const [result, setResult] = useState<MinimizationResult | null>(null);

  const handleSubmit = useCallback((dfa: DFA) => {
    const minimized = minimizeDFA(dfa);
    setResult(minimized);
  }, []);

  return (
    <div style={{ maxWidth: 1100 }}>
      <h1 className="section-title">DFA Minimization</h1>
      <p className="section-subtitle">
        Input sebuah DFA, lalu minimisasi menggunakan Hopcroft&apos;s Algorithm.
      </p>

      <DFAInput
        onSubmit={handleSubmit}
        label="Input DFA (Non-Minimal)"
        initialDFA={NON_MINIMAL_EXAMPLE}
      />

      {result && (
        <div style={{ marginTop: 24 }} className="animate-fade-in">
          {/* Summary Card */}
          <div
            className="glass-card"
            style={{
              padding: '20px 24px',
              marginBottom: 20,
              background:
                result.removedStates.length > 0 ||
                result.mergedGroups.length > 0
                  ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.08), transparent)'
                  : 'linear-gradient(135deg, rgba(108, 99, 255, 0.08), transparent)',
              borderColor:
                result.removedStates.length > 0 ||
                result.mergedGroups.length > 0
                  ? 'rgba(16, 185, 129, 0.3)'
                  : 'rgba(108, 99, 255, 0.3)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
                  {result.original.states.length ===
                  result.minimized.states.length
                    ? 'DFA sudah minimal'
                    : 'DFA berhasil diminimisasi'}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {result.original.states.length} states →{' '}
                  {result.minimized.states.length} states
                  {result.removedStates.length > 0 && (
                    <span>
                      {' '}
                      • {result.removedStates.length} unreachable state
                      dihapus
                    </span>
                  )}
                  {result.mergedGroups.length > 0 && (
                    <span>
                      {' '}
                      • {result.mergedGroups.length} group
                      equivalent state di-merge
                    </span>
                  )}
                </div>
              </div>
              <div
                style={{
                  fontSize: 36,
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  color:
                    result.original.states.length >
                    result.minimized.states.length
                      ? 'var(--success)'
                      : 'var(--accent-light)',
                }}
              >
                {result.original.states.length > result.minimized.states.length
                  ? `-${
                      result.original.states.length -
                      result.minimized.states.length
                    }`
                  : '='}
              </div>
            </div>
          </div>

          {/* Before / After Comparison */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 20,
            }}
          >
            {/* Original */}
            <div>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 12,
                }}
              >
                ORIGINAL ({result.original.states.length} states)
              </h3>
              <AutomataVisualizer automaton={result.original} />

              <div
                className="glass-card"
                style={{ padding: 16, marginTop: 12 }}
              >
                <table className="transition-table">
                  <thead>
                    <tr>
                      <th>δ</th>
                      {result.original.alphabet.map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.original.states.map((state) => (
                      <tr
                        key={state}
                        style={
                          result.removedStates.includes(state)
                            ? {
                                textDecoration: 'line-through',
                                opacity: 0.4,
                              }
                            : undefined
                        }
                      >
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {state === result.original.startState && '→ '}
                          {result.original.acceptStates.includes(state) &&
                            '* '}
                          {state}
                          {result.removedStates.includes(state) && ' (unreachable)'}
                        </td>
                        {result.original.alphabet.map((sym) => (
                          <td key={sym} className="mono">
                            {result.original.transitions[state]?.[sym] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Minimized */}
            <div>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--success)',
                  marginBottom: 12,
                }}
              >
                MINIMIZED ({result.minimized.states.length} states)
              </h3>
              <AutomataVisualizer automaton={result.minimized} />

              <div
                className="glass-card"
                style={{ padding: 16, marginTop: 12 }}
              >
                <table className="transition-table">
                  <thead>
                    <tr>
                      <th>δ</th>
                      {result.minimized.alphabet.map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.minimized.states.map((state) => (
                      <tr key={state}>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {state === result.minimized.startState && '→ '}
                          {result.minimized.acceptStates.includes(state) &&
                            '* '}
                          {state}
                        </td>
                        {result.minimized.alphabet.map((sym) => (
                          <td key={sym} className="mono">
                            {result.minimized.transitions[state]?.[sym] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* State Mapping Details */}
          {result.mergedGroups.length > 0 && (
            <div
              className="glass-card"
              style={{ padding: 20, marginTop: 20 }}
            >
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 12,
                }}
              >
                STATE MAPPING
              </h3>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                {result.mergedGroups.map((group, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 16px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                      fontSize: 13,
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {`{${group.join(', ')}}`} →{' '}
                    <strong>{result.stateMapping[group[0]]}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.removedStates.length > 0 && (
            <div
              className="glass-card"
              style={{ padding: 20, marginTop: 12 }}
            >
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--error)',
                  marginBottom: 8,
                }}
              >
                UNREACHABLE STATES REMOVED
              </h3>
              <div className="mono" style={{ fontSize: 14 }}>
                {result.removedStates.join(', ')}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
