import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CustomerImportDownloadCard } from '@/components/features/masters/customer-import-download-card';
import { AGAIN_LABELS, CustomerImportDownloadNotice, CustomerListHelpDownload } from '@/components/features/masters/customer-import-download-view';
import { cardIntro } from '@/components/features/masters/customer-import-download-texts';
import { CustomerListDownloadButton, CustomerListDownloadNotice, LIST_WORDS } from '@/components/features/masters/customer-list-download-view';
import { heldText } from '@/components/features/masters/customer-list-download-texts';
import type { CustomerListDownload } from '@/components/features/masters/use-customer-list-download';

/**
 * The customer list's download control and its notices (STORY-14.04, AQP-585 AC-8, AC-9; ux-spec 0.11.6 and 0.11.8; mock-ups SCR-12.html and SCR-28.html), rendered to markup: the button's four labels (Download the current
 * list, Preparing the list, and on the preview's card Download again and Try again), its busy state, the three notices in the roles the spec gives them, and the one line the refusal page and the file help
 * say after a download (the delivery lead's answer to ux-spec 0.11.14 part 8). Every name is invented.
 */

const NAME = 'Customer-Master-2026-12-12-1430.xlsx';
const DOWNLOADED: CustomerListDownload = { step: 'downloaded', fileName: NAME, count: 7 };
const press = () => undefined;

/** The four places a download is drawn: the list's header (SCR-12) and, on SCR-28, the card of a preview, the file help and the refusal page. Only the card changes the button's words (`AGAIN_LABELS`). */
type DownloadPlace = 'list' | 'card' | 'help' | 'refusal';
const button = (state: CustomerListDownload, place: DownloadPlace, describedBy?: string): string =>
  renderToStaticMarkup(
    createElement(CustomerListDownloadButton, { download: { state, press, reset: () => undefined }, ...(place === 'card' ? { labels: AGAIN_LABELS } : {}), ...(describedBy === undefined ? {} : { describedBy }) }),
  );
const notice = (state: CustomerListDownload, place: DownloadPlace): string =>
  renderToStaticMarkup(place === 'list' ? createElement(CustomerListDownloadNotice, { state, words: LIST_WORDS }) : createElement(CustomerImportDownloadNotice, { state, place }));
const text = (markup: string): string => markup.replace(/<[^>]*>/gu, ' ').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replace(/\s+/gu, ' ').trim();

describe('the button', () => {
  it('says "Download the current list" in every place and state but the busy one, and is a secondary button of the page', () => {
    for (const place of ['list', 'help', 'refusal'] as const) {
      for (const state of [{ step: 'idle' }, DOWNLOADED, { step: 'failed' }, { step: 'busy' }] as const) expect(text(button(state, place)), `${place} ${state.step}`).toBe('Download the current list');
    }
    expect(text(button({ step: 'idle' }, 'card'))).toBe('Download the current list');
    expect(button({ step: 'idle' }, 'list')).toContain('type="button"');
  });

  it('on the preview\'s card says "Download again" after a download and "Try again" after a failure', () => {
    expect(text(button(DOWNLOADED, 'card'))).toBe('Download again');
    expect(text(button({ step: 'failed' }, 'card'))).toBe('Try again');
    expect(text(button({ step: 'busy' }, 'card'))).toBe('Download the current list');
  });

  it('while the list is prepared says "Preparing the list", is disabled and busy, and shows a spinner', () => {
    for (const place of ['list', 'card', 'help', 'refusal'] as const) {
      const markup = button({ step: 'preparing' }, place);
      expect(text(markup), place).toBe('Preparing the list');
      expect(markup).toContain('disabled=""');
      expect(markup).toContain('aria-busy="true"');
      expect(markup).toContain('animate-spin');
    }
  });

  it('is not busy or disabled otherwise, and keeps its description when it is given one', () => {
    const markup = button({ step: 'idle' }, 'list', 'dl-note');
    expect(markup).not.toContain('disabled=""');
    expect(markup).not.toContain('aria-busy=');
    expect(markup).toContain('aria-describedby="dl-note"');
  });
});

/** The wrapper of ux-spec 0.11.18 part 1: one polite status that is in the page before the press and is empty until a line arrives. */
const EMPTY_STATUS = /^<div role="status"[^>]*><\/div>$/u;
const statusElements = (markup: string): number => markup.split('role="status"').length - 1;

