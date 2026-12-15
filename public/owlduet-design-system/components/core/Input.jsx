import React from 'react';

export function Input({ label, as = 'input', ...rest }) {
  const Tag = as;
  return (
    <div>
      {label ? (
        <label style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          letterSpacing: 'var(--tracking-label-lg)',
          textTransform: 'uppercase',
          fontWeight: 500,
          color: 'var(--color-text-dim)',
          display: 'block',
          marginBottom: 6
        }}>{label}</label>
      ) : null}
      <Tag
        style={{
          width: '100%',
          height: as === 'textarea' ? 120 : 48,
          padding: '12px 14px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--color-border-input)',
          background: 'var(--color-bg)',
          color: 'var(--color-text-primary)',
          fontSize: 14,
          fontFamily: 'var(--font-sans)',
          resize: as === 'textarea' ? 'none' : undefined
        }}
        {...rest}
      />
    </div>
  );
}
