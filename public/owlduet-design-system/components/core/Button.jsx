import React from 'react';

export function Button({ variant = 'primary', size = 'default', children, style, ...rest }) {
  const isPrimary = variant === 'primary';
  const height = size === 'compact' ? 38 : 52;
  const padding = size === 'compact' ? '0 20px' : '0 26px';
  const base = {
    height,
    padding,
    borderRadius: 'var(--radius-sm)',
    fontFamily: 'var(--font-sans)',
    fontSize: size === 'compact' ? 13 : 14,
    fontWeight: 600,
    letterSpacing: 'var(--tracking-label)',
    textTransform: 'uppercase',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    border: isPrimary ? 'none' : '1px solid var(--color-border-ghost-btn)',
    background: isPrimary ? 'var(--color-text-primary)' : 'transparent',
    color: isPrimary ? 'var(--color-text-on-accent)' : 'var(--color-text-primary)',
    transition: 'background var(--duration-base) var(--ease-out-expo), transform var(--duration-base) var(--ease-out-expo), box-shadow var(--duration-base) var(--ease-out-expo), border-color var(--duration-base) var(--ease-out-expo)',
    ...style
  };
  const [hover, setHover] = React.useState(false);
  const hoverStyle = hover
    ? (isPrimary
        ? { background: 'var(--color-accent)', transform: `translateY(${size === 'compact' ? 'var(--lift-btn-sm)' : 'var(--lift-btn)'})`, boxShadow: 'var(--shadow-btn-hover)' }
        : { borderColor: 'var(--color-accent)', transform: `translateY(${size === 'compact' ? 'var(--lift-btn-sm)' : 'var(--lift-btn)'})`, background: 'rgba(255,255,255,0.04)' })
    : {};
  return (
    <button
      style={{ ...base, ...hoverStyle }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      {...rest}
    >
      {children}
    </button>
  );
}
