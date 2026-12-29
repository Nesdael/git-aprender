import { Fragment } from 'react';

// Muestra un texto convirtiendo `esto` en código.
export function Texto({ children }: { children: string }) {
  return children.split('`').map((parte, i) =>
    i % 2 ? <code key={i}>{parte}</code> : <Fragment key={i}>{parte}</Fragment>);
}
