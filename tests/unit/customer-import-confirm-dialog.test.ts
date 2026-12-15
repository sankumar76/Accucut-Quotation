import { describe, expect, it, vi } from 'vitest';

import { focusImportButton } from '@/components/features/masters/customer-import-confirm-dialog';
import { IMPORT_BUTTON_ID } from '@/components/features/masters/customer-import-confirm-texts';

/**
 * STORY-14.03 AC-8 (ux-spec 0.45 and the accessibility paragraph of SCR-28): when the password dialog is dismissed, focus returns to Import. The dialog has no trigger element of its own and the action bar is held
 * (every button off) while it is open, so Radix's own return finds a button that was off when the dialog opened and puts focus on the page body (CI run 49489610251: Import "inactive" after Escape, at all three
 * widths). The dialog therefore puts focus on the Import button by its ID, once the bar is drawn again. Run without a browser, as the project has no DOM library.
 */
describe('the focus after the password dialog closes (AC-8)', () => {
  it('stops Radix from returning focus itself and puts focus on the Import button, found by its ID', () => {
    const focus = vi.fn();
    const find = vi.fn((id: string) => (id === IMPORT_BUTTON_ID ? { focus } : null));
    const preventDefault = vi.fn();
    focusImportButton({ preventDefault } as unknown as Event, find);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(find).toHaveBeenCalledWith(IMPORT_BUTTON_ID);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('does nothing more when there is no Import button (an import that finished moved focus to the result)', () => {
    const preventDefault = vi.fn();
    expect(() => focusImportButton({ preventDefault } as unknown as Event, () => null)).not.toThrow();
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });
});
