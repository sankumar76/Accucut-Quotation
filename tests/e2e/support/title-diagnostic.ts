import { test, type Page } from '@playwright/test';

/**
 * DEF-161 finding 2 (AQP-525, #891; master's DL-878 (4), DL-879), the diagnostic [DIAG-T]. `document-title` on `html` failed an attempt whose exact-title wait (`expectPageTitle`) had printed "already met": the title was
 * there when the wait ended and the scan found none. This records what happens to the title between the wait and the scan, so the failure says which of the pre-stated readings it is (T1: the title is blanked or replaced
 * alongside a URL or `_rsc` event; T2: the scan's `results.url` differs from the page's, or there is a frame, a shadow path or another document; T3: neither).
 *
 * Recording and printing only: no assertion is made, changed or added here, nothing is thrown, and a failure of the diagnostic itself is swallowed so it cannot change a result.
 * - `recordTitleChanges(page)` is called at the DEF-161 call sites after the title wait and before the scan. It logs, in the page, every `<title>` add, remove and text change (a MutationObserver on `<head>`), the other
 *   changes to `<head>` and to the root element, and every `history.pushState` and `replaceState` (log-only wrappers that call the original); and, in the test, the frame navigations and loads. `finish()` after the scan
 *   prints ONE line of counts and takes the recorder down.
 * - `printTitleDiagnostics(page, results)` is called by `expectNoAxeViolations` straight after `analyze()` returns, ONLY when a violation is `document-title`: it prints one block, then the helper goes on to its own
 *   assertion unchanged. A scan that passes runs none of this.
 */

export const DIAG_TAG = '[DIAG-T]';

/** One thing seen in the page: when (ms after the recorder was installed), what kind, the detail, and `document.title` when it was seen (a mutation callback runs just after the change). */
export interface LogEntry {
  readonly at: number;
  readonly kind: 'title' | 'head' | 'root' | 'pushState' | 'replaceState' | 'scan' | 'announcer';
  readonly detail: string;
  readonly title: string;
}

export interface Counts {
  readonly title: number;
  readonly head: number;
  readonly root: number;
  readonly pushState: number;
  readonly replaceState: number;
  readonly rsc: number;
  readonly navigations: number;
}

/** The counts of one recording: the log by kind, the `_rsc` resource entries, and the frame navigations seen from the test. */
export function countsOf(log: ReadonlyArray<LogEntry>, rsc: number, navigations: number): Counts {
  const of = (kind: LogEntry['kind']): number => log.filter((entry) => entry.kind === kind).length;
  return { title: of('title'), head: of('head'), root: of('root'), pushState: of('pushState'), replaceState: of('replaceState'), rsc, navigations };
}

/** Whether anything at all was recorded or seen: any of the seven counts is not zero. */
export function hasActivity(counts: Counts): boolean {
  return Object.values(counts).some((count) => count !== 0);
}

export function countsLine(counts: Counts): string {
  return `recorder: title mutations ${String(counts.title)}, other head mutations ${String(counts.head)}, root mutations ${String(counts.root)}, pushState ${String(counts.pushState)}, replaceState ${String(counts.replaceState)}, _rsc entries ${String(counts.rsc)}, navigations ${String(counts.navigations)}`;
}

interface RscEntry {
  readonly name: string;
  readonly at: number;
  readonly ms: number;
}

interface PageRecording {
  readonly log: ReadonlyArray<LogEntry>;
  readonly rsc: ReadonlyArray<RscEntry>;
}

interface RecorderHandle {
  readonly installedAt: number;
  readonly events: string[];
  readonly detach: () => void;
}

export interface TitleRecorder {
  /** After the scan: prints one line of counts and takes the recorder down. */
  finish(): Promise<void>;
  /**
   * Reads what Next's route announcer holds now (the text a screen reader is given after a soft navigation), puts it in the log with its time on the recorder's clock and prints one line. Reading only: no assertion.
   * Next's `AppRouterAnnouncer` takes `document.title` when the router's tree changes and the page's first `h1` when the title is empty (node_modules/next/dist/client/components/app-router-announcer.js).
   */
  noteAnnouncer(label: string): Promise<void>;
}