describe('the notices', () => {
  it('on SCR-12 a download says the file\'s name, what it holds and that the download is in the audit log, as a polite status', () => {
    const markup = notice(DOWNLOADED, 'list');
    expect(text(markup)).toBe(`${NAME} was downloaded. It holds your 7 active customers, in the same columns as the import file. Deleted customers are not in it. The download is in the audit log.`);
    expect(markup).toContain('role="status"');
  });

  it('keeps the success notice inside the one polite status that was in the page before the press, with no status of its own inside it (ux-spec 0.11.18 part 1 (a), (c))', () => {
    for (const place of ['list', 'card', 'help', 'refusal'] as const) {
      expect(statusElements(notice(DOWNLOADED, place)), place).toBe(1);
      expect(notice(DOWNLOADED, place), place).toMatch(/^<div role="status"[^>]*><div[^>]*>[^]*<\/div><\/div>$/u);
      expect(notice({ step: 'idle' }, place), place).toMatch(EMPTY_STATUS);
    }
  });

  it('on the preview\'s card a download says to keep the copy until the import is checked', () => {
    expect(text(notice(DOWNLOADED, 'card'))).toBe(`${NAME} was downloaded. It holds your 7 active customers. Keep it until you have checked the import.`);
    expect(notice(DOWNLOADED, 'card')).toContain('role="status"');
  });

  it('a failure is an alert: on SCR-12 "Nothing was changed.", on the card with the way on without the copy', () => {
    const list = notice({ step: 'failed' }, 'list');
    expect(text(list)).toBe('We could not prepare the list. Check your connection and try again. Nothing was changed.');
    expect(list).toContain('role="alert"');
    expect(text(notice({ step: 'failed' }, 'card'))).toBe('We could not prepare the list. Check your connection and try again. Nothing was changed. You can still import without the copy.');
    expect(notice({ step: 'failed' }, 'card')).toContain('role="alert"');
  });

  it('a failure and a busy portal stay outside the wrapper, which is empty, as built (ux-spec 0.11.18 part 1 (d))', () => {
    for (const place of ['list', 'card', 'help', 'refusal'] as const) {
      const failed = notice({ step: 'failed' }, place);
      expect(failed, place).toMatch(/^<div role="status"[^>]*><\/div><div[^>]*role="alert"/u);
      const busy = notice({ step: 'busy' }, place);
      expect(busy, place).toMatch(/^<div role="status"[^>]*><\/div><div[^>]*role="status"/u);
    }
  });

  it('a busy portal is an info status with the words of the spec, in every place', () => {
    for (const place of ['list', 'card', 'help', 'refusal'] as const) {
      const markup = notice({ step: 'busy' }, place);
      expect(text(markup), place).toBe('The portal is busy with other files. Wait a moment and choose Download the current list again. Nothing was changed.');
      expect(markup).toContain('role="status"');
    }
  });

  it('says nothing while the list is idle or being prepared', () => {
    for (const place of ['list', 'card', 'help', 'refusal'] as const) {
      expect(text(notice({ step: 'idle' }, place))).toBe('');
      expect(text(notice({ step: 'preparing' }, place))).toBe('');
      expect(notice({ step: 'preparing' }, place)).toMatch(EMPTY_STATUS);
    }
  });

  it('ux-spec 0.11.14 part 8: the refusal page and the file help say what the list holds and that it is the template, in one polite status with no title, and a failure or a busy portal is still said there', () => {
    for (const place of ['help', 'refusal'] as const) {
      const markup = notice(DOWNLOADED, place);
      expect(text(markup), place).toBe('It holds your 7 active customers. Use it as the template for your file.');
      expect(statusElements(markup), place).toBe(1);
      expect(markup, place).not.toContain('<strong');
      expect(text(markup), place).not.toContain('.xlsx');
      expect(text(markup), place).not.toContain('was downloaded');
      expect(text(notice({ step: 'failed' }, place)), place).toContain('We could not prepare the list.');
    }
  });

  it('says the count in the singular and the plural, the headings only for none, and never a number it was not given (header missing or unparseable)', () => {
    const line = (count: number | null) => text(notice({ step: 'downloaded', fileName: NAME, count }, 'refusal'));
    expect(line(1)).toBe('It holds your 1 active customer. Use it as the template for your file.');
    expect(line(2)).toBe('It holds your 2 active customers. Use it as the template for your file.');
    expect(line(0)).toBe('It holds the headings only. Use it as the template for your file.');
    expect(line(null)).toBe('It holds your active customers. Use it as the template for your file.');
    expect(line(null)).not.toMatch(/\d/u);
  });

  it('writes a count of 1,000 or more with its thousands comma, in the list\'s line, the card\'s line and the new line (ux-spec 0.11.18 part 2 (a))', () => {
    expect(heldText(1240)).toBe('your 1,240 active customers');
    expect(heldText(999)).toBe('your 999 active customers');
    expect(heldText(1000)).toBe('your 1,000 active customers');
    expect(text(notice({ step: 'downloaded', fileName: NAME, count: 1240 }, 'list'))).toContain('It holds your 1,240 active customers, in the same columns');
    expect(text(notice({ step: 'downloaded', fileName: NAME, count: 1240 }, 'card'))).toContain('It holds your 1,240 active customers. Keep it');
    expect(text(notice({ step: 'downloaded', fileName: NAME, count: 1240 }, 'refusal'))).toBe('It holds your 1,240 active customers. Use it as the template for your file.');
    expect(cardIntro({ clearedFields: 1240, removedNumbers: 2, toRestore: 0 })).toContain('This import clears 1,240 fields and removes 2 phone numbers.');
  });

  it('says what the file holds without a number when the answer carried none, and as the headings only when it holds none', () => {
    expect(heldText(null)).toBe('your active customers');
    expect(heldText(0)).toBe('the headings only');
    expect(heldText(1)).toBe('your 1 active customer');
    expect(text(notice({ step: 'downloaded', fileName: NAME, count: 0 }, 'list'))).toContain('It holds the headings only, in the same columns as the import file.');
    expect(text(notice({ step: 'downloaded', fileName: NAME, count: 1 }, 'card'))).toContain('It holds your 1 active customer. Keep it');
  });
});

