import React from 'react';

export interface ButtonProps {
  /** Filled gold-on-hover button or outline ghost button. @default 'primary' */
  variant?: 'primary' | 'secondary';
  /** 52px default height, or 38px compact (used in the sticky header). @default 'default' */
  size?: 'default' | 'compact';
  children?: React.ReactNode;
  style?: React.CSSProperties;
  onClick?: () => void;
}

/**
 * @startingPoint section="Core" subtitle="Primary and outline CTA buttons" viewport="700x120"
 */
export declare function Button(props: ButtonProps): JSX.Element;
