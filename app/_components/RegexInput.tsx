'use client';

import { useState } from 'react';
import { validateRegex } from '@/lib/automata/regex-to-nfa';

interface RegexInputProps {
  onGenerate: (pattern: string) => void;
}

const EXAMPLE_REGEXES = [
  { label: '(a|b)*abb', value: '(a|b)*abb' },
  { label: 'a*b*', value: 'a*b*' },
  { label: '(0|1)*01', value: '(0|1)*01' },
  { label: 'ab(c|d)*', value: 'ab(c|d)*' },
];

export default function RegexInput({ onGenerate }: RegexInputProps) {
  const [pattern, setPattern] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = () => {
    if (!pattern.trim()) {
      setError('Pola regex tidak boleh kosong.');
      return;
    }

    const validationError = validateRegex(pattern);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    onGenerate(pattern);
  };

  const loadExample = (value: string) => {
    setPattern(value);
    setError(null);
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
          Regular Expression
        </h3>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {EXAMPLE_REGEXES.map((ex) => (
            <button
              key={ex.value}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadExample(ex.value)}
            >
              <span className="mono">{ex.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
        <label htmlFor="regex-pattern" className="label" style={{ cursor: 'pointer', marginBottom: 0 }}>
          Pola Regex <span style={{ color: 'var(--error)' }}>*</span>
        </label>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input
              id="regex-pattern"
              name="regex-pattern"
              autoComplete="off"
              spellCheck={false}
              className="input input-mono"
              placeholder="e.g., (a|b)*abb…"
              value={pattern}
              onChange={(e) => {
                setPattern(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              style={{
                fontSize: 18,
                padding: '12px 16px',
                letterSpacing: '1px',
                borderColor: error ? 'var(--error)' : undefined,
                boxShadow: error ? '0 0 0 2px var(--error-glow)' : undefined,
              }}
            />
            {error && (
              <span style={{ fontSize: '12px', color: 'var(--error)' }} aria-live="polite">
                {error}
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleGenerate}
            style={{ height: '50px' }}
          >
            Generate NFA
          </button>
        </div>
      </div>

      <div
        style={{
          fontSize: 12,
          color: 'var(--text-muted)',
          marginTop: 8,
        }}
      >
        Operator yang didukung: <span className="mono">|</span> (union),{' '}
        <span className="mono">*</span> (Kleene star),{' '}
        <span className="mono">+</span> (satu atau lebih),{' '}
        <span className="mono">?</span> (opsional),{' '}
        <span className="mono">()</span> (pengelompokan)
      </div>
    </div>
  );
}
