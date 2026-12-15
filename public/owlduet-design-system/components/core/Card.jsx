import React from 'react';

export function Card({ icon, title, children, size = 'default', style }) {
  const pad = size === 'large' ? 32 : 28;
  const [hover, setHover] = React.useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: hover ? 'var(--color-surface-raised)' : 'var(--color-surface)',
        padding: pad,
        minHeight: size === 'large' ? 220 : 190,
        display: 'flex',
        flexDirection: 'column',
        transform: hover ? `translateY(${size === 'large' ? 'var(--lift-lg)' : 'var(--lift-md)'})` : 'none',
        transition: 'background var(--duration-slow) var(--ease-out-expo), transform var(--duration-slow) var(--ease-out-expo)',
        ...style
      }}
    >
      {icon ? (
        <img
          src={icon}
          alt=""
          style={{
            width: size === 'large' ? 30 : 28,
            height: size === 'large' ? 30 : 28,
            marginBottom: 18,
            transform: hover ? 'scale(var(--scale-icon-hover))' : 'none',
            transition: 'transform var(--duration-slow) var(--ease-out-expo)'
          }}
        />
      ) : null}
      <h3 style={{
        fontSize: size === 'large' ? 20 : 19,
        fontWeight: 600,
        letterSpacing: 'var(--tracking-tight)',
        margin: '0 0 10px 0',
        color: 'var(--color-text-primary)'
      }}>{title}</h3>
      <p style={{ fontSize: 14, lineHeight: '22px', color: 'var(--color-text-body)', margin: 0 }}>{children}</p>
    </div>
  );
}
