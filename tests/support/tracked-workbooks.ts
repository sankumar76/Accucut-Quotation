/**
 * The paths among those given that break the rule "no Excel workbook is committed as a test file" (AQP-609 item 3): a `*.xlsx` in any letter case, at any depth, under `tests/` or in a folder named
 * `fixture` or `fixtures` anywhere. Pure, so a test can feed it invented paths. Both `/` and `\` separate folders.
 */
export function trackedWorkbooks(paths: ReadonlyArray<string>): string[] {
  return paths.filter((path) => {
    if (!/\.xlsx$/i.test(path)) return false;
    const folders = path.split(/[\\/]/).slice(0, -1).map((folder) => folder.toLowerCase());
    return folders[0] === 'tests' || folders.some((folder) => folder === 'fixture' || folder === 'fixtures');
  });
}