const recorders = new WeakMap<Page, RecorderHandle>();

/** The full log as lines: each entry's time, kind, detail and `document.title`, then the `_rsc` entries, then what the test saw of the frames. One place writes them, for a failure and for a pass that recorded something. */
export function recordingLines(log: ReadonlyArray<LogEntry>, rsc: ReadonlyArray<RscEntry>, events: ReadonlyArray<string>): string[] {
  return [
    ...log.map((item) => `recorded +${String(item.at)} ms ${item.kind}: ${item.detail} | document.title then "${item.title}"`),
    ...rsc.map((item) => `_rsc +${String(item.at)} ms (${String(item.ms)} ms) ${item.name}`),
    ...events.map((event) => `seen by the test ${event}`),
  ];
}

/** Lines to the log of the run (the reporter prints a worker's output), each with the project, the attempt and the case. */
function printLines(lines: ReadonlyArray<string>): void {
  const info = test.info();
  const head = `${DIAG_TAG} ${info.project.name} | attempt ${String(info.retry + 1)} | ${info.title} | `;
  process.stdout.write(`${lines.map((line) => `${head}${line}`).join('\n')}\n`);
}

/** What the recorder holds in the page, or `null` when the page no longer has it (the document was replaced since it was installed). */
async function readRecording(page: Page): Promise<PageRecording | null> {
  return page.evaluate(() => {
    const state = (window as unknown as { __diagT?: { startedAt: number; log: Array<{ at: number; kind: 'title' | 'head' | 'root' | 'pushState' | 'replaceState' | 'scan' | 'announcer'; detail: string; title: string }> } }).__diagT;
    if (state === undefined) return null;
    const rsc = performance
      .getEntriesByType('resource')
      .filter((resource) => resource.name.includes('_rsc') && resource.startTime >= state.startedAt)
      .map((resource) => {
        const url = new URL(resource.name);
        return { name: `${url.pathname}${url.search}`, at: Math.round(resource.startTime - state.startedAt), ms: Math.round(resource.duration) };
      });
    return { log: state.log, rsc };
  });
}

/**
 * Installs the recorder. Call it after the title wait and before the scan; call `finish()` after the scan. If the scan fails, the helper prints the log through `printTitleDiagnostics` and `finish()` is not reached.
 */
