import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { AUTOSAVE_FAILED_TITLE } from '@/components/features/estimate-workspace/estimate-texts';
import { autosaveFailedNoticeDue, EstimateWorkspace } from '@/components/features/estimate-workspace/estimate-workspace';
import type { WorkspaceHeaderView } from '@/components/features/estimate-workspace/workspace-header';

/**
 * DEF-179 (AQP-545; DL-555 (B)): when the autosave's script cannot be fetched and the second try has failed too, the page says so in a danger notice, only while the inputs are editable (the Save draft button the
 * sentence names is drawn only then). The words are the ux-expert's, written out here and not imported. The second try and the notice itself in a browser: `tests/e2e/estimate-autosave-retry.spec.ts`; the hook's
 * count: `tests/unit/use-lazy-component-retry.test.ts`. Rendered to markup there is no fetch yet, so the first paint shows no notice. Every name is invented.
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined, push: () => undefined, replace: () => undefined }), usePathname: () => '/estimates/Q-2026-0318' }));

const WORDS = 'Automatic saving is not working on this page. Press Save draft to keep your work, then reload the page to try again.';

const header: WorkspaceHeaderView = {
  code: 'Q-2026-0318',
  status: 'DRAFT',
  deadlineLabel: '12/11/2026, 17:00 IST',
  folderPath: '\invented-server\invented-share\RFQ-0318',
  folderUrl: null,
  title: 'Invented cabinet',
  subject: 'Invented subject',
  customer: { name: 'Invented Customer', shortName: 'INV' },
  notes: null,
  assignedByName: 'Invented Lead',
};

describe('DEF-179 (B): the notice of an autosave that could not be fetched', () => {
  it("has the ux-expert's words", () => {
    expect(AUTOSAVE_FAILED_TITLE).toBe(WORDS);
  });

  it.each([
    { gaveUp: true, editable: true, due: true },
    { gaveUp: true, editable: false, due: false },
    { gaveUp: false, editable: true, due: false },
    { gaveUp: false, editable: false, due: false },
  ])('gaveUp $gaveUp and editable $editable: due $due', ({ gaveUp, editable, due }) => {
    expect(autosaveFailedNoticeDue(gaveUp, editable)).toBe(due);
  });

  it('is not on the first paint, while the script has not been asked for yet', () => {
    const html = renderToStaticMarkup(createElement(EstimateWorkspace, { header, estimateId: '00000000-0000-4000-8000-000000000001', userId: 'invented-user' }));
    expect(html).not.toContain('Automatic saving is not working');
  });
});
