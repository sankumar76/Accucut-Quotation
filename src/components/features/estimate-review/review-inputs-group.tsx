import type { ReactNode } from 'react';

/** STUB for the red-first run (DEF-174 slice 3a): a plain block and used by nothing yet. The real group replaces it in the next commit. */
export function ReviewInputsGroup({ className, children }: { readonly className?: string | undefined; readonly children?: ReactNode }) {
  return <div className={className}>{children}</div>;
}
