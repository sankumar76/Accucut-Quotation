/**
 * Whether the leave guard is asking about a press it has taken (DEF-174 slice 3b, QLT-20). The guard sets it, in `ask`, in the same task as the press it took (before it waits for the saves in flight and before its dialog
 * is drawn, so a dialog that is late still counts), and clears it when the question is answered or was never needed. The review's tree column reads it to decide whether the phone's drawer stays open under the question.
 * Plain data and functions, like `review-save-gate.ts`: nothing here holds a figure.
 */
let asking = false;
const listeners = new Set<() => void>();

export const leaveAsking = {
  get: (): boolean => asking,
  set(next: boolean): void {
    if (next === asking) return;
    asking = next;
    for (const listener of [...listeners]) listener();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
