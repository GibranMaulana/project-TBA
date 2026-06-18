'use client';

import { useState, useCallback } from 'react';
import type { DFA, EquivalenceResult } from '@/lib/automata/types';
import { checkEquivalence } from '@/lib/automata/equivalence';
import { simulateDFA } from '@/lib/automata/dfa';
import DFAInput from '@/app/_components/DFAInput';
import AutomataVisualizer from '@/app/_components/AutomataVisualizer';

export default function DFAEquivalencePage() {
  const [dfa1, setDFA1] = useState<DFA | null>(null);
  const [dfa2, setDFA2] = useState<DFA | null>(null);
  const [result, setResult] = useState<EquivalenceResult | null>(null);

  const handleDFA1 = useCallback((dfa: DFA) => {
    setDFA1(dfa);
    setResult(null);
  }, []);

  const handleDFA2 = useCallback((dfa: DFA) => {
    setDFA2(dfa);
    setResult(null);
  }, []);

  const handleCheck = () => {
    if (!dfa1 || !dfa2) return;
    const res = checkEquivalence(dfa1, dfa2);
    setResult(res);
  };

  return (
    <div style={{ maxWidth: 1100 }}>
      <h1 className="section-title">DFA Equivalence</h1>
      <p className="section-subtitle">
        Input dua buah DFA, kemudian cek apakah keduanya menerima bahasa yang
        sama (equivalen).
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 20,
        }}
      >
        <DFAInput onSubmit={handleDFA1} label="DFA ₁" />
        <DFAInput onSubmit={handleDFA2} label="DFA ₂" />
      </div>

      {/* Visualizers */}
      {(dfa1 || dfa2) && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 20,
            marginTop: 20,
          }}
        >
          {dfa1 && (
            <div>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 8,
                }}
              >
                DFA ₁ DIAGRAM
              </h3>
              <AutomataVisualizer automaton={dfa1} height={280} />
            </div>
          )}
          {dfa2 && (
            <div>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 8,
                }}
              >
                DFA ₂ DIAGRAM
              </h3>
              <AutomataVisualizer automaton={dfa2} height={280} />
            </div>
          )}
        </div>
      )}

      {/* Check Button */}
      {dfa1 && dfa2 && (
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleCheck}
            style={{ minWidth: 250 }}
          >
            Cek Equivalensi
          </button>
        </div>
      )}

      {/* Result */}
      {result && (
        <div
          className="animate-scale-in"
          style={{
            marginTop: 24,
          }}
        >
          <div
            className={`glass-card ${
              result.equivalent ? 'result-accepted' : 'result-rejected'
            }`}
            style={{
              padding: '28px 32px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 48, marginBottom: 12 }}>
              {result.equivalent ? (
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 12l3 3 5-5" />
                </svg>
              ) : (
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M15 9l-6 6" />
                  <path d="M9 9l6 6" />
                </svg>
              )}
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                marginBottom: 8,
                color: result.equivalent
                  ? 'var(--success)'
                  : 'var(--error)',
              }}
            >
              {result.equivalent ? 'EQUIVALEN' : 'TIDAK EQUIVALEN'}
            </div>
            <div
              style={{
                fontSize: 14,
                color: 'var(--text-secondary)',
                maxWidth: 500,
                margin: '0 auto',
                lineHeight: 1.7,
              }}
            >
              {result.equivalent
                ? 'Kedua DFA menerima bahasa (language) yang sama. L(DFA₁) = L(DFA₂)'
                : `Ditemukan string yang membedakan kedua DFA.`}
            </div>
          </div>

          {/* Counter Example */}
          {!result.equivalent && result.counterExample !== undefined && (
            <div
              className="glass-card"
              style={{ padding: 24, marginTop: 16 }}
            >
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 16,
                }}
              >
                COUNTEREXAMPLE
              </h3>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '16px 20px',
                  background: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  marginBottom: 16,
                }}
              >
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  String:
                </span>
                <span
                  className="mono"
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: 'var(--accent-light)',
                  }}
                >
                  &quot;{result.counterExample || 'ε'}&quot;
                </span>
                <span
                  style={{
                    marginLeft: 'auto',
                    fontSize: 13,
                    color: 'var(--text-secondary)',
                  }}
                >
                  Diterima oleh{' '}
                  <strong style={{ color: 'var(--success)' }}>
                    {result.acceptedBy}
                  </strong>{' '}
                  saja
                </span>
              </div>

              {/* Show simulation on both DFAs */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 16,
                }}
              >
                {[
                  { label: 'DFA ₁', dfa: dfa1! },
                  { label: 'DFA ₂', dfa: dfa2! },
                ].map(({ label, dfa }) => {
                  const sim = simulateDFA(dfa, result.counterExample!);
                  return (
                    <div
                      key={label}
                      style={{
                        padding: 16,
                        borderRadius: 'var(--radius-sm)',
                        background: sim.accepted
                          ? 'var(--success-glow)'
                          : 'var(--error-glow)',
                        border: `1px solid ${
                          sim.accepted ? 'var(--success)' : 'var(--error)'
                        }`,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          marginBottom: 8,
                        }}
                      >
                        {label}:{' '}
                        <span
                          style={{
                            color: sim.accepted
                              ? 'var(--success)'
                              : 'var(--error)',
                          }}
                        >
                          {sim.accepted ? 'ACCEPTED' : 'REJECTED'}
                        </span>
                      </div>
                      <div className="step-trace">
                        {sim.steps.map((step, idx) => (
                          <span
                            key={idx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                            }}
                          >
                            {idx === 0 && (
                              <span className="step-state">
                                {step.fromState}
                              </span>
                            )}
                            <span className="step-arrow">→</span>
                            <span className="step-symbol">{step.symbol}</span>
                            <span className="step-arrow">→</span>
                            <span className="step-state">
                              {typeof step.toState === 'string'
                                ? step.toState
                                : step.toState.join(', ')}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
