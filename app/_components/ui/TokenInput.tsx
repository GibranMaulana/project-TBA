'use client';

import { useState, KeyboardEvent, useRef } from 'react';

interface TokenInputProps {
  id: string;
  label: React.ReactNode;
  value: string[];
  onChange: (tokens: string[]) => void;
  placeholder?: string;
  error?: string | boolean;
  required?: boolean;
}

export default function TokenInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  error,
  required,
}: TokenInputProps) {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // If user presses Enter or Comma
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const trimmed = inputValue.trim();
      if (trimmed) {
        // split by comma in case they pasted "a,b"
        const newTokens = trimmed.split(',').map((t) => t.trim()).filter(Boolean);
        const uniqueTokens = newTokens.filter((t) => !value.includes(t));
        if (uniqueTokens.length > 0) {
          onChange([...value, ...uniqueTokens]);
        }
      }
      setInputValue('');
    } else if (e.key === 'Backspace' && inputValue === '') {
      e.preventDefault();
      if (value.length > 0) {
        const newTokens = [...value];
        newTokens.pop();
        onChange(newTokens);
      }
    }
  };

  const removeToken = (tokenToRemove: string) => {
    onChange(value.filter((t) => t !== tokenToRemove));
    inputRef.current?.focus();
  };

  const hasError = !!error;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label htmlFor={id} className="label" style={{ cursor: 'pointer', marginBottom: 0 }}>
        {label} {required && <span style={{ color: 'var(--error)' }}>*</span>}
      </label>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          padding: '8px 12px',
          minHeight: '42px',
          background: 'rgba(255, 255, 255, 0.05)',
          border: `1px solid ${hasError ? 'var(--error)' : 'rgba(255, 255, 255, 0.1)'}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: hasError ? '0 0 0 2px var(--error-glow)' : 'none',
          cursor: 'text',
          alignItems: 'center',
          transition: 'all 0.2s',
        }}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((token) => (
          <span
            key={token}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              background: 'rgba(255,255,255,0.1)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {token}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeToken(token);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '0 2px',
                fontSize: '14px',
                lineHeight: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label={`Remove ${token}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          name={id}
          className="mono"
          style={{
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'inherit',
            flex: 1,
            minWidth: '80px',
            fontSize: '14px',
            padding: 0,
            margin: 0,
          }}
          placeholder={value.length === 0 ? placeholder : ''}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      {typeof error === 'string' && error && (
        <span style={{ fontSize: '12px', color: 'var(--error)' }}>
          {error}
        </span>
      )}
    </div>
  );
}
