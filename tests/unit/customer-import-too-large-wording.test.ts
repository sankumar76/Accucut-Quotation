import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { IMPORT_FILE_TOO_LARGE_MESSAGE } from '@/lib/masters/customer-import-preview';

/**
 * The words of the 413 (STORY-14.02 AC-2; ADR-023 decision 11.3; ux-spec 0.48): one sentence, written once. The server sends it as the problem title and the screen shows it under the drop zone, so the two
 * cannot drift apart: the screen reads the constant and holds no copy of its own.
 */

const UX_WORDING = 'The file is too large. The limit is 1 MB. Split the file and import each part.';
const SCREEN = join(__dirname, '../../src/components/features/masters/customer-import-screen.tsx');

describe('the too-large sentence', () => {
  it('is the ux-spec wording, word for word', () => {
    expect(IMPORT_FILE_TOO_LARGE_MESSAGE).toBe(UX_WORDING);
  });

  it('is read by the screen from the one constant, and the screen holds no copy of the sentence', () => {
    const source = readFileSync(SCREEN, 'utf8');
    expect(source).toContain('IMPORT_FILE_TOO_LARGE_MESSAGE');
    expect(source).not.toMatch(/Split the file and import each part/);
    expect(source).not.toMatch(/The file is (over|too large)/);
  });
});
