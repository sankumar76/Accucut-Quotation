import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CostDetails } from '@/components/features/cost-details/cost-details';
import { boxFigureNote, valueText, workingLine } from '@/components/features/cost-details/cost-details-texts';
import type { NodeCostsLine, NodeCostsView } from '@/server/views/schemas/node-costs';

import { COST_ESTIMATE_ID, COST_FIRST_NODE_ID, COST_CALCULATION_REVISION, createCostWorld, type CostWorldOptions } from '../support/cost-details-world';
import { defined } from '../support/defined';

/**
 * STORY-06.03 AC-1 to AC-7 and AC-9 without a browser: what SCR-07 draws from the strict answer of `GET /nodes/{nodeId}/costs`, for the invented row of the hand-worked oracle, a row with the "Not applicable"
 * material, a row with its treatment lines hidden, and the two states without a stage. The words are written out here from the UX spec and the story, not imported from the product, so a changed sentence
 * fails a test. Layouts at 360, 768 and 1366 px, axe and the keyboard are `tests/e2e/cost-details.spec.ts`. Every name and number is invented.
 */

const LEAD = { id: '00000000-0000-4000-8000-0000000001ed', role: 'LEAD' } as const;
const CODE = 'Q-2026-0320';

async function viewOf(options: CostWorldOptions = {}): Promise<NodeCostsView> {
  return createCostWorld(options).service.getNodeCosts(LEAD, COST_ESTIMATE_ID, COST_FIRST_NODE_ID);
}

const render = (view: NodeCostsView): string =>
  renderToStaticMarkup(createElement(CostDetails, { view, code: CODE, calculatedAt: view.details === null ? null : '05/11/2026, 10:42 IST' }));

