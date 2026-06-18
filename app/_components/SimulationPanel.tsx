'use client';

import { useState } from 'react';
import type { SimulationResult, TransitionStep } from '@/lib/automata/types';

interface SimulationPanelProps {
  onSimulate: (input: string) => SimulationResult;
  /** Callback when step changes (for visualizer animation) */
  onStepChange?: (step: number, currentStates: string[], activeEdge?: [string, string]) => void;
  /** Alphabet of the automaton — used for input validation */
  alphabet?: string[];
}

export default function SimulationPanel({
  onSimulate,
  onStepChange,
  alphabet,
}: SimulationPanelProps) {
  const [inputStr, setInputStr] = useState('');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [currentStep, setCurrentStep] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [validationError, setValidationError] = useState('');

  // Validate input against alphabet
  const validateInput = (str: string): string | null => {
    if (!alphabet || alphabet.length === 0 || str.length === 0) return null;
    const invalidChars: string[] = [];
    for (const ch of str) {
      if (!alphabet.includes(ch) && !invalidChars.includes(ch)) {
        invalidChars.push(ch);
      }
    }
    if (invalidChars.length > 0) {
      return `Karakter "${invalidChars.join('", "')}" tidak ada dalam alphabet {${alphabet.join(', ')}}`;
    }
    return null;
  };

  const handleInputChange = (value: string) => {
    setInputStr(value);
    const err = validateInput(value);
    setValidationError(err ?? '');
  };

  const handleTest = () => {
    // Validate before testing
    const err = validateInput(inputStr);
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError('');
    const sim = onSimulate(inputStr);
    setResult(sim);
    setCurrentStep(-1);
    setIsPlaying(false);
    onStepChange?.(-1, [], undefined);
  };

  const goToStep = (step: number) => {
    if (!result) return;
    setCurrentStep(step);

    if (step < 0) {
      onStepChange?.(-1, [], undefined);
      return;
    }

    if (step < result.steps.length) {
      const s = result.steps[step];
      const toState = typeof s.toState === 'string' ? s.toState : s.toState[0];
      onStepChange?.(step, [toState], [s.fromState, s.symbol]);
    }
  };

  const playAll = async () => {
    if (!result || result.steps.length === 0) return;
    setIsPlaying(true);

    for (let i = 0; i < result.steps.length; i++) {
      goToStep(i);
      await new Promise((r) => setTimeout(r, 600));
    }

    setIsPlaying(false);
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
        Test String
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: validationError ? 8 : 16 }}>
        <label htmlFor="test-input" className="label" style={{ cursor: 'pointer', marginBottom: 0 }}>
          String Input
        </label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input
              id="test-input"
              name="test-input"
              autoComplete="off"
              spellCheck={false}
              className="input input-mono"
              placeholder='e.g., abba… (kosongkan untuk ε)'
              value={inputStr}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleTest()}
              style={{
                ...(validationError ? { borderColor: 'var(--error)', boxShadow: '0 0 0 2px var(--error-glow)' } : {}),
              }}
            />
            {validationError && (
              <span style={{ fontSize: '12px', color: 'var(--error)' }} aria-live="polite">
                {validationError}
              </span>
            )}
          </div>
          <button type="button" className="btn btn-primary" onClick={handleTest} disabled={!!validationError}>
            Test String
          </button>
        </div>
      </div>

      {alphabet && alphabet.length > 0 && (
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12, marginTop: -8 }}>
          Alphabet: {`{${alphabet.join(', ')}}`}
        </div>
      )}

      {result && (
        <div className="animate-scale-in">
          {/* Result Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '14px 18px',
              borderRadius: 'var(--radius-md)',
              background: result.accepted
                ? 'var(--success-glow)'
                : 'var(--error-glow)',
              border: `1px solid ${result.accepted ? 'var(--success)' : 'var(--error)'}`,
              marginBottom: 16,
            }}
          >
            <span style={{ fontSize: 24 }}>
              {result.accepted ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 12l3 3 5-5" />
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--error)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M15 9l-6 6" />
                  <path d="M9 9l6 6" />
                </svg>
              )}
            </span>
            <div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 16,
                  color: result.accepted
                    ? 'var(--success)'
                    : 'var(--error)',
                }}
              >
                {result.accepted ? 'ACCEPTED' : 'REJECTED'}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                Input: &quot;{inputStr || 'ε'}&quot; → Final State:{' '}
                {typeof result.finalState === 'string'
                  ? result.finalState
                  : `{${(result.finalState as string[]).join(', ')}}`}
              </div>
            </div>
          </div>

          {/* Step Controls */}
          {result.steps.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  marginBottom: 12,
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => goToStep(-1)}
                  disabled={isPlaying}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    goToStep(Math.max(-1, currentStep - 1))
                  }
                  disabled={currentStep <= -1 || isPlaying}
                >
                  ◀ Prev
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={playAll}
                  disabled={isPlaying}
                >
                  {isPlaying ? 'Playing...' : 'Play All'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    goToStep(
                      Math.min(result.steps.length - 1, currentStep + 1)
                    )
                  }
                  disabled={
                    currentStep >= result.steps.length - 1 || isPlaying
                  }
                >
                  Next ▶
                </button>
                <span
                  style={{
                    marginLeft: 'auto',
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  Step {currentStep + 1} / {result.steps.length}
                </span>
              </div>
            </div>
          )}

          {/* Transition Trace */}
          <div className="step-trace">
            {result.steps.map((step: TransitionStep, idx: number) => (
              <span
                key={idx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  opacity: currentStep === -1 || idx <= currentStep ? 1 : 0.3,
                  transition: 'opacity 0.2s',
                }}
              >
                {idx === 0 && (
                  <span className="step-state">{step.fromState}</span>
                )}
                <span className="step-arrow">→</span>
                <span className="step-symbol">{step.symbol}</span>
                <span className="step-arrow">→</span>
                <span
                  className="step-state"
                  style={
                    idx === result.steps.length - 1
                      ? {
                          borderColor: result.accepted
                            ? 'var(--success)'
                            : 'var(--error)',
                        }
                      : undefined
                  }
                >
                  {typeof step.toState === 'string'
                    ? step.toState
                    : `{${step.toState.join(', ')}}`}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
