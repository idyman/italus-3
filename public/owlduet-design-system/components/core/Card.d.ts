import React from 'react';

export interface CardProps {
  /** Path to a small line-icon SVG (28-30px), shown above the title. */
  icon?: string;
  title: string;
  children?: React.ReactNode;
  /** 'large' is used in denser 4-up grids (Technology Snapshot), 'default' in 6-up trust/execution grids. @default 'default' */
  size?: 'default' | 'large';
  style?: React.CSSProperties;
}

/**
 * @startingPoint section="Core" subtitle="Feature tile with icon, title, body" viewport="700x220"
 */
export declare function Card(props: CardProps): JSX.Element;
