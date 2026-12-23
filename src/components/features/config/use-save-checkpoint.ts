'use client';

import { useRef, useState, type RefObject } from 'react';

import { checkCheckpointName } from '@/lib/config/checkpoint';
import { saveCheckpoint } from '@/lib/config/checkpoints-client';
import { phaseAfterSave } from '@/lib/config/checkpoints-phase';

import { savedNotice, SAVE_UNCONFIRMED } from './checkpoints-texts';

/**
 * The save form of SCR-21 and everything it holds (STORY-08.06 AC-2, AC-10; CR-03 AQP-670), apart from how it looks: the typed name, the message under the field, the notice after a save and the same-state warning. An empty
 * or too-long name is said at once, with the same words the server uses (`lib/config/checkpoint.ts`), and sends nothing; whatever the server refuses (a name that is taken, any other) is its sentence under the field. Focus
 * goes to the field when a name is refused, so the Admin can type again; after a save the field is empty and keeps focus out of the way (the notice is a polite status).
 *
 * **The server decides whether a state is saved already** (409 `CHECKPOINT_SAME_STATE`, which names the checkpoint): the screen compares nothing. The warning belongs to the name that was sent, so typing another name takes
 * it away, and "Save anyway" sends the same name again with the confirmation. "Do not save" takes the warning away and sends nothing.
 */

export interface SameStateWarning {
  /** The checkpoint that holds the state already, as the server named it. */
  readonly earlierName: string;
  /** The name that was sent and would be saved. */
  readonly newName: string;
}

/** A refused name, for the notice above the form (ux-spec 0.87): `inDeleted` adds the link to Deleted checkpoints. It is the server's `where`, never read from the sentence. */
export interface NameRefusal {
  readonly inDeleted: boolean;
}

export interface SaveCheckpoint {
  readonly name: string;
  readonly setName: (name: string) => void;
  readonly error: string | null;
  /** Set with `error` when a name is refused (by the rules or by the server); `null` otherwise. */
  readonly nameRefusal: NameRefusal | null;
  /** The sentence shown after a save, or after a lost answer; `null` when there is none. */
  readonly notice: { readonly tone: 'success' | 'danger'; readonly text: string } | null;
  /** The warning that a checkpoint holds this state already; `null` when there is none. */
  readonly sameState: SameStateWarning | null;
  readonly saving: boolean;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  /** Saves the typed name; with the warning showing, it is the confirmation ("Save anyway"). */
  readonly submit: () => Promise<void>;
  /** "Do not save": takes the warning away and sends nothing. */
  readonly dismissSameState: () => void;
}

export function useSaveCheckpoint({ onChanged }: { readonly onChanged: () => void }): SaveCheckpoint {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [nameRefusal, setNameRefusal] = useState<NameRefusal | null>(null);
  const [notice, setNotice] = useState<SaveCheckpoint['notice']>(null);
  const [sameState, setSameState] = useState<SameStateWarning | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);

  async function submit(): Promise<void> {
    if (inFlight.current) return;
    setNotice(null);
    const checked = checkCheckpointName(name);
    if (!checked.ok) {
      setSameState(null);
      setError(checked.message);
      setNameRefusal({ inDeleted: false });
      inputRef.current?.focus();
      return;
    }
    const confirm = sameState !== null && sameState.newName === checked.name;
    inFlight.current = true;
    setError(null);
    setNameRefusal(null);
    setSaving(true);
    const change = phaseAfterSave(await saveCheckpoint(checked.name, confirm));
    inFlight.current = false;
    setSaving(false);
    if ('saved' in change) {
      setName('');
      setSameState(null);
      setNotice({ tone: 'success', text: savedNotice(change.saved.name) });
      onChanged();
      return;
    }
    if ('sameState' in change) {
      setSameState({ earlierName: change.sameState.name, newName: checked.name });
      return;
    }
    setSameState(null);
    if ('nameError' in change) {
      setError(change.nameError);
      setNameRefusal({ inDeleted: change.inDeleted === true });
      inputRef.current?.focus();
      return;
    }
    setNotice({ tone: 'danger', text: SAVE_UNCONFIRMED });
    onChanged();
  }

  return {
    name,
    setName: (next) => {
      setName(next);
      setError(null);
      setNameRefusal(null);
      setSameState(null);
    },
    error,
    nameRefusal,
    notice,
    sameState,
    saving,
    inputRef,
    submit,
    dismissSameState: () => {
      setSameState(null);
      inputRef.current?.focus();
    },
  };
}
