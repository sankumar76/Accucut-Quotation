/**
 * PRF-N5 TRACE, MEASUREMENT ONLY (never merged): a Lighthouse config that adds one audit, `prf-trace-dump`. For the two 500-row review pages (Draft and Prepared) it keeps the browser's own trace
 * of every run, which Lighthouse otherwise throws away after it has computed its numbers, and the build files that tell which chunk holds which module.
 *
 * `lighthouserc.cjs` points `collect.settings.configPath` here. `lhci autorun` runs the Lighthouse command line once per run, with the repository folder as its working directory, so everything below
 * is written under `lighthouse-reports/trace/`, which the Nightly job already keeps as part of its `lighthouse-reports` artefact. Nothing else in a run changes: the audit has weight 0, runs after
 * the page has been loaded and measured, and its failure is written into its own result and never stops the run.
 *
 *   lighthouse-reports/trace/<profile>/<code>-<time>.trace.json.gz        the full devtools trace (open it in the Chrome Performance panel or Perfetto; gunzip it first for a script)
 *   lighthouse-reports/trace/<profile>/<code>-<time>.devtoolslog.json.gz  the protocol log of the same run (network timing, script URLs)
 *   lighthouse-reports/trace/build/                                       BUILD_ID, the route's client reference manifest and the chunks the page loaded, copied once
 *
 * The same details (the file names, the sizes, the chunk list) are in the `prf-trace-dump` audit of the run's own report, which is how a trace file is tied to its report.
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

import { Audit, NetworkRecords } from 'lighthouse';
import { saveDevtoolsLog, saveTrace } from 'lighthouse/core/lib/asset-saver.js';

/** The pages whose traces are kept: `LEAD_REVIEW_PAGES` of `lighthouserc.cjs` (Draft and Prepared, 500 rows each). */
const TRACED_PATHS = new Set(['/estimates/Q-2097-0007', '/estimates/Q-2097-0008']);
const OUT_ROOT = 'lighthouse-reports/trace';
const BUILD_DIR = '.next';
/** The Turbopack manifest that maps each client module of the route (by its source path) to the chunks that hold it. The route is `/estimates/[code]`. */
const ROUTE_MANIFEST = '.next/server/app/(portal)/estimates/[code]/page_client-reference-manifest.js';

/** The next free place, so that a copy that is already there is left as it is. A failure to copy is counted, never thrown. */
function copyOnce(from, to) {
  try {
    if (existsSync(to)) return true;
    mkdirSync(path.dirname(to), { recursive: true });
    copyFileSync(from, to);
    return true;
  } catch {
    return false;
  }
}

class PrfTraceDump extends Audit {
  static get meta() {
    return {
      id: 'prf-trace-dump',
      scoreDisplayMode: Audit.SCORING_MODES.INFORMATIVE,
      title: 'The trace of this run was kept (PRF-N5, measurement only)',
      description: 'Writes the trace, the protocol log and the loaded chunks of the 500-row review pages under lighthouse-reports/trace. It measures nothing.',
      requiredArtifacts: ['Trace', 'DevtoolsLog', 'URL'],
    };
  }

  static async audit(artifacts, context) {
    const pathname = new URL(artifacts.URL.finalDisplayedUrl).pathname;
    if (!TRACED_PATHS.has(pathname)) return { score: 1, notApplicable: true };
    const profile = process.env.LHCI_PROFILE || 'wifi';
    try {
      const dir = path.resolve(process.cwd(), OUT_ROOT, profile);
      mkdirSync(dir, { recursive: true });
      const base = `${pathname.split('/').pop()}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      const tracePath = path.join(dir, `${base}.trace.json`);
      const logPath = path.join(dir, `${base}.devtoolslog.json`);
      // Lighthouse's own streaming writers (the ones `--save-assets` uses), gzipped: they add `.gz` to the name and never build the whole trace as one string.
      await saveTrace(artifacts.Trace, tracePath, { gzip: true });
      await saveDevtoolsLog(artifacts.DevtoolsLog, logPath, { gzip: true });

      const buildOut = path.resolve(process.cwd(), OUT_ROOT, 'build');
      const records = await NetworkRecords.request(artifacts.DevtoolsLog, context);
      const chunks = [];
      let missing = 0;
      for (const record of records) {
        if (record.resourceType !== 'Script') continue;
        const scriptPath = decodeURIComponent(new URL(record.url).pathname);
        if (!scriptPath.startsWith('/_next/static/')) continue;
        chunks.push(scriptPath.slice('/_next/'.length));
        const from = path.resolve(process.cwd(), BUILD_DIR, scriptPath.slice('/_next/'.length));
        if (!copyOnce(from, path.join(buildOut, scriptPath.slice('/_next/'.length)))) missing += 1;
      }
      const manifestKept = copyOnce(path.resolve(process.cwd(), ROUTE_MANIFEST), path.join(buildOut, 'estimates-code-page_client-reference-manifest.js'));
      const buildIdKept = copyOnce(path.resolve(process.cwd(), BUILD_DIR, 'BUILD_ID'), path.join(buildOut, 'BUILD_ID'));
      return {
        score: 1,
        details: {
          type: 'debugdata',
          items: [
            {
              profile,
              page: pathname,
              traceFile: `${path.basename(tracePath)}.gz`,
              traceBytes: statSync(`${tracePath}.gz`).size,
              devtoolsLogFile: `${path.basename(logPath)}.gz`,
              additionalTraceCategories: context.settings.additionalTraceCategories ?? null,
              scriptChunks: chunks,
              chunksNotCopied: missing,
              routeManifestKept: manifestKept,
              buildIdKept,
            },
          ],
        },
      };
    } catch (error) {
      return { score: 1, details: { type: 'debugdata', items: [{ profile, page: pathname, error: String(error && error.message ? error.message : error).slice(0, 300) }] } };
    }
  }
}

export default {
  extends: 'lighthouse:default',
  audits: [PrfTraceDump],
  categories: { performance: { auditRefs: [{ id: 'prf-trace-dump', weight: 0, group: 'hidden' }] } },
};
