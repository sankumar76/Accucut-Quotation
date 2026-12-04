import type { Completeness } from '@/lib/estimates/tree-client';

export interface CompletenessMarkProps {
  readonly completeness: Completeness | undefined;
  readonly missing?: boolean;
}

/** STUB for the red-first run (DEF-174 slice 1): draws nothing and is used by nothing yet. The real component replaces it in the next commit. */
export function CompletenessMark(props: CompletenessMarkProps) {
  void props;
  return null;
}
