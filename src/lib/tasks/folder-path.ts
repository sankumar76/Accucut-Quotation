/**
 * The network folder of a task (STORY-04.01 AC-3, AC-4; FR-033; architecture section 8, input validation; DEF-173). The portal never reads the share: it keeps the
 * path as text and shows it with "Copy path". What it accepts is a UNC path, a drive path (a local `C:\...` or a mapped `Z:\...`) or a web address (`https:` and a few
 * file-sharing schemes). **Only a UNC path ever becomes a link**: the portal builds the `file:` link itself, from the parts of a valid UNC path, so a `javascript:` or any
 * other scheme cannot be made from what a person types (and is refused outright, so it is never stored). A drive path and a web address are shown as plain text.
 */

/** A UNC path starts with two backslashes. */
const UNC_PREFIX = '\\\\';
const SEPARATOR = '\\';

/** The longest path the portal keeps. Windows paths are normally under 260 characters; this leaves room for a long share and folder names. */
export const FOLDER_PATH_MAX_LENGTH = 500;

/** `file:` and an empty host, then the server's two slashes: the form `file:////server/share/folder` that a browser on Windows opens as `\\server\share\folder`. */
const FILE_URL_PREFIX = 'file:////';

const FIRST_PRINTABLE = 0x20;
const DELETE_CODE = 0x7f;
/** What Windows does not allow in a name, and a slash, which a UNC path does not use. Also refused so the path is one line of plain text. */
const ILLEGAL_CHARACTERS = '<>:"/|?*';

/** A line break, a tab, any other control character, a hidden format character (a zero-width space, a bidi override) or a line or paragraph separator: the path is one line of visible text. */
const HIDDEN_OR_CONTROL = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
/** A drive letter, its colon and a separator: `C:\`, `D:/`. A mapped drive looks the same as a local one. */
const DRIVE_PREFIX = /^[A-Za-z]:[\\/]/;
const DRIVE_PREFIX_LENGTH = 3;
/** What Windows does not allow in a name below the drive (the separators are `\` and `/` here). */
const DRIVE_ILLEGAL_CHARACTERS = /[<>:"|?*]/;
const DRIVE_SEPARATORS = /[\\/]/;
/** A scheme and `://` at the start of the text. Anything else (`javascript:`, `data:`, `mailto:`) has no `//` and is not a web address. */
const SCHEME_PREFIX = /^([A-Za-z][A-Za-z0-9+.-]*):\/\//;
/** The schemes of an address to a folder. Never made into a link: `javascript:`, `data:`, `vbscript:` and the rest are refused, not stored. */
const ADDRESS_SCHEMES: ReadonlySet<string> = new Set(['http', 'https', 'file', 'ftp', 'smb']);

function hasIllegalCharacter(text: string): boolean {
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (code < FIRST_PRINTABLE || code === DELETE_CODE || ILLEGAL_CHARACTERS.includes(character)) return true;
  }
  return false;
}

/** The server, the share and the folders below it, as a UNC path names them, or `null` when the text is not a UNC path. A trailing backslash is allowed. */
function segmentsOf(path: string): ReadonlyArray<string> | null {
  if (!path.startsWith(UNC_PREFIX) || path.length > FOLDER_PATH_MAX_LENGTH) return null;
  const rest = path.slice(UNC_PREFIX.length);
  if (hasIllegalCharacter(rest)) return null;
  const parts = rest.split(SEPARATOR);
  // One trailing backslash leaves an empty last part; any other empty part is a doubled backslash.
  const segments = parts.at(-1) === '' ? parts.slice(0, -1) : parts;
  const isWellFormed = segments.length >= 2 && segments.every((segment) => segment.trim() !== '');
  return isWellFormed ? segments : null;
}

/** Is this text a UNC path: two backslashes, a server, a share, and optionally folders, with no character Windows refuses? */
export function isUncPath(path: string): boolean {
  return segmentsOf(path) !== null;
}

/** Is this text a drive path: a letter, a colon, a separator, then folders with no character Windows refuses and no empty one (one trailing separator is allowed; `C:\` alone is the drive)? */
function isDrivePath(path: string): boolean {
  if (!DRIVE_PREFIX.test(path)) return false;
  const rest = path.slice(DRIVE_PREFIX_LENGTH);
  if (rest === '') return true;
  const parts = rest.split(DRIVE_SEPARATORS);
  const segments = parts.at(-1) === '' ? parts.slice(0, -1) : parts;
  return segments.length > 0 && segments.every((segment) => segment.trim() !== '' && !DRIVE_ILLEGAL_CHARACTERS.test(segment));
}

/** Is this text an address with one of `ADDRESS_SCHEMES` and `//`: a host right after it for every scheme but `file:` (which may have none, as in `file:///C:/x`), and one that a URL parser reads? */
function isWebAddress(path: string): boolean {
  const scheme = SCHEME_PREFIX.exec(path)?.[1]?.toLowerCase();
  if (scheme === undefined || !ADDRESS_SCHEMES.has(scheme)) return false;
  try {
    const parsed = new URL(path);
    return scheme === 'file' || (parsed.hostname !== '' && !/^[/\\\s]/.test(path.slice(scheme.length + 3)));
  } catch {
    return false;
  }
}

/**
 * Is this text a folder the portal keeps: a UNC path, a drive path or a web address, one line of visible text, at most `FOLDER_PATH_MAX_LENGTH` characters (as the database counts
 * them). The portal stores it and shows it as text; it never opens it.
 */
export function isFolderPath(path: string): boolean {
  if (Array.from(path).length > FOLDER_PATH_MAX_LENGTH || HIDDEN_OR_CONTROL.test(path)) return false;
  return isUncPath(path) || isDrivePath(path) || isWebAddress(path);
}

/**
 * The `file:` link for a UNC path, built here and nowhere else. The scheme is a constant, and each part of the path is percent-encoded, so a space or a
 * letter outside ASCII is safe in the address. `null` for a text that is not a UNC path: there is no link for it.
 */
export function folderUrlOf(path: string): string | null {
  const segments = segmentsOf(path);
  return segments === null ? null : `${FILE_URL_PREFIX}${segments.map((segment) => encodeURIComponent(segment)).join('/')}`;
}
