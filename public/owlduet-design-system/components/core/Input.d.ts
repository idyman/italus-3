import React from 'react';

export interface InputProps {
  label?: string;
  /** Renders an <input> or <textarea>. @default 'input' */
  as?: 'input' | 'textarea';
  placeholder?: string;
  type?: string;
  required?: boolean;
}

/**
 * @startingPoint section="Core" subtitle="Labeled dark-mode text field" viewport="700x100"
 */
export declare function Input(props: InputProps): JSX.Element;
