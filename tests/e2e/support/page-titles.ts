import { renderedTitle } from '../../../src/lib/page-metadata';

/**
 * The titles of the two pages whose cases wait for the title before an axe scan (DEF-161 finding 2, AQP-525, DL-877). The literals are the ones the pages pass to `pageMetadata(...)` (they are inline in the page files and are not
 * exported from them); `tests/unit/page-title-literals.test.ts` reads each page file and fails if its call carries a different one. The rendered form is the root layout's template applied to the literal.
 */
export const QUEUE_TITLE = 'Task queue';
export const ACCOUNT_TITLE = 'Your account';

export const QUEUE_PAGE_TITLE = renderedTitle(QUEUE_TITLE);
export const ACCOUNT_PAGE_TITLE = renderedTitle(ACCOUNT_TITLE);
