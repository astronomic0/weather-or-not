import type { ReactNode } from 'react';

export const Control = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <figure>
    {children}
    <figcaption>{caption}</figcaption>
  </figure>
);