export async function recordTitleChanges(page: Page): Promise<TitleRecorder> {
  const handle: RecorderHandle = { installedAt: Date.now(), events: [], detach: () => undefined };
  try {
    await page.evaluate(() => {
      const holder = window as unknown as { __diagT?: { startedAt: number; log: unknown[]; stop: () => void } };
      holder.__diagT?.stop();
      const startedAt = performance.now();
      const log: Array<{ at: number; kind: 'title' | 'head' | 'root' | 'pushState' | 'replaceState' | 'scan' | 'announcer'; detail: string; title: string }> = [];
      const note = (kind: 'title' | 'head' | 'root' | 'pushState' | 'replaceState' | 'scan' | 'announcer', detail: string): void => {
        log.push({ at: Math.round(performance.now() - startedAt), kind, detail, title: document.title });
      };
      // Six frames of whoever called, not this helper and not the wrapper: frame 0 is the error's own header line, 1 is this helper, 2 is the wrapper.
      const stackOfCaller = (): string => (new Error().stack ?? '').split('\n').slice(3, 9).map((frame) => frame.trim()).join(' < ');
      const describe = (node: Node): string => `${node.nodeName} "${(node.textContent ?? '').slice(0, 120)}"`;
      const headObserver = new MutationObserver((records) => {
        for (const record of records) {
          const inTitle = record.target.nodeName === 'TITLE' || record.target.parentNode?.nodeName === 'TITLE';
          if (record.type === 'characterData') {
            note(inTitle ? 'title' : 'head', `text changed to "${(record.target.textContent ?? '').slice(0, 120)}"`);
            continue;
          }
          for (const node of record.addedNodes) note(inTitle || node.nodeName === 'TITLE' ? 'title' : 'head', `added ${describe(node)}`);
          for (const node of record.removedNodes) note(inTitle || node.nodeName === 'TITLE' ? 'title' : 'head', `removed ${describe(node)}`);
        }
      });
      headObserver.observe(document.head, { subtree: true, childList: true, characterData: true });
      // The root element's own children: a `<head>` that is replaced takes the observer above with it, and this says so.
      const rootObserver = new MutationObserver((records) => {
        for (const record of records) {
          for (const node of record.addedNodes) note('root', `added ${node.nodeName}`);
          for (const node of record.removedNodes) note('root', `removed ${node.nodeName}`);
        }
      });
      rootObserver.observe(document.documentElement, { childList: true });
      // Log-only wrappers: they call what was there, with the same arguments and the same `this`.
      const originals = { pushState: history.pushState, replaceState: history.replaceState };
      const wrappers = {
        pushState(this: History, ...args: Parameters<History['pushState']>): void {
          note('pushState', `${String(args[2] ?? '')} | stack ${stackOfCaller()}`);
          return originals.pushState.apply(this, args);
        },
        replaceState(this: History, ...args: Parameters<History['replaceState']>): void {
          note('replaceState', `${String(args[2] ?? '')} | stack ${stackOfCaller()}`);
          return originals.replaceState.apply(this, args);
        },
      };
      history.pushState = wrappers.pushState;
      history.replaceState = wrappers.replaceState;
      const stop = (): void => {
        headObserver.disconnect();
        rootObserver.disconnect();
        if (history.pushState === wrappers.pushState) history.pushState = originals.pushState;
        if (history.replaceState === wrappers.replaceState) history.replaceState = originals.replaceState;
        delete holder.__diagT;
      };
      holder.__diagT = { startedAt, log, stop };
    });
    const started = Date.now();
    const onNavigated = (frame: { url: () => string }): void => {
      handle.events.push(`+${String(Date.now() - started)} ms ${frame === page.mainFrame() ? 'main frame' : 'frame'} navigated to ${frame.url()}`);
    };
    const onLoad = (): void => {
      handle.events.push(`+${String(Date.now() - started)} ms load`);
    };
    const onContentLoaded = (): void => {
      handle.events.push(`+${String(Date.now() - started)} ms domcontentloaded`);
    };
    page.on('framenavigated', onNavigated);
    page.on('load', onLoad);
    page.on('domcontentloaded', onContentLoaded);
    recorders.set(page, {
      ...handle,
      detach: () => {
        page.off('framenavigated', onNavigated);
        page.off('load', onLoad);
        page.off('domcontentloaded', onContentLoaded);
      },
    });
  } catch {
    // A recorder that could not be installed is not a failure of the case: the scan goes on without it.
  }
  return {
    async noteAnnouncer(label: string): Promise<void> {
      try {
        const reading = await page.evaluate((what) => {
          const state = (window as unknown as { __diagT?: { startedAt: number; log: Array<{ at: number; kind: 'announcer'; detail: string; title: string }> } }).__diagT;
          // The element Next adds to the body: `<next-route-announcer>` with an open shadow root that holds one `div#__next-route-announcer__` (role alert, aria-live assertive).
          const holder = document.getElementsByTagName('next-route-announcer')[0];
          const node = holder?.shadowRoot?.getElementById('__next-route-announcer__') ?? null;
          const text = node === null ? null : (node.textContent ?? '');
          const at = state === undefined ? null : Math.round(performance.now() - state.startedAt);
          state?.log.push({ at: at ?? 0, kind: 'announcer', detail: `${what}: ${text === null ? 'no announcer element' : `"${text}"`}`, title: document.title });
          return { at, text, title: document.title };
        }, label);
        const holds = reading.text === null ? 'no announcer element' : `holds "${reading.text}"`;
        printLines([`announcer ${label} | ${reading.at === null ? 'recorder clock unavailable' : `+${String(reading.at)} ms`} | the route announcer ${holds} | document.title then "${reading.title}"`]);
      } catch {
        // Nothing here may change the result of the case.
      }
    },
    async finish(): Promise<void> {
      try {
        const recording = await readRecording(page);
        const recorder = recorders.get(page);
        recorder?.detach();
        recorders.delete(page);
        if (recording === null) {
          printLines(['recorder: gone, the document was replaced since it was installed']);
        } else {
          const counts = countsOf(recording.log, recording.rsc.length, recorder?.events.filter((event) => event.includes('navigated')).length ?? 0);
          // All zero: the counts line alone. Anything else: the full log as well, as the failure block prints it.
          const lines = [countsLine(counts)];
          if (hasActivity(counts)) lines.push(...recordingLines(recording.log, recording.rsc, recorder?.events ?? []));
          printLines(lines);
        }
        await page.evaluate(() => (window as unknown as { __diagT?: { stop: () => void } }).__diagT?.stop());
      } catch {
        // Nothing here may change the result of the case.
      }
    },
  };
}

