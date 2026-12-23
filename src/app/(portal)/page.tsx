import { redirect } from 'next/navigation';

import { HOME_PATH } from '@/lib/auth/return-path';
import { PRODUCT_NAME_IN_A_SENTENCE } from '@/lib/product-name';
import { pageMetadata } from '@/lib/page-metadata';
import { authorizePage } from '@/server/http/page-access';

// Never shown: this page answers with a redirect. It keeps its own metadata because every page of the app must have it (tests/unit/metadata-coverage.test.ts).
export const metadata = pageMetadata('Home', `Accucut Lasers ${PRODUCT_NAME_IN_A_SENTENCE}: assign, prepare, review and approve estimates.`);

// The bare address "/" is not a page of its own (AQP-530): a signed-in person is sent to their landing page, `/queue` for every role ("My tasks"
// for an Engineer, "Task queue" for a Lead or an Admin; the titles come from `queueTitleFor`). The check of the person comes first, so a signed-out
// visitor still goes to sign-in with this address kept, and a person who must set a new password goes to the account page (STD-09).
export default async function HomePage(): Promise<never> {
  await authorizePage('/');
  redirect(HOME_PATH);
}
