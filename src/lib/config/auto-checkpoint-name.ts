import { formatIst } from '../time';

import type { AutomaticCheckpointNamer } from './revert-plan-types';

/**
 * The name of the automatic "Before revert" checkpoint (CR-03, AQP-672 C3-3b; ADR-022 Addendum 1 point 3, A3). One pure function, written here once and called by the revert (C3-3a) when it saves the state it is about to replace:
 * `Before revert to '<target name>', dd/mm/yyyy, hh:mm IST`. The ux-expert's words; the arithmetic below is the server's.
 *
 *  - **The time** is the revert transaction's own `now()`, read once by the caller and passed as `at`; `formatIst` writes it ("06/11/2026, 17:00 IST", 21 code points). This function reads no clock.
 *  - **The length** is 100 code points at most, the CHECK on `config_checkpoints.name` (`char_length`, which counts code points, not UTF-16 units). The fixed parts take 42, so a target of up to 58 code points stays whole; a longer one
 *    is cut to 57 and ends with `…` (U+2026, one code point). The stored target name is never changed, only its copy inside this name.
 *  - **A clash** (the name is already held by a visible checkpoint: the same target reverted twice in one minute, or an Admin's own checkpoint with that exact name) is met by the caller trying again with `attempt` 2, 3 ... 20. From
 *    the second try the name ends with ` (2)`, ` (3)` and so on, and the target is cut further so the whole still fits. Beyond 20 the caller fails as an integrity error and the revert rolls back, so a try above 20 is refused
 *    here as well.
 *  - **An undo of an undo** nests the name (`Before revert to 'Before revert to '...`): true, and kept to 100 by the same cut.
 */

/** The longest name a checkpoint can have, in code points (the column's CHECK). */
export const AUTOMATIC_NAME_MAX_LENGTH = 100;

/** The most tries for one name: the first without a counter, then ` (2)` to ` (20)`. */
export const AUTOMATIC_NAME_MAX_ATTEMPT = 20;

const ELLIPSIS = '…';
const HEAD = "Before revert to '";

function lengthOf(text: string): number {
  return Array.from(text).length;
}

/** The target cut to `room` code points, ending with the ellipsis when it had to be cut. Never splits a character. */
function fitted(target: string, room: number): string {
  const characters = Array.from(target);
  if (characters.length <= room) return target;
  return `${characters.slice(0, room - 1).join('')}${ELLIPSIS}`;
}

export const automaticCheckpointName: AutomaticCheckpointNamer = ({ targetName, at, attempt }) => {
  if (!Number.isInteger(attempt) || attempt < 1 || attempt > AUTOMATIC_NAME_MAX_ATTEMPT) {
    throw new RangeError(`The try of an automatic checkpoint name is a whole number from 1 to ${String(AUTOMATIC_NAME_MAX_ATTEMPT)}.`);
  }
  const counter = attempt === 1 ? '' : ` (${String(attempt)})`;
  const tail = `', ${formatIst(at)}${counter}`;
  const room = AUTOMATIC_NAME_MAX_LENGTH - lengthOf(HEAD) - lengthOf(tail);
  return `${HEAD}${fitted(targetName, room)}${tail}`;
};
