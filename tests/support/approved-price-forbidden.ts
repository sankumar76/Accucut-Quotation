import { variantsOf, type ForbiddenString } from './canary-masters';

/**
 * What an Engineer must never be sent about an approval (NFR-002; DEF-181, AQP-547): the Approved Quote Price a Lead set, in the forms a screen or an answer could print it, the name of that
 * figure as the Lead's screens write it, and the calculated total it was set against. It is the list for `scanResponses` (`tests/support/scanner.ts`), which reads a recorded response's body,
 * the decoded payload inside an HTML page, its headers and its URL.
 *
 * It holds **values and a name, never a rule about digits**: an Engineer's own typed inputs are numbers too and are rightly sent back to them (FR-008), so a pattern such as "no digits" or "no
 * rupee sign" would fail on a good page. Every value here is invented by the test that passes it in.
 */

/** The name the Lead's dialog, tiles and notes give the price (`approve-texts.ts`, `review-texts.ts`). The Engineer's page never names it. */
export const APPROVED_PRICE_LABEL = 'Approved Quote Price';

/** A figure shorter than this (whole digits) is left out: "100.00" is as likely to be a number the Engineer typed as a number the calculation made, and a scan must not fail on a good page. */
const MIN_FIGURE_WHOLE_DIGITS = 4;

const wholeDigitsOf = (decimal: string): number => (decimal.split('.')[0] ?? '').replace('-', '').length;

export interface ApprovedPriceForbidden {
  readonly forbidden: ReadonlyArray<ForbiddenString>;
  /** The figures that were not put on the list because they are too short to tell from a typed value, so the test can say so instead of passing for nothing in silence. */
  readonly skippedFigures: ReadonlyArray<string>;
}

/**
 * The forbidden list for one approval: `price` (the approved price) and `figures` (decimal texts the Lead's screens show, for example the calculated total), each in every form `variantsOf` gives
 * (plain, two decimals, Indian grouping and grouping of three), and the label.
 */
export function approvedPriceForbidden(price: string, figures: ReadonlyArray<string> = []): ApprovedPriceForbidden {
  const long = figures.filter((figure) => wholeDigitsOf(figure) >= MIN_FIGURE_WHOLE_DIGITS);
  const skippedFigures = figures.filter((figure) => !long.includes(figure));
  const forbidden: ForbiddenString[] = [
    ...variantsOf(price).map(({ text, form }) => ({ text, reason: `the Approved Quote Price (${form})` })),
    ...long.flatMap((figure) => variantsOf(figure).map(({ text, form }) => ({ text, reason: `the calculated total (${form})` }))),
    { text: APPROVED_PRICE_LABEL, reason: 'the name of the Approved Quote Price' },
  ];
  return { forbidden: firstOfEachText(forbidden), skippedFigures };
}

/** The first entry of each text, in order: the plain and the two-decimal form of a price can be one text. A named helper so the filter hides no side effect inside a predicate (STD-08 e). */
function firstOfEachText(list: ReadonlyArray<ForbiddenString>): ForbiddenString[] {
  const seen = new Set<string>();
  const kept: ForbiddenString[] = [];
  for (const entry of list) {
    if (seen.has(entry.text)) continue;
    seen.add(entry.text);
    kept.push(entry);
  }
  return kept;
}