describe('the card\'s first sentence names only what applies', () => {
  const START = 'Keep a copy of your customers as they are now, before you confirm.';
  const END = 'If it turns out wrong, import this copy and the customers it updated go back to how they were.';

  it('names the cleared fields, the removed numbers and the customers brought back, in that order', () => {
    expect(cardIntro({ clearedFields: 4, removedNumbers: 4, toRestore: 2 })).toBe(`${START} This import clears 4 fields, removes 4 phone numbers and brings back 2 deleted customers. ${END}`);
  });

  it('names two, or one, and uses the singular for one', () => {
    expect(cardIntro({ clearedFields: 1, removedNumbers: 0, toRestore: 1 })).toBe(`${START} This import clears 1 field and brings back 1 deleted customer. ${END}`);
    expect(cardIntro({ clearedFields: 0, removedNumbers: 1, toRestore: 0 })).toBe(`${START} This import removes 1 phone number. ${END}`);
  });

  it('names nothing when nothing applies: the import adds and updates only', () => {
    expect(cardIntro({ clearedFields: 0, removedNumbers: 0, toRestore: 0 })).toBe(`${START} ${END}`);
  });
});

describe('the card of every preview', () => {
  const totals = { clearedFields: 4, removedNumbers: 4, toRestore: 2 };
  const card = (state: CustomerListDownload): string => renderToStaticMarkup(createElement(CustomerImportDownloadCard, { totals, download: { state, press, reset: () => undefined } }));

  it('is a region named by its title, with the primary top rule, the sentence of what applies, the note and the button', () => {
    const markup = card({ step: 'idle' });
    expect(markup).toContain('role="region"');
    expect(markup).toContain('border-t-primary');
    expect(markup).toMatch(/<h2[^>]*>Download the current list first<\/h2>/u);
    expect(markup).toMatch(/aria-labelledby="([^"]+)"/u);
    expect(text(markup)).toContain('Keep a copy of your customers as they are now, before you confirm. This import clears 4 fields, removes 4 phone numbers and brings back 2 deleted customers. If it turns out wrong, import this copy and the customers it updated go back to how they were.');
    expect(text(markup)).toContain('The copy holds your active customers only, in the same columns as the import file (sheet "Customer Master", S.No to GSTIN), so you can edit it and import it again.');
    expect(text(markup)).toContain('The download is in the audit log.');
    expect(markup).toContain('>Download the current list</button>');
  });

  it('after a download shows the success notice, keeps the note and offers Download again; after a failure the danger notice and Try again', () => {
    const done = card(DOWNLOADED);
    expect(text(done)).toContain(`${NAME} was downloaded. It holds your 7 active customers. Keep it until you have checked the import.`);
    expect(done).toContain('>Download again</button>');
    expect(done).toContain('role="status"');
    const failed = card({ step: 'failed' });
    expect(text(failed)).toContain('We could not prepare the list. Check your connection and try again. Nothing was changed. You can still import without the copy.');
    expect(failed).toContain('>Try again</button>');
    expect(failed).toContain('role="alert"');
  });
});

describe('the file help\'s button and the refusal page\'s button', () => {
  const help = (state: CustomerListDownload): string => renderToStaticMarkup(createElement(CustomerListHelpDownload, { download: { state, press, reset: () => undefined } }));

  it('the details hold the button and then the line about the template, in the words of the mock-up', () => {
    const markup = help({ step: 'idle' });
    expect(markup.indexOf('Download the current list')).toBeLessThan(markup.indexOf('The current list is also the template.'));
    expect(text(markup)).toContain(
      'The current list is also the template. It holds your active customers only, in these columns, so you can edit it and import it again. Deleted customers are not in it. With no customers yet it holds the headings only. It is named Customer-Master-<date>-<time>.xlsx. Only an Admin can download it, and each download is in the audit log.',
    );
  });

  it('says a failure and a busy portal in the details, and after a download the line of what the list holds, before the template sentence', () => {
    expect(text(help({ step: 'failed' }))).toContain('We could not prepare the list.');
    expect(text(help({ step: 'busy' }))).toContain('The portal is busy with other files.');
    const done = help(DOWNLOADED);
    expect(text(done)).toContain('It holds your 7 active customers. Use it as the template for your file.');
    expect(text(done)).not.toContain('was downloaded');
    expect(done.indexOf('Use it as the template for your file.')).toBeLessThan(done.indexOf('The current list is also the template.'));
  });
});
