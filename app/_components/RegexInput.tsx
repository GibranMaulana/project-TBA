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
      setError('Pattern tidak boleh kosong');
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
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
        Regular Expression
      </h3>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        {EXAMPLE_REGEXES.map((ex) => (
          <button
            key={ex.value}
            className="btn btn-secondary btn-sm"
            onClick={() => loadExample(ex.value)}
          >
            <span className="mono">{ex.label}</span>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          className="input input-mono"
          placeholder="Masukkan regex, misal: (a|b)*abb"
          value={pattern}
          onChange={(e) => {
            setPattern(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
          style={{
            flex: 1,
            fontSize: 18,
            padding: '12px 16px',
            letterSpacing: '1px',
          }}
        />
        <button
          className="btn btn-primary btn-lg"
          onClick={handleGenerate}
        >
          Generate NFA
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: '10px 14px',
            background: 'var(--error-glow)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--error)',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          fontSize: 12,
          color: 'var(--text-muted)',
          marginTop: 8,
        }}
      >
        Operator: <span className="mono">|</span> (union),{' '}
        <span className="mono">*</span> (Kleene star),{' '}
        <span className="mono">+</span> (one or more),{' '}
        <span className="mono">?</span> (optional),{' '}
        <span className="mono">()</span> (grouping)
      </div>
    </div>
  );
}