/** The page without the paths of its icons, whose numbers (`d="M12 1.5 ..."`) are not figures. */
const withoutIcons = (html: string): string => html.replace(/<svg[\s\S]*?<\/svg>/g, '');
const textOf = (html: string): string =>
  withoutIcons(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .replaceAll('&quot;', '"')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&amp;', '&');
const countOf = (html: string, text: string): number => html.split(text).length - 1;

describe('AC-1: six panels, and in each line the tag, the name, the formula, the working and the value', () => {
  it('draws the six `details` panels with the numbers and names of the stages, each open, and the total of a stage in its summary', async () => {
    const html = render(await viewOf());
    expect(countOf(html, '<details')).toBe(6);
    expect([...html.matchAll(/<details open="" data-stage="(\d)"/g)].map((match) => match[1])).toEqual(['1', '2', '3', '4', '5', '6']);
    // AQP-475 (ux-expert ruling, option A): the head reads "N · Name" with the stored name, and the total is at the right with its words kept for a screen reader.
    for (const title of ['1 · Weights &amp; Areas', '2 · Material Cost', '3 · Process Costs', '4 · Sub Total', '5 · Rejection, Overheads &amp; Logistics', '6 · Pricing']) expect(html).toContain(title);
    expect(html).toContain('Stage total: </span>15.99');
  });

  it('prints a line as its tag, its name, its formula in letters, its working with values and its value', async () => {
    const html = render(await viewOf());
    const text = textOf(html);
    expect(text).toContain('Excel column AK Material Cost 15.99');
    expect(html).toContain('AK = (M * I) - (O * Material-Scrap-Rate)');
    expect(html).toContain('AK = (0.3140 × 60) - (0.1140 × 25) = 15.99');
    expect(html).toContain('AL = P * Cutting-Rate-per-Sec');
    expect(html).toContain('AL = 10 × 0.5 = 5.00');
  });

  it('shows the material rate as a reference in stage 2, and a typed entry with its value and no formula', async () => {
    const html = render(await viewOf());
    expect(textOf(html)).toContain('Excel column I Material Rate / Kg 60.00');
    expect(html).not.toMatch(/>I = /);
    expect(textOf(html)).toContain('Machining Cost 15.00');
  });

  it('draws the row\'s box with its own price (BG) and its count, and highlights the BG line', async () => {
    const html = render(await viewOf());
    expect(html).toContain('Unit Production Price');
    expect(html).toContain('₹ 451.40');
    // AQP-452 (DEF-113): the box says what the count is in the words of the mock-up.
    expect(textOf(html)).toContain('Its count for the whole order, QTY per Assy 3, is already included.');
    expect(html).toContain('border-nav bg-nav text-on-fill');
    expect(countOf(html, 'bg-nav text-on-fill')).toBeGreaterThanOrEqual(1);
  });

  it('puts the sub-headings of stage 3 in order, and a heading only where a line is shown', async () => {
    const html = render(await viewOf());
    const headings = [...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((match) => match[1]);
    expect(headings).toEqual(['Cutting', 'Bending', 'Welding', 'Surface Treatment', 'Entered directly', 'Process Total']);
  });
});

describe('AC-2: the working and the sentence about rounding', () => {
  it('says what the working prints, and states the rounding rule, once each', async () => {
    const text = textOf(render(await viewOf()));
    expect(text).toContain('Inputs and rates are shown as typed, a percent rate as a percentage, and calculated values to 4 decimals. The portal works with every digit, not only the 4 shown, so repeating the arithmetic by hand gives the figure printed or, now and then, a figure a hundredth or two away from it.');
    expect(text).toContain('The portal keeps every digit, adds the unrounded values and rounds once, so adding the shown figures by hand can differ by a few hundredths.');
    expect(countOf(text, 'adds the unrounded values and rounds once')).toBe(1);
  });

  it('a percent rate is as typed (12%), and the calculation and its configuration version are named', async () => {
    const html = render(await viewOf());
    expect(html).toContain('BD = 377.7390 × 12% = 45.33');
    expect(textOf(html)).toContain('Calculated 05/11/2026, 10:42 IST · configuration version 9');
  });

  it('a stage whose lines as shown do not add to its total says so with the numbers', async () => {
    const html = render(await viewOf({ first: { row: { H: '1', AP: '1.05' }, material: 'not-applicable' } }));
    expect(textOf(html)).toContain('The 4 lines above add to 0.21 as shown, and the stage total is 0.20. The portal adds the unrounded values, then rounds once.');
  });

  it('says nothing about it where the lines add to the total', async () => {
    expect(textOf(render(await viewOf()))).not.toContain('lines above add to');
  });
});

describe('AC-3: treatment lines that are not selected are not drawn, and one sentence says how many', () => {
  it('hides the two lines of the oracle row (Primer, Foam) with the sentence in the plural, and draws the five that are selected', async () => {
    const html = render(await viewOf());
    expect(textOf(html)).toContain('2 treatment lines are hidden because they are not selected for this part. They are still calculated and exported as 0.');
    expect(html).not.toContain('Primer Cost');
    expect(html).not.toContain('Foam Cost');
    for (const name of ['Hot Dip Galvanizing Cost', 'Shot Blasting Cost', 'Polishing Cost', 'Powder Coating Cost', 'Soft Anodize Cost']) expect(html).toContain(name);
  });

  it('with no flag chosen all seven are hidden and the sentence says 7', async () => {
    const html = render(await viewOf({ first: { row: { H: '1', AP: '10' } } }));
    expect(textOf(html)).toContain('7 treatment lines are hidden because they are not selected for this part.');
    expect(html).not.toContain('Polishing Cost');
    expect(html).toContain('Machining Cost');
  });

  it('with every flag chosen no sentence is drawn', async () => {
    const all = { H: '1', AP: '1', Z: '1', AA: '1', AB: '1', AC: '1', AE: '1', AF: '1', AG: '1' };
    expect(textOf(render(await viewOf({ first: { row: all } })))).not.toContain('treatment line');
  });
});

describe('AC-4: no figure reads Not available', () => {
  it('a division by zero shows Not available as the value and as the result of the working, and the other lines keep theirs', async () => {
    const html = render(await viewOf({ first: { exchange: { usd: '0', eur: '90' } } }));
    expect(html).toContain('BJ = 451.3981 / 0.0000 = Not available');
    expect(textOf(html)).toContain('Unit Production Price (USD) Not available');
    expect(html).toContain('BK = 451.3981 / 90.0000 = 5.02');
  });
});

// UX ruling of 20 Dec 2026, section 12.2 items 2, 3 and 6 (DL-915, DL-916): where a figure of the box or of a stage's heading is `null` the word "Not available" stands, in italic, and not a bare dash; a number that is there is drawn as before. The real
// screen is rendered, with the one value set to `null` in the answer the page reads.
describe('12.2 items 2, 3 and 6: the word "Not available" where a figure cannot be worked out', () => {
  const ITALIC = '<span class="italic">Not available</span>';
  const mapLines = (view: NodeCostsView, change: (line: NonNullable<NodeCostsView['details']>['stages'][number]['lines'][number], letters: NonNullable<NodeCostsView['details']>['letters']) => typeof line): NodeCostsView => {
    const details = view.details;
    if (details === null) throw new Error('no details');
    return { ...view, details: { ...details, stages: details.stages.map((stage) => ({ ...stage, lines: stage.lines.map((line) => change(line, details.letters)) })) } };
  };
  const boxHeading = (html: string): string => /<p class="text-heading[^"]*">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '';
  const boxNote = (html: string): string => /<p class="text-label text-ink-2 tabular-nums">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '';

  it('item 2: a row with no BG value has the word as the box figure, in italic, and no bare dash as the heading; a row with one keeps its rupees', async () => {
    const view = await viewOf();
    expect(boxHeading(render(view))).toBe('₹ 451.40');
    const without = mapLines(view, (line, letters) => (line.letter === letters.unitPrice ? { ...line, value: null } : line));
    expect(boxHeading(render(without))).toBe(ITALIC);
    // A BG line that is not in the details at all is the same case.
    const absent = defined(without.details);
    const missing = { ...without, details: { ...absent, stages: absent.stages.map((stage) => ({ ...stage, lines: stage.lines.filter((line) => line.letter !== absent.letters.unitPrice) })) } };
    expect(boxHeading(render(missing))).toBe(ITALIC);
  });

  it('item 3: a stage whose total has no value has the word after the unchanged "Stage total: " words, in italic, and no rounding note; a stage with one keeps its figure', async () => {
    const view = await viewOf();
    const details = defined(view.details);
    expect(render(view)).toContain('Stage total: </span>15.99');
    const stage = defined(details.stages.find((entry) => entry.total?.value === '15.99'));
    const total = defined(stage.total);
    const nulled: NodeCostsView = { ...view, details: { ...details, stages: details.stages.map((entry) => (entry === stage ? { ...entry, total: { ...total, value: null, shownLinesSum: null } } : entry)) } };
    const html = render(nulled);
    expect(html).toContain(`Stage total: </span>${ITALIC}`);
    expect(html).not.toContain('Stage total: </span>—');
    expect(html).not.toContain('Stage total: </span>15.99');
    expect(textOf(html)).not.toContain('The portal adds the unrounded values, then rounds once.');
  });

  it('item 6: the box note says "Not available" for a dollar or euro figure that cannot be worked out, and the figures that are there as before', async () => {
    const html = render(await viewOf({ first: { exchange: { usd: '0', eur: '90' } } }));
    expect(boxNote(html)).toContain('In US dollars $ Not available, in euros € 5.02 (BJ and BK of this row).');
    expect(boxNote(html)).not.toContain('—');
    expect(boxNote(render(await viewOf()))).toMatch(/^In US dollars \$ [\d,]+\.\d{2}, in euros € [\d,]+\.\d{2} \(BJ and BK of this row\)\.$/);
  });
});

// UX ruling of 20 Dec 2026, section 13 (DL-917): with no count typed the box note drops the count clause and puts nothing in its place (no dash, no words, no hidden text); with a count typed it is byte for byte as before.
describe('13: the box note of a row with no count typed', () => {
  const WITH_COUNT = "Unit Production Price (BG) for this row. Its count for the whole order, QTY per Assy 3, is already included. The estimate total adds every row's BG; nothing is multiplied by the rows above.";
  const WITHOUT_COUNT = "Unit Production Price (BG) for this row. The estimate total adds every row's BG; nothing is multiplied by the rows above.";
  /** The paragraph of the box's note: the one that starts with the price's own sentence, read from the markup with its apostrophes as text. */
  const noteOf = (html: string): string => (/<p class="text-label text-ink-2">(Unit Production Price \(BG\) for this row\.[\s\S]*?)<\/p>/.exec(html)?.[1] ?? '').replaceAll('&#x27;', "'");

  it('boxFigureNote: a typed count gives the whole sentence, none gives the sentence without the count clause, byte for byte', () => {
    expect(boxFigureNote('BG', '3')).toBe(WITH_COUNT);
    expect(boxFigureNote('BG', null)).toBe(WITHOUT_COUNT);
  });

  it('draws the sentence without the count clause in the note\'s own paragraph, with no dash and none of the count\'s words', async () => {
    const view = await viewOf();
    expect(noteOf(render(view))).toBe(WITH_COUNT);
    const details = defined(view.details);
    const note = noteOf(render({ ...view, details: { ...details, count: null } }));
    expect(note).toBe(WITHOUT_COUNT);
    for (const words of ['—', 'Its count', 'QTY per Assy', 'already included']) expect(note, words).not.toContain(words);
    expect(render({ ...view, details: { ...details, count: null } })).not.toContain('sr-only">No count');
  });
});

describe('AC-5: a row with the "Not applicable" material', () => {
  it('says so once, shows the material rate blank and 0.00 for M, O and AK with no worked line, and prints no Material- operand', async () => {
    const html = render(await viewOf({ first: { material: 'not-applicable' } }));
    expect(textOf(html)).toContain('The material of this part is "Not applicable", so its material rate is blank and the lines that read the material show 0.00 with no worked line.');
    expect(countOf(html, 'is &quot;Not applicable&quot;')).toBe(1);
    expect(html).toContain('M = (L * K * J * Material-Specific-Gravity) / 1000000');
    expect(html).not.toContain('M = (2 ');
    expect(html).not.toContain('AK = (0');
    expect(textOf(html)).toContain('Excel column AK Material Cost 0.00');
    expect(textOf(html)).toContain('Excel column M Blank Weight 0.00 kg');
    expect(html).not.toContain('Material Rate / Kg 60');
    expect(html).toContain('Blank: this part has no material rate');
  });
});

describe('AC-6: read-only', () => {
  it('has no field, no editable element and no button, and prints the Scrap Weight formula as seeded', async () => {
    const html = render(await viewOf());
    expect(html).not.toMatch(/<(input|textarea|select|form|button)\b/);
    expect(html).not.toMatch(/contenteditable/i);
    expect(html).toContain('O = IF(Material-Specific-Gravity &gt; 0, M - N, 0)');
    expect(textOf(html)).toContain('This page only shows the formulas. They cannot be changed here.');
  });
});

describe('AC-7: the states with nothing current show the row header and no stage', () => {
  it('OUT OF DATE (STORY-06.04 AC-10, ux-spec v0.29 "SCR-07 final words"): "Cleared. Press Recalculate", the sentence naming the button, and the link "Go to the estimate to Recalculate"; no stage, no formula, no figure', async () => {
    const html = render(await viewOf({ inputsRevision: COST_CALCULATION_REVISION + 1 }));
    const text = textOf(html);
    expect(text).toContain('Cleared. Press Recalculate An input changed');
    expect(text).toContain('An input changed, so every calculated figure is cleared, on every row. Press Recalculate on the estimate to see the stages again.');
    expect(text).toContain('Go to the estimate to Recalculate');
    expect(text).not.toContain('once the estimate is calculated again');
    expect(html).toContain(`href="/estimates/${CODE}"`);
    expect(text).toContain('Cost details for one row 1 · Invented Bracket');
    expect(html).toContain('role="status"');
    expect(html).not.toContain('<details');
    for (const absent of ['451.40', '15.99', 'Material-Scrap-Rate', 'Cutting-Rate-per-Sec', 'Stage total', 'Excel column']) expect(html, absent).not.toContain(absent);
  });

  it('NONE: says the estimate has not been calculated, with a link to it; no stage', async () => {
    const html = render(await viewOf({ calculated: false }));
    expect(textOf(html)).toContain('Not calculated The Engineer has not calculated this estimate yet, so there are no stages to show for this part.');
    // AC-10: the link names the button the estimate's screen now has (ux-spec v0.29: "Go to the estimate to Calculate", as SCR-10 does).
    expect(textOf(html)).toContain('Go to the estimate to Calculate');
    expect(html).toContain(`href="/estimates/${CODE}"`);
    expect(html).not.toContain('<details');
    expect(html).not.toContain('Stage total');
  });

  it('both states keep the page title, the way back and the row header', async () => {
    for (const options of [{ calculated: false }, { inputsRevision: COST_CALCULATION_REVISION + 1 }]) {
      const html = render(await viewOf(options));
      expect(html).toContain('>Cost details</h1>');
      expect(textOf(html)).toContain('Back to the estimate');
      expect(textOf(html)).toContain('Cost details for one row 1 · Invented Bracket');
    }
  });
});

describe('AC-9 (without a browser): formulas are text, `details` and `summary` are the controls, and the layout classes are in place', () => {
  it('every formula is text and no image is drawn for one', async () => {
    const html = withoutIcons(render(await viewOf()));
    expect(html).not.toMatch(/<(img|canvas)\b/);
    expect(html).toContain('<summary');
  });

  it('the box and the stages are one column at every width, the box above the stages (AQP-491, DEF-136 part 2a; ruling scr07-layout, L7-3: the stages are not beside the box), and the lines wrap at any width', async () => {
    const html = render(await viewOf());
    expect(html).not.toContain('xl:grid-cols-');
    expect(html.indexOf('This row, on screen and in the Excel row')).toBeLessThan(html.indexOf('data-stage="1"'));
    expect(html).toContain('[overflow-wrap:anywhere]');
  });

  it('has one h1, and the stages are named by one (visually hidden) h2 so the headings never skip a level', async () => {
    const html = render(await viewOf());
    expect(countOf(html, '<h1')).toBe(1);
    // The row's own heading (AQP-452) and the stages' hidden one: two h2 under the h1, none skipped.
    expect(countOf(html, '<h2')).toBe(2);
    expect(html).toContain('The six stages');
  });
});

// UX ruling of 20 Dec 2026, section 15.3 (Amendment 5, AQP-643): where a value has no figure (a `null`, never a real 0) a stage line's value and the end of its worked line say "Not available", plain, with no unit after it. A value that is there is
// byte for byte as before.
describe('15.3: a line with no figure says "Not available" in its value and in the end of its working', () => {
  const line = (over: Partial<NodeCostsLine>): NodeCostsLine => ({ letter: 'BJ', name: 'Unit Production Price (USD)', kind: 'calculated', group: null, unit: null, formula: null, working: null, value: '5.02', blank: false, hidden: false, ...over });

  it('valueText: a null value is the word with no unit; a value that is there keeps its unit; a real 0 is a figure; a blank line is empty', () => {
    expect(valueText(line({ value: null, unit: '$' }))).toBe('Not available');
    expect(valueText(line({ value: null, unit: null }))).toBe('Not available');
    expect(valueText(line({ value: '5.02', unit: '€' }))).toBe('5.02 €');
    expect(valueText(line({ value: '12.5', unit: null }))).toBe('12.50');
    expect(valueText(line({ value: '0', unit: 'kg' }))).toBe('0.00 kg');
    expect(valueText(line({ blank: true, value: null, unit: 'kg' }))).toBe('');
  });

  it('workingLine: a null value ends in the word, a value that is there is byte for byte as before, a real 0 is a figure, no working is no line', () => {
    expect(workingLine(line({ working: '451.3981 / 0.0000', value: null }))).toBe('BJ = 451.3981 / 0.0000 = Not available');
    expect(workingLine(line({ working: '451.3981 / 90.0000', value: '5.02' }))).toBe('BJ = 451.3981 / 90.0000 = 5.02');
    expect(workingLine(line({ working: '451.3981 / 90.0000', value: '0' }))).toBe('BJ = 451.3981 / 90.0000 = 0.00');
    expect(workingLine(line({ working: null, value: null }))).toBeNull();
  });

  it('the real screen: the line with no BJ value has the word as its whole value (plain, no unit), the word at the end of its working, and no dash in the line; a line with a figure keeps its unit', async () => {
    const html = render(await viewOf({ first: { exchange: { usd: '0', eur: '90' } } }));
    const lineOf = (working: string): string => `<li${html.split('<li').find((part) => part.includes(working)) ?? ''}`;
    const without = lineOf('BJ = 451.3981 / 0.0000');
    expect(without).toContain('BJ = 451.3981 / 0.0000 = Not available');
    expect(/whitespace-nowrap tabular-nums">([\s\S]*?)<\/span>/.exec(without)?.[1]).toBe('Not available');
    expect(without).not.toContain('—');
    expect(lineOf('BK = 451.3981 / 90.0000')).toContain('BK = 451.3981 / 90.0000 = 5.02');
    expect(/whitespace-nowrap tabular-nums">([\s\S]*?)<\/span>/.exec(lineOf('BK = 451.3981 / 90.0000'))?.[1]).toBe('5.02 €');
  });
});

// UX ruling of 20 Dec 2026, 15.9 (DL-921 E4 to E6): an exchange rate never saved leaves an operand with no value, and the worked line prints the words and not a dash; the rules sentence says what the words mean.
describe('15.9: an operand with no value in a worked line, and the sentence about it', () => {
  const lineOf = (html: string, working: string): string => `<li${html.split('<li').find((part) => part.includes(working)) ?? ''}`;

  it('a dollar rate that was never saved: BH and BJ read the words, in the working and the value, with no dash in any line; the euro lines are as before', async () => {
    const html = render(await viewOf({ first: { exchange: { usd: null, eur: '90' } } }));
    const text = textOf(html);
    expect(text).toContain('BJ = 451.3981 / Not available = Not available');
    expect(text).toContain('BH = Not available = Not available');
    expect(/whitespace-nowrap tabular-nums">([\s\S]*?)<\/span>/.exec(lineOf(html, 'BJ = 451.3981 / Not available'))?.[1]).toBe('Not available');
    expect(html).toContain('BK = 451.3981 / 90.0000 = 5.02');
    for (const part of html.split('<li').slice(1)) expect(part.split('</li>')[0]).not.toContain('—');
  });

  it('the rules sentence says what the words mean, and the dash sentences are gone', async () => {
    const text = textOf(render(await viewOf()));
    expect(text).toContain('Not available means there is no figure, for example after a division by zero or when an exchange rate has not been saved.');
    expect(text).toContain('The portal keeps every digit, adds the unrounded values and rounds once, so adding the shown figures by hand can differ by a few hundredths.');
    expect(text).not.toContain('A dash means there is no figure');
    expect(text).not.toContain('a dash stands for');
  });
});
