'use client';

import { Copy } from 'lucide-react';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

import { BREAK_LONG_NAMES } from './break-long-names';
import { Icon } from './icon';

import { FOLDER_LINK_NOTE } from './folder-path-texts';

/** The sentence that says why a link to a network folder may not open: written in `folder-path-texts.ts`, which a server component can import; re-exported here for the client files that always had it from here. */
export { FOLDER_LINK_NOTE };
export const COPY_PATH_LABEL = 'Copy path';
export const PATH_COPIED_MESSAGE = 'Path copied to the clipboard.';
export const PATH_NOT_COPIED_MESSAGE = 'The path could not be copied. Select it and copy it yourself.';

export interface FolderPathProps {
  /** The network folder path exactly as it was typed: this is what Copy path copies. */
  readonly path: string;
  /** The `file:` link, built on the server from a valid UNC path. The browser never builds one (architecture section 8). Null for a drive path, a web address or any stored text that has no link (DEF-173): the path is then plain text with Copy path, never a link. */
  readonly url: string | null;
  /**
   * Whether the sentence that explains a link that does not open is shown under the path (default: yes). A list that has many rows says it once above the list
   * instead (STORY-04.02, SCR-03), and the link keeps it as its tooltip.
   */
  readonly showNote?: boolean;
  /** Only the Copy path button and its message, for the head of SCR-06 where Open folder is a button of its own (AQP-452). The path and the note are not drawn; a failed copy shows the path in its message so it can be selected. */
  readonly copyOnly?: boolean;
}

type CopyState = 'idle' | 'copied' | 'failed';

/** What the live region says in each state; it is empty until a copy has been tried, so nothing is announced on load. */
const COPY_MESSAGES: Readonly<Record<CopyState, string>> = { idle: '', copied: PATH_COPIED_MESSAGE, failed: PATH_NOT_COPIED_MESSAGE };

/**
 * What the message says. Where the path is drawn on the page ("Select it and copy it yourself") the sentence is enough; where only the button is (SCR-06's head, `copyOnly`, AQP-452) there is nothing to select,
 * and the UX spec has no wording for that case, so a failed copy shows the path itself, as text that can be selected.
 */
export const copyMessage = (state: CopyState, path: string, copyOnly: boolean): string => (state === 'failed' && copyOnly ? `${PATH_NOT_COPIED_MESSAGE} ${path}` : COPY_MESSAGES[state]);

/**
 * The folder of a task as everyone sees it (STORY-04.01 AC-4; FR-033): the path as a link, a **Copy path** button, and the sentence that explains a link that
 * does not open. Shared by the assign screen, the queue and the workspace. The copy is announced in a polite live region ("Path copied to the clipboard.").
 * The path is shown as plain text (React encodes it); the link comes from the server and is only used as given. Without a link (`url` null) the path is mono text and Copy path, and the note about blocked links is left out.
 */
export function FolderPath({ path, url, showNote = true, copyOnly = false }: FolderPathProps) {
  const noteId = useId();
  const [state, setState] = useState<CopyState>('idle');

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(path);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  if (copyOnly) {
    return (
      <>
        <Button variant="secondary" onClick={() => void copy()}>
          <Icon icon={Copy} />
          {COPY_PATH_LABEL}
        </Button>
        <span role="status" className={cn('text-label font-semibold text-ink', BREAK_LONG_NAMES)}>
          {copyMessage(state, path, true)}
        </span>
      </>
    );
  }

  const hasLink = url !== null;
  return (
    <div className="flex min-w-0 flex-col gap-s-2">
      <div className="flex flex-wrap items-center gap-s-3">
        {hasLink ? (
          <a href={url} title={FOLDER_LINK_NOTE} aria-describedby={showNote ? noteId : undefined} className={cn('min-w-0 font-mono text-body text-primary-ink underline-offset-2 hover:underline', BREAK_LONG_NAMES)}>
            {path}
          </a>
        ) : (
          <span className={cn('min-w-0 font-mono text-body text-ink', BREAK_LONG_NAMES)}>{path}</span>
        )}
        <Button variant="secondary" onClick={() => void copy()}>
          <Icon icon={Copy} />
          {COPY_PATH_LABEL}
        </Button>
      </div>
      {showNote && hasLink ? (
        <p id={noteId} className="text-label text-ink-2">
          {FOLDER_LINK_NOTE}
        </p>
      ) : null}
      <p role="status" className="text-label font-semibold text-ink">
        {COPY_MESSAGES[state]}
      </p>
    </div>
  );
}
