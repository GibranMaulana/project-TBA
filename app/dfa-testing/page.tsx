'use client';

import { useState, useCallback } from 'react';
import type { DFA } from '@/lib/automata/types';
import { simulateDFA } from '@/lib/automata/dfa';
import DFAInput from '@/app/_components/DFAInput';
import SimulationPanel from '@/app/_components/SimulationPanel';
import AutomataVisualizer from '@/app/_components/AutomataVisualizer';

export default function DFATestingPage() {
  const [dfa, setDFA] = useState<DFA | null>(null);
  const [activeStates, setActiveStates] = useState<string[]>([]);
  const [activeEdge, setActiveEdge] = useState<[string, string] | undefined>();

  const handleSubmit = useCallback((newDFA: DFA) => {
    setDFA(newDFA);
    setActiveStates([]);
    setActiveEdge(undefined);
  }, []);

  const handleSimulate = useCallback(
    (input: string) => {
      if (!dfa) throw new Error('DFA not set');
      return simulateDFA(dfa, input);
    },
    [dfa]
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
      <h1 className="section-title">DFA Testing</h1>
      <p className="section-subtitle">
        Input sebuah DFA, lalu test apakah suatu string diterima atau ditolak.
      </p>

      <DFAInput onSubmit={handleSubmit} label="Definisi DFA" />

      {dfa && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 20,
            marginTop: 20,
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
              STATE DIAGRAM
            </h3>
            <AutomataVisualizer
              automaton={dfa}
              activeStates={activeStates}
              activeEdge={activeEdge}
            />

            {/* DFA Info */}
            <div
              className="glass-card"
              style={{ padding: 16, marginTop: 12 }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 12,
                  fontSize: 13,
                }}
              >
                <div>
                  <span className="label">States (Q)</span>
                  <span className="mono">{`{${dfa.states.join(', ')}}`}</span>
                </div>
                <div>
                  <span className="label">Alphabet (Σ)</span>
                  <span className="mono">{`{${dfa.alphabet.join(', ')}}`}</span>
                </div>
                <div>
                  <span className="label">Start State (q₀)</span>
                  <span className="mono">{dfa.startState}</span>
                </div>
                <div>
                  <span className="label">Accept States (F)</span>
                  <span className="mono">{`{${dfa.acceptStates.join(', ')}}`}</span>
                </div>
              </div>
            </div>
          </div>

          <SimulationPanel
            onSimulate={handleSimulate}
            onStepChange={handleStepChange}
            alphabet={dfa.alphabet}
          />
        </div>
      )}
    </div>
  );
}
