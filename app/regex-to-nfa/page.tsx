'use client';

import { useState, useCallback } from 'react';
import type { NFA } from '@/lib/automata/types';
import { regexToNFA } from '@/lib/automata/regex-to-nfa';
import { simulateNFA } from '@/lib/automata/nfa';
import { EPSILON } from '@/lib/automata/types';
import RegexInput from '@/app/_components/RegexInput';
import SimulationPanel from '@/app/_components/SimulationPanel';
import AutomataVisualizer from '@/app/_components/AutomataVisualizer';

export default function RegexToNFAPage() {
  const [nfa, setNFA] = useState<NFA | null>(null);
  const [pattern, setPattern] = useState('');
  const [activeStates, setActiveStates] = useState<string[]>([]);
  const [activeEdge, setActiveEdge] = useState<[string, string] | undefined>();

  const handleGenerate = useCallback((regex: string) => {
    const generatedNFA = regexToNFA(regex);
    setNFA(generatedNFA);
    setPattern(regex);
    setActiveStates([]);
    setActiveEdge(undefined);
  }, []);

  const handleSimulate = useCallback(
    (input: string) => {
      if (!nfa) throw new Error('NFA not set');
      return simulateNFA(nfa, input);
    },
    [nfa]
  );

  const handleStepChange = useCallback(
    (_step: number, states: string[], edge?: [string, string]) => {
      setActiveStates(states);
      setActiveEdge(edge);
    },
    []
  );

  return (
    <div style={{ maxWidth: 1100 }}>
      <h1 className="section-title">Regex → NFA</h1>
      <p className="section-subtitle">
        Konversi Regular Expression menjadi NFA (Thompson&apos;s Construction), lalu test
        string pada NFA.
      </p>

      <RegexInput onGenerate={handleGenerate} />

      {nfa && (
        <div style={{ marginTop: 20 }}>
          {/* Pattern Display */}
          <div
            className="glass-card"
            style={{
              padding: '16px 24px',
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              gap: 16,
            }}
          >
            <span
              style={{
                fontSize: 12,
                color: 'var(--text-muted)',
                fontWeight: 600,
                textTransform: 'uppercase',
              }}
            >
              Pattern:
            </span>
            <span
              className="mono"
              style={{
                fontSize: 20,
                fontWeight: 600,
                color: 'var(--accent-light)',
              }}
            >
              {pattern}
            </span>
            <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
              {nfa.states.length} states • {nfa.alphabet.length} symbols
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 20,
            }}
          >
            <div>
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: 12,
                }}
              >
                NFA DIAGRAM
              </h3>
              <AutomataVisualizer
                automaton={nfa}
                activeStates={activeStates}
                activeEdge={activeEdge}
                height={400}
              />

              {/* NFA Transition Table */}
              <div
                className="glass-card"
                style={{ padding: 16, marginTop: 12 }}
              >
                <span className="label" style={{ marginBottom: 12 }}>
                  Transition Table (δ)
                </span>
                <div style={{ overflowX: 'auto' }}>
                  <table className="transition-table">
                    <thead>
                      <tr>
                        <th>δ</th>
                        {nfa.alphabet.map((sym) => (
                          <th key={sym}>{sym}</th>
                        ))}
                        <th>{EPSILON}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {nfa.states.map((state) => (
                        <tr key={state}>
                          <td>
                            <span className="mono" style={{ fontWeight: 600 }}>
                              {state === nfa.startState && '→ '}
                              {nfa.acceptStates.includes(state) && '* '}
                              {state}
                            </span>
                          </td>
                          {nfa.alphabet.map((sym) => (
                            <td key={sym} className="mono">
                              {nfa.transitions[state]?.[sym]
                                ? `{${nfa.transitions[state][sym].join(', ')}}`
                                : '∅'}
                            </td>
                          ))}
                          <td className="mono">
                            {nfa.transitions[state]?.[EPSILON]
                              ? `{${nfa.transitions[state][EPSILON].join(', ')}}`
                              : '∅'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <SimulationPanel
              onSimulate={handleSimulate}
              onStepChange={handleStepChange}
              alphabet={nfa.alphabet}
            />
          </div>
        </div>
      )}
    </div>
  );
}
