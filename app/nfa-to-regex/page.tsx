'use client';

import { useState, useCallback } from 'react';
import type { NFA } from '@/lib/automata/types';
import { EPSILON } from '@/lib/automata/types';
import { nfaToRegexWithSteps } from '@/lib/automata/nfa-to-regex';
import type { StateEliminationStep } from '@/lib/automata/nfa-to-regex';
import NFAInput from '@/app/_components/NFAInput';

export default function NFAToRegexPage() {
  const [result, setResult] = useState<{
    regex: string;
    steps: StateEliminationStep[];
    nfa: NFA;
  } | null>(null);

  const handleSubmit = useCallback((nfa: NFA) => {
    const { regex, steps } = nfaToRegexWithSteps(nfa);
    setResult({ regex, steps, nfa });
  }, []);

  return (
    <div style={{ maxWidth: 1100 }}>
      <h1 className="section-title">NFA → Regex</h1>
      <p className="section-subtitle">
        Input sebuah NFA (termasuk ε-NFA), lalu konversi menjadi Regular
        Expression menggunakan algoritma State Elimination.
      </p>

      <NFAInput onSubmit={handleSubmit} label="Definisi NFA" />

      {result && (
        <div style={{ marginTop: 24 }} className="animate-fade-in">
          {/* Result: Final Regex */}
          <div
            className="glass-card"
            style={{
              padding: '24px 32px',
              marginBottom: 24,
              background:
                'linear-gradient(135deg, rgba(236, 72, 153, 0.08), transparent)',
              borderColor: 'rgba(236, 72, 153, 0.3)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                marginBottom: 12,
              }}
            >
              Regular Expression
            </div>
            <div
              className="mono"
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: 'var(--accent-light)',
                wordBreak: 'break-all',
                lineHeight: 1.4,
              }}
            >
              {result.regex}
            </div>
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-muted)',
                marginTop: 12,
              }}
            >
              L(NFA) = L({result.regex})
            </div>
          </div>

          {/* NFA Summary */}
          <div
            className="glass-card"
            style={{ padding: 20, marginBottom: 24 }}
          >
            <h3
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: 12,
              }}
            >
              NFA DEFINITION
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 16,
                fontSize: 13,
              }}
            >
              <div>
                <span className="label">Q</span>
                <span className="mono">
                  {`{${result.nfa.states.join(', ')}}`}
                </span>
              </div>
              <div>
                <span className="label">Σ</span>
                <span className="mono">
                  {`{${result.nfa.alphabet.join(', ')}}`}
                </span>
              </div>
              <div>
                <span className="label">q₀</span>
                <span className="mono">{result.nfa.startState}</span>
              </div>
              <div>
                <span className="label">F</span>
                <span className="mono">
                  {`{${result.nfa.acceptStates.join(', ')}}`}
                </span>
              </div>
            </div>

            {/* NFA Transition Table */}
            <div style={{ marginTop: 16, overflowX: 'auto' }}>
              <table className="transition-table">
                <thead>
                  <tr>
                    <th>δ</th>
                    {result.nfa.alphabet.map((sym) => (
                      <th key={sym}>{sym}</th>
                    ))}
                    {Object.values(result.nfa.transitions).some(
                      (t) => t[EPSILON] && t[EPSILON].length > 0
                    ) && <th>ε</th>}
                  </tr>
                </thead>
                <tbody>
                  {result.nfa.states.map((state) => {
                    const hasEps = Object.values(result.nfa.transitions).some(
                      (t) => t[EPSILON] && t[EPSILON].length > 0
                    );
                    return (
                      <tr key={state}>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {state === result.nfa.startState && '→ '}
                          {result.nfa.acceptStates.includes(state) && '* '}
                          {state}
                        </td>
                        {result.nfa.alphabet.map((sym) => (
                          <td key={sym} className="mono">
                            {result.nfa.transitions[state]?.[sym]?.length
                              ? `{${result.nfa.transitions[state][sym].join(', ')}}`
                              : '∅'}
                          </td>
                        ))}
                        {hasEps && (
                          <td className="mono">
                            {result.nfa.transitions[state]?.[EPSILON]?.length
                              ? `{${result.nfa.transitions[state][EPSILON].join(', ')}}`
                              : '∅'}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* State Elimination Steps */}
          {result.steps.length > 0 && (
            <div className="glass-card" style={{ padding: 24 }}>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 16,
                }}
              >
                STATE ELIMINATION STEPS
              </h3>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                {result.steps.map((step, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '16px 20px',
                      background: 'var(--bg-tertiary)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: 'var(--accent)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>
                          Eliminasi state{' '}
                          <span
                            className="mono"
                            style={{
                              color: 'var(--error)',
                              textDecoration: 'line-through',
                            }}
                          >
                            {step.eliminatedState}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-muted)',
                            marginTop: 2,
                          }}
                        >
                          {step.remainingStates.length > 0
                            ? `Sisa: {${step.remainingStates.join(', ')}}`
                            : 'Semua state telah dieliminasi'}
                        </div>
                      </div>
                    </div>

                    {step.currentRegex && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: '8px 12px',
                          background: 'rgba(236, 72, 153, 0.06)',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid rgba(236, 72, 153, 0.15)',
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            color: 'var(--text-muted)',
                            marginRight: 8,
                          }}
                        >
                          R =
                        </span>
                        <span
                          className="mono"
                          style={{
                            fontSize: 14,
                            color: 'var(--accent-light)',
                            wordBreak: 'break-all',
                          }}
                        >
                          {step.currentRegex}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
