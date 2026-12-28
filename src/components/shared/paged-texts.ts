/**
 * The words and the page size of the "Show 50 more" control (`paged.tsx`): first drawn for the import preview (STORY-14.02 AC-5; ux-spec UXA-10), used by the Customers list too (DEF-248; ux-spec 0.94, SCR-12
 * "Paging"). Each list gives the singular and the plural of what it lists.
 */
export const PAGE_SIZE = 50;

export interface PagedNoun {
  readonly one: string;
  readonly many: string;
}

export const nounFor = (count: number, noun: PagedNoun): string => (count === 1 ? noun.one : noun.many);
export const showMoreText = (count: number): string => `Show ${count} more`;
export const moreShownText = (count: number, noun: PagedNoun): string => `${count} more ${nounFor(count, noun)} shown`;
/** The line beside the button; with a noun where the list's words have one (`Showing 50 of 186 customers.`). */
export const showingText = (shown: number, total: number, noun?: PagedNoun): string => `Showing ${shown} of ${total}${noun === undefined ? '' : ` ${nounFor(total, noun)}`}.`;
