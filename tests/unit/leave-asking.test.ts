import { describe, expect, it } from 'vitest';

import { leaveAsking } from '@/components/features/estimate-workspace/leave-asking';

/** QLT-20: the guard's own state, read by the review's tree column (see `leave-asking.ts`). */
describe('leaveAsking', () => {
  it('says what was set, tells its listeners once per change, and lets one go', () => {
    const seen: boolean[] = [];
    const stop = leaveAsking.subscribe(() => seen.push(leaveAsking.get()));
    leaveAsking.set(true);
    leaveAsking.set(true);
    leaveAsking.set(false);
    stop();
    leaveAsking.set(true);
    expect(seen).toEqual([true, false]);
    expect(leaveAsking.get()).toBe(true);
    leaveAsking.set(false);
  });
});
