'use client';

import { Copy } from 'lucide-react';
import { useId, useState } from 'react';

import { BREAK_LONG_NAMES } from '@/components/shared/break-long-names';
import { COPY_PATH_LABEL, FOLDER_LINK_NOTE, PATH_COPIED_MESSAGE, PATH_NOT_COPIED_MESSAGE } from '@/components/shared/folder-path';
import { Icon } from '@/components/shared/icon';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

export const OPEN_FOLDER_LABEL = 'Open folder';

/**
 * Open folder, the link: a control, so 44 px high on a touch layout (NFR-017, `--control-h`) and, with a mouse from 1024 px, the 32 px of the compact Copy path button beside it, so the two sit level and neither is under
 * WCAG 2.5.8's 24 px. Spacing-scale classes such as `min-h-8` draw nothing here (the scale is replaced in globals.css), so the compact height is written in pixels, as the parts tree does.
 */
const OPEN_FOLDER_LINK = 'inline-flex min-h-(--control-h) items-center text-body font-semibold text-primary-ink underline underline-offset-2 fine-wide:min-h-[32px]';
/**
 * Copy path: the 44 px outlined button on a touch layout (the mock-up's phone card), and from 1024 px with a mouse the small borderless button of the mock-up's table (32 px, 8 px at the sides). It is the secondary
 * variant with those looks put on top for that case, so hover and pressed keep the variant's own colours (`hover:` and `active:` out-rank the plain colour classes).
 */
const COPY_PATH_BUTTON = 'fine-wide:h-[32px] fine-wide:px-s-2 fine-wide:border-transparent fine-wide:bg-transparent fine-wide:text-primary-ink';

type CopyState = 'idle' | 'copied' | 'failed';

/** What the live region says in each state; it is empty until a copy has been tried, so nothing is announced on load. */
const MESSAGES: Readonly<Record<CopyState, string>> = { idle: '', copied: PATH_COPIED_MESSAGE, failed: PATH_NOT_COPIED_MESSAGE };

export interface FolderBlockProps {
  /** The folder as it was typed: this is what Copy path copies. */
  readonly path: string;
  /** The `file:` link, built on the server from a valid UNC path; null for a drive path, a web address or any stored text that has no link (DEF-173). The browser never builds one (architecture section 8). */
  readonly url: string | null;
}

/**
 * The folder of a task in the lists of SCR-03 (task queue and My tasks), **one block, the same on every row** (DEF-218, conformance row C-09, UX spec SCR-03 "Interactions"): the path as plain mono text, and under it, on a
 * line of their own, "Open folder" (a network path only, DEF-173) and "Copy path". The controls are never beside the path, so a short path and a long one give rows of the same shape, whatever the width of the cell or the card.
 * A reader of the link and of the button hears the path too (`aria-describedby`), since these two repeat on every row. The sentence about a blocked link is said once above the list, and the link keeps it as its tooltip.
 * Copy path is announced in a polite live region ("Path copied to the clipboard."), as in the shared `FolderPath` (the head of SCR-06 and the notices of SCR-04 keep that one: it is not changed here).
 */
export function FolderBlock({ path, url }: FolderBlockProps) {
  const pathId = useId();
  const [state, setState] = useState<CopyState>('idle');

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(path);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <div data-folder-block="" className="flex min-w-0 flex-col">
      <span id={pathId} data-folder-path="" className={cn('min-w-0 font-mono text-body text-ink', BREAK_LONG_NAMES)}>
        {path}
      </span>
      <div data-folder-actions="" className="mt-s-1 flex flex-wrap items-center gap-x-s-3 gap-y-s-1">
        {url === null ? null : (
          <a href={url} title={FOLDER_LINK_NOTE} aria-describedby={pathId} className={OPEN_FOLDER_LINK}>
            {OPEN_FOLDER_LABEL}
          </a>
        )}
        <Button variant="secondary" aria-describedby={pathId} className={COPY_PATH_BUTTON} onClick={() => void copy()}>
          <Icon icon={Copy} />
          {COPY_PATH_LABEL}
        </Button>
      </div>
      <p role="status" className="text-label font-semibold text-ink">
        {MESSAGES[state]}
      </p>
    </div>
  );
}