/**
 * Stamps the scan on the recorder's clock (the page's `performance.now()` since the recorder was installed, as every other entry): called by `expectNoAxeViolations` just before `analyze()` ("scan start") and just
 * after it ("scan end"), so a failure block shows whether the scan fell inside a window with no title. With no recorder installed on the page it returns at once and runs nothing in the page: the other scans of the suite
 * are not touched. A scan entry is in the log and is not one of the counts.
 */
export async function stampScan(page: Page, label: 'scan start' | 'scan end'): Promise<void> {
  if (!recorders.has(page)) return;
  try {
    await page.evaluate((what) => {
      const state = (window as unknown as { __diagT?: { startedAt: number; log: Array<{ at: number; kind: 'scan'; detail: string; title: string }> } }).__diagT;
      state?.log.push({ at: Math.round(performance.now() - state.startedAt), kind: 'scan', detail: what, title: document.title });
    }, label);
  } catch {
    // Nothing here may change the result of the scan.
  }
}

/** The shape of what `AxeBuilder.analyze()` returns that the block reads. */
interface ScanResults {
  readonly url: string;
  readonly timestamp: string;
  readonly violations: ReadonlyArray<{ readonly id: string; readonly nodes: ReadonlyArray<{ readonly target: unknown; readonly html: string }> }>;
}

/**
 * Called by `expectNoAxeViolations` straight after `analyze()` returns, only when a violation is `document-title`. Prints one block and returns; the helper's own assertion follows unchanged.
 */
export async function printTitleDiagnostics(page: Page, results: ScanResults): Promise<void> {
  try {
    const lines: string[] = ['document-title block', `results.url ${results.url}`, `results.timestamp ${results.timestamp}`, `page.url() ${page.url()}`];
    try {
      const now = await page.evaluate(() => ({
        title: document.title,
        readyState: document.readyState,
        href: location.href,
        titleElements: [...document.querySelectorAll('title')].map((element) => `${element.parentNode?.nodeName ?? 'none'} "${element.textContent ?? ''}"`),
      }));
      lines.push(`document.title now "${now.title}" | readyState ${now.readyState} | location ${now.href} | <title> elements ${JSON.stringify(now.titleElements)}`);
    } catch (error) {
      lines.push(`document.title now: unreadable (${error instanceof Error ? error.message.split('\n')[0] : 'unknown'})`);
    }
    lines.push(`page.frames() ${JSON.stringify(page.frames().map((frame) => `${frame === page.mainFrame() ? 'main' : 'child'} ${frame.url()}`))}`);
    for (const violation of results.violations.filter((candidate) => candidate.id === 'document-title')) {
      for (const node of violation.nodes) lines.push(`violating node: target ${JSON.stringify(node.target)} | html ${node.html}`);
    }
    const recorder = recorders.get(page);
    if (recorder === undefined) {
      lines.push('recorder: none at this call site');
    } else {
      const recording = await readRecording(page).catch(() => null);
      if (recording === null) {
        lines.push('recorder: gone, the document was replaced since it was installed, or unreadable', ...recordingLines([], [], recorder.events));
      } else {
        lines.push(countsLine(countsOf(recording.log, recording.rsc.length, recorder.events.filter((event) => event.includes('navigated')).length)));
        lines.push(...recordingLines(recording.log, recording.rsc, recorder.events));
      }
    }
    printLines(lines);
  } catch {
    // Nothing here may change the result of the scan.
  }
}
