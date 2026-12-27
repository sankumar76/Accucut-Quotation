import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { buildRefusalMessage, buildReportMessage } from '../../scripts/lib/migrate-preflight';

/**
 * STORY-10.04 (AC-1, AC-5, AC-8, AC-9, AC-10): static guards on the Windows install files and on stage 13's workflow. They read text and run no PowerShell. The
 * behaviour is proved by Pester (`deploy/windows/tests`) and by stage 13 itself on a Windows runner; these tests keep the rules that a reviewer would
 * check by eye from being edited away: nothing on a command line, no LocalSystem, pinned downloads, stage 13 outside the required check, no production Compose file.
 */

function read(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8').replaceAll('\r\n', '\n');
}

/** The text with comment lines removed, so that a rule written in a comment ("never LocalSystem") is not mistaken for code. */
function code(path: string): string {
  return read(path)
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('#') && !line.includes('process.env['))
    .join('\n');
}

/** The text of one PowerShell function, from `function Name {` to the next top-level function (or the end of the text). */
function functionBody(text: string, name: string): string {
  const start = text.indexOf(`function ${name} {`);
  expect(start, `function ${name} is missing`).toBeGreaterThanOrEqual(0);
  const next = text.indexOf('\nfunction ', start + 1);
  return text.slice(start, next === -1 ? undefined : next);
}

const WORKFLOW = code('.github/workflows/windows-package.yml');
const CI = read('.github/workflows/ci.yml');
const SCRIPTS = [
  'deploy/windows/install.ps1',
  'deploy/windows/update.ps1',
  'deploy/windows/backup.ps1',
  'deploy/windows/clear-copies.ps1',
  'deploy/windows/restore.ps1',
  'deploy/windows/AccucutOps.psm1',
  'scripts/package-windows.ps1',
  'deploy/windows/ci/exercise-backup.ps1',
];

describe('stage 13 workflow (AC-8, AC-9)', () => {
  it('has one job, named Stage 13: Windows package, on windows-latest, in Windows PowerShell 5.1', () => {
    expect(WORKFLOW).toMatch(/^jobs:\n {2}[\w-]+:\n {4}name: "Stage 13: Windows package"\n {4}runs-on: windows-latest$/m);
    expect(WORKFLOW).toMatch(/shell: powershell\n/);
    expect(WORKFLOW).not.toMatch(/shell: pwsh/);
    expect((WORKFLOW.match(/^ {2}[\w-]+:\n {4}name:/gm) ?? []).length).toBe(1);
  });

  it('runs on pushes to master, on pull requests that touch the Windows files, nightly and by hand', () => {
    for (const trigger of ['pull_request:', 'push:', 'schedule:', 'workflow_dispatch:']) expect(WORKFLOW).toContain(`\n  ${trigger}`);
    for (const path of ['deploy/**', 'package.json', 'package-lock.json', 'next.config.ts', 'prisma/**', 'src/worker/**']) expect(WORKFLOW).toContain(`'${path}'`);
    expect(WORKFLOW).toMatch(/branches: \[master\]/);
  });

  it('is not part of the required check: its job is not a needed job of the fan-in, and ci.yml does not name it', () => {
    expect(CI).not.toContain('Stage 13: Windows package');
    expect(CI).not.toContain('windows-package');
    // The fan-in needs exactly the two jobs it needed before this story.
    expect(CI).toMatch(/needs: \[verify, e2e\]/);
    expect(WORKFLOW).not.toMatch(/^\s+needs:/m);
  });

  it('keeps the security rules of ci.yml: pull_request only, read-only token, no secret, actions pinned to a commit', () => {
    expect(WORKFLOW).not.toContain('pull_request_target');
    expect(WORKFLOW).toMatch(/^permissions:\n {2}contents: read$/m);
    expect(WORKFLOW).not.toMatch(/secrets\./);
    const uses = [...WORKFLOW.matchAll(/^\s+uses: (\S+)/gm)].map((match) => match[1] ?? '');
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(action).toMatch(/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/);
  });

  it('pins Node and npm as ci.yml does, and uses the same checkout and setup-node commits', () => {
    for (const key of ['NODE_VERSION', 'NPM_VERSION']) {
      const here = WORKFLOW.match(new RegExp(`${key}: '([^']+)'`))?.[1];
      const there = CI.match(new RegExp(`${key}: '([^']+)'`))?.[1];
      expect(here).toBeDefined();
      expect(here).toBe(there);
    }
    for (const action of ['actions/checkout', 'actions/setup-node']) {
      const here = WORKFLOW.match(new RegExp(`${action}@([0-9a-f]{40})`))?.[1];
      const there = CI.match(new RegExp(`${action}@([0-9a-f]{40})`))?.[1];
      expect(here).toBeDefined();
      expect(here).toBe(there);
    }
  });

  it('runs the steps of test strategy 10.8 in order: build, package, PostgreSQL, install, assert, update, rollback, Pester', () => {
    const order = ['npm ci', 'npm run build', 'package-windows.ps1', 'postgresql-x64-17', 'install.ps1', 'assert-install.ps1', 'update.ps1', 'Call your IT person', 'Invoke-Pester'];
    let position = -1;
    for (const marker of order) {
      const found = WORKFLOW.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
  });

  it('proves ADR-015 Amendment 2 end to end on the real install: a tampered module is never loaded, a writable module stops the update, an existing folder is refused', () => {
    // (i) A module that writes a marker and throws is planted in the unpacked folder next to the true zip; the install must not load it.
    expect(WORKFLOW).toContain("$package = 'C:\\accucut-pkg'");
    expect(WORKFLOW).toContain('accucut-tampered-module-marker.txt');
    expect(WORKFLOW).toContain("Join-Path $package 'AccucutOps.psm1'");
    expect(WORKFLOW).toContain("if (Test-Path -LiteralPath $env:ACCUCUT_MARKER) { throw 'The tampered module in the unpacked folder was loaded by the install.' }");
    // (ii) The Users group may write the module of the running release: update.ps1 exits 1 before loading anything, the services keep running, and the permission is removed.
    expect(WORKFLOW).toContain("/grant '*S-1-5-32-545:(W)'");
    expect(WORKFLOW).toContain("/remove:g '*S-1-5-32-545'");
    expect(WORKFLOW).toContain('if ($code -ne 1) { throw "update.ps1 should have exited with code 1');
    expect(WORKFLOW).toContain('can be changed by S-1-5-32-545');
    expect(WORKFLOW).toMatch(/finally \{[^}]*icacls\.exe[^}]*\/remove:g/);
    // (iii) install.ps1 -Root C:\AccucutPre over an existing empty folder is refused, and the folder is left exactly as it was (same permissions, still empty).
    expect(WORKFLOW).toContain('-Root $pre -NonInteractive');
    expect(WORKFLOW).toContain("$pre = 'C:\\AccucutPre'");
    expect(WORKFLOW).toContain('(Get-Acl -LiteralPath $pre).Sddl -ne $before');
    // The steps run in the order that makes them meaningful: refuse the existing folder, then install, then update, then the writable-module refusal, then the broken release.
    const order = ['Unpack the package', 'Refuse an install folder that already exists', 'Install from the unpacked zip', 'Update to the second release', 'Refuse an update when a user could have changed', 'Update to a broken release'];
    let position = -1;
    for (const marker of order) {
      const found = WORKFLOW.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
  });

  it('runs the install with node.exe from C:\\Program Files\\nodejs by its full path, using the pinned MSI only when the image has no Node.js 22.12 or later', () => {
    expect(WORKFLOW).toContain("$node = 'C:\\Program Files\\nodejs\\node.exe'");
    expect(WORKFLOW).toContain('-NodeExe $env:ACCUCUT_NODE');
    expect(WORKFLOW).toContain('(Import-PowerShellDataFile -LiteralPath deploy/windows/tools.psd1).Node');
    expect(WORKFLOW).toContain('does not match its pinned SHA-256 (expected $($tool.Sha256)');
    expect(WORKFLOW.indexOf('Make sure Node.js 22.12 or later')).toBeLessThan(WORKFLOW.indexOf('Install from the unpacked zip'));
  });

  it('passes no secret on a command line: the administrator password goes in through standard input and the values file holds the rest', () => {
    expect(WORKFLOW).toContain('--file -');
    expect(WORKFLOW).not.toMatch(/(?<![-\w])-Password\b/i);
    expect(WORKFLOW).not.toMatch(/PGPASSWORD=\S/);
    expect(WORKFLOW).toContain('::add-mask::');
    expect(WORKFLOW).toMatch(/Remove-Item -LiteralPath \$env:ACCUCUT_VALUES/);
  });
});

describe('the pinned programs (AC-8)', () => {
  const TOOLS = read('deploy/windows/tools.psd1');

  it('names WinSW 2.12.0, age and (stage 13 only) Node.js with a version, an address and a 64-character SHA-256 each', () => {
    expect(TOOLS).toMatch(/Version = '2\.12\.0'/);
    expect([...TOOLS.matchAll(/Sha256\s+= '([0-9a-f]{64})'/g)]).toHaveLength(3);
    expect([...TOOLS.matchAll(/Url\s+= 'https:\/\/(?:github\.com|nodejs\.org)\/[^']+'/g)]).toHaveLength(3);
    expect(TOOLS).toMatch(/Url\s+= 'https:\/\/nodejs\.org\/dist\/v22\.\d+\.\d+\/node-v22\.\d+\.\d+-x64\.msi'/);
    expect(TOOLS).toMatch(/releases\/download\/v2\.12\.0\/WinSW-x64\.exe/);
  });

  it('the workflow and the package script both refuse a download whose hash differs', () => {
    expect(WORKFLOW).toMatch(/does not match its pinned SHA-256/);
    expect(read('scripts/package-windows.ps1')).toMatch(/does not match its pinned SHA-256/);
  });
});

describe('the scripts (AC-1, AC-5)', () => {
  it('are for Windows PowerShell 5.1: no PowerShell 7 syntax', () => {
    for (const path of SCRIPTS) {
      const text = code(path);
      expect(text, `${path} uses the ternary operator`).not.toMatch(/\)\s*\?\s*[^\s]+\s*:\s*[^\s]+/);
      expect(text, `${path} uses && or ||`).not.toMatch(/\s&&\s|\s\|\|\s/);
      expect(text, `${path} uses ??`).not.toMatch(/\?\?/);
      expect(text, `${path} asks for PowerShell 7`).not.toMatch(/#requires -version 7/i);
    }
  });

  it('put no password on a command line: no -Password parameter (except the two cmdlets of Register-AccucutBackupTask, below), no secret in an argument list, no ConvertTo-SecureString -AsPlainText', () => {
    for (const path of SCRIPTS) {
      let text = code(path);
      if (path.endsWith('AccucutOps.psm1')) text = text.replace(functionBody(text, 'Register-AccucutBackupTask'), '');
      expect(text, `${path} has a -Password parameter`).not.toMatch(/-(?:Pg|Db)?Password\b(?!\w)/);
      expect(text, `${path} converts a plain text secret`).not.toMatch(/-AsPlainText/i);
      expect(text, `${path} writes a secret to the host`).not.toMatch(/Write-Host[^\n]*\$\w*(?:Password|Secret)\w*/);
    }
  });

  it('hand a secret to a child process only through its environment or its standard input', () => {
    const install = code('deploy/windows/install.ps1');
    expect(install).toMatch(/PGPASSWORD\s+= \$Connection\.Password/);
    expect(install).not.toMatch(/--password/i);
    const ops = code('deploy/windows/AccucutOps.psm1');
    expect(ops).toMatch(/EnvironmentVariables\[/);
    expect(ops).toMatch(/MIGRATE_DATABASE_URL\s+= \$MigrateDatabaseUrl/);
  });

  it('the password of AccucutBackup is made in memory and reaches only New-LocalUser (as a SecureString) and Register-ScheduledTask (in process): never a native program, a file or a log (ADR-015 Amendment 3 point 2)', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    const body = functionBody(ops, 'Register-AccucutBackupTask');
    expect(body).toContain('$password = New-AccucutComplexPassword -Length 32');
    expect(body.indexOf('Register-AccucutSecret -Value $password')).toBeGreaterThan(body.indexOf('New-AccucutComplexPassword'));
    expect(body).toContain('New-LocalUser -Name $script:BackupAccountName -Password $secure -PasswordNeverExpires -UserMayNotChangePassword -AccountNeverExpires');
    expect(body).toContain('-User "$($env:COMPUTERNAME)\\$($script:BackupAccountName)" -Password $password -RunLevel Limited');
    expect((body.match(/-Password\b/g) ?? []).length).toBe(2);
    expect(body).not.toMatch(/Invoke-AccucutNative|Write-AccucutLog|Write-Host|Out-File|Set-Content|WriteAllText|Add-LocalGroupMember/);
    expect(body).toContain('$password = $null');
    expect(body).toContain('$secure.Dispose()');
    expect(body).toContain('Remove-AccucutBackupAccount');
    // Nothing else in the module or the scripts makes a user, a task or a group member.
    expect((ops.match(/New-LocalUser/g) ?? []).length).toBe(1);
    expect((ops.match(/Register-ScheduledTask/g) ?? []).length).toBe(1);
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1', 'deploy/windows/backup.ps1', 'deploy/windows/clear-copies.ps1', 'deploy/windows/restore.ps1']) {
      expect(code(path), path).not.toMatch(/New-LocalUser|Register-ScheduledTask|Add-LocalGroupMember|ConvertTo-SecureString|net user|net1 user/i);
    }
  });

  it('create no service as LocalSystem: the account is a virtual account set with sc.exe and checked', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    expect(ops).toMatch(/'obj=', "NT SERVICE\\\$Name"/);
    expect(ops).toMatch(/Assert-AccucutServiceIdentity/);
    for (const name of ['AccucutApp', 'AccucutWorker']) {
      const xml = read(`deploy/windows/services/${name}.xml`).replace(/<!--[\s\S]*?-->/g, '');
      expect(xml).not.toMatch(/localsystem|serviceaccount|password/i);
      expect(xml).toContain('<depend>postgresql-x64-17</depend>');
      expect(xml).toContain('<delayedAutoStart>true</delayedAutoStart>');
      expect(xml).toMatch(/<onfailure action="restart" delay="10 sec"\/>\s*<onfailure action="restart" delay="30 sec"\/>\s*<onfailure action="restart" delay="60 sec"\/>/);
      expect(xml).toContain('<log mode="roll-by-time">');
    }
  });

  it('the trust block (ADR-015 Amendment 2) is one copy, byte for byte the same in install.ps1, update.ps1, backup.ps1 and clear-copies.ps1, and nowhere else', () => {
    const install = read('deploy/windows/install.ps1');
    const update = read('deploy/windows/update.ps1');
    const backup = read('deploy/windows/backup.ps1');
    const clear = read('deploy/windows/clear-copies.ps1');
    const restore = read('deploy/windows/restore.ps1');
    const pattern = /# >>> ACCUCUT TRUST BLOCK v1\n[\s\S]*?# <<< ACCUCUT TRUST BLOCK v1/;
    for (const text of [install, update, backup, clear, restore]) {
      expect((text.match(/# >>> ACCUCUT TRUST BLOCK v1/g) ?? []).length).toBe(1);
      expect((text.match(/# <<< ACCUCUT TRUST BLOCK v1/g) ?? []).length).toBe(1);
    }
    const block = install.match(pattern)?.[0] ?? '';
    expect(block.length).toBeGreaterThan(10_000);
    expect(update.match(pattern)?.[0]).toBe(block);
    expect(backup.match(pattern)?.[0]).toBe(block);
    expect(clear.match(pattern)?.[0]).toBe(block);
    expect(restore.match(pattern)?.[0]).toBe(block);
    // The block defines its 18 functions, and none of them is defined outside it (in a script or in the module).
    const names = [...block.matchAll(/^function ([\w-]+) \{$/gm)].map((match) => match[1] ?? '');
    expect(names).toHaveLength(19);
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1', 'deploy/windows/backup.ps1', 'deploy/windows/clear-copies.ps1', 'deploy/windows/restore.ps1', 'deploy/windows/AccucutOps.psm1']) {
      const outside = read(path).replace(pattern, '');
      for (const name of names) expect(outside, `${path} defines ${name} outside the block`).not.toContain(`function ${name}`);
    }
  });

  it('the module holds no trust, root, package or script-running function: it is loaded only after it was checked, so it cannot check itself', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    for (const gone of [
      'Assert-AccucutPathTrusted', 'Get-AccucutPathSecurity', 'Assert-AccucutFreshRoot', 'Assert-AccucutLockedInstallRoot', 'Assert-AccucutInstallTrusted', 'New-AccucutDirectorySecurity',
      'New-AccucutLockedDirectory', 'Set-AccucutDirectoryAcl', 'Expand-AccucutZip', 'Assert-AccucutSha256', 'Import-AccucutBootstrapModule', 'Assert-AccucutFolderTrusted',
      'Assert-AccucutParentNotSwappable', 'Assert-AccucutBootstrapFolder', 'Get-AccucutNonAdminWriters', 'Get-AccucutFolderOwnerSid',
    ]) {
      expect(ops, `the module still has ${gone}`).not.toContain(gone);
    }
    expect(ops).not.toMatch(/Import-Module|Start-Process|Invoke-Expression|powershell\.exe|ZipFile\]::/i);
    expect(ops).not.toMatch(/^\s*(?:&|\.)\s+[$'"(]/m);
  });

  it('install: the first half checks the zip, makes the locked root, unpacks the checked copy and runs the release copy, in that order, and never loads the module', () => {
    const install = code('deploy/windows/install.ps1');
    const first = functionBody(install, 'Invoke-AccucutInstallFirstHalf');
    const order = [
      'Test-AccucutScriptAdministrator',
      'Assert-AccucutTrustedRootShape -Root $Root',
      'Get-AccucutExpectedSha256 -ZipPath $ZipPath',
      'Get-AccucutTrustedSha256 -Path $ZipPath',
      'New-AccucutTrustedRoot -Root $Root',
      'Expand-AccucutTrustedPackage -Root $Root -ZipPath $ZipPath -Sha256 $expected',
      "Invoke-AccucutTrustedScript -Root $Root -Path ([System.IO.Path]::Combine($release, 'install.ps1'))",
    ];
    let position = -1;
    for (const marker of order) {
      const found = first.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    expect(first).toContain("@('-VerifiedRelease', $release)");
    expect(first).not.toMatch(/Import-|\.psm1|Invoke-Accucut(?!Trusted|InstallFirst)/);
    // On a failure the root that this run made is removed again, so the install can be run again.
    expect(first).toContain('Remove-AccucutTrustedTree -Path $Root -Within $Root -IncludeWithin');
  });

  it('install: the second half runs only as <Root>\\releases\\<tag>\\install.ps1, checks the folder chain, and only then loads the module (the only load)', () => {
    const install = code('deploy/windows/install.ps1');
    const second = functionBody(install, 'Invoke-AccucutInstallSecondHalf');
    const order = [
      'Test-AccucutScriptAdministrator',
      'Assert-AccucutSecondHalfLocation -Root $Root -VerifiedRelease $VerifiedRelease -ScriptPath $ScriptPath',
      'Assert-AccucutTrustedRootShape -Root $Root',
      'Test-AccucutInstallPresent -Root $Root',
      'Assert-AccucutTrustedPath -Path $release -Root $Root -ProtectedRoot',
      'Assert-AccucutTrustedNoLinks -Path $release',
      'Import-AccucutTrustedModule -Root $Root -Release $release',
      'Enter-AccucutDeployLock -Path (Get-AccucutPaths -Root $Root).DeployLock',
      'Invoke-AccucutInstall -Root $Root -Release $release -DeployLock $deployLock @InstallParameter',
    ];
    let position = -1;
    for (const marker of order) {
      const found = second.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    expect((install.match(/Import-AccucutTrustedModule -Root/g) ?? []).length).toBe(1);
    expect((install.match(/Microsoft\.PowerShell\.Core\\Import-Module/g) ?? []).length).toBe(1);
    // The entry point starts the first half, or (with -VerifiedRelease) the second half, with the script's own path; sourcing the file runs nothing.
    expect(install).toContain("if ($MyInvocation.InvocationName -ne '.') {");
    expect(install).toContain('Invoke-AccucutInstallSecondHalf -Root $Root -VerifiedRelease $VerifiedRelease -ScriptPath $PSCommandPath');
    // The install itself reads only from the release folder (no zip, no copy of a tree) and uses programs by their full path, checked, never through PATH.
    const body = functionBody(install, 'Invoke-AccucutInstall');
    expect(body).not.toContain('$ZipPath');
    expect(body).not.toContain('Copy-AccucutTree');
    expect(body).toContain("[System.IO.Path]::Combine($Release, '.env.example')");
    expect(body).toContain("[System.IO.Path]::Combine($Release, 'sql\\create-roles.psql')");
    for (const program of ['$nodeExe = Resolve-AccucutTrustedExecutable', '$psql = Resolve-AccucutTrustedExecutable', '$winsw = Resolve-AccucutTrustedExecutable']) expect(body).toContain(program);
    expect(install).not.toMatch(/Get-Command -Name (?:node|psql)/);
    expect(install).not.toMatch(/-FilePath ['"]?(?:node|psql|powershell)(?:\.exe)?['"]?(?:\s|$)/);
    expect(install).toContain("[System.IO.Path]::Combine($env:ProgramFiles, 'nodejs\\node.exe')");
  });

  it('the root is made in one call with its permissions, must not exist, and is checked exactly; only an administrator-owned, protected root is accepted', () => {
    const install = code('deploy/windows/install.ps1');
    const root = functionBody(install, 'New-AccucutTrustedRoot');
    expect(root).toContain('[System.IO.Directory]::CreateDirectory($Root, $security)');
    expect(root).toContain('$security.SetAccessRuleProtection($true, $false)');
    expect(root).toContain('$security.SetOwner($administrators)');
    expect(root).toContain('already exists');
    expect(root).toContain("never uses an existing one, empty or not");
    expect(root.indexOf('Assert-AccucutTrustedAbove -Path $driveRoot -DriveRoot')).toBeLessThan(root.indexOf('CreateDirectory($Root, $security)'));
    expect(root).toContain("$actual.Owner -eq 'S-1-5-32-544'");
    expect(root).toContain('$actual.Protected');
    expect(install).toContain("'^[A-Za-z]:\\\\[A-Za-z0-9_-]{1,32}$'");
    // No separate step sets the permissions of the root after it is made.
    expect(install).not.toMatch(/Set-Acl|SetAccessControl|icacls/i);
  });

  it('the zip is copied into the locked root, the COPY is checked with rule B and its SHA-256, and only the copy is unpacked; entries that leave the folder are refused', () => {
    const install = code('deploy/windows/install.ps1');
    const expand = functionBody(install, 'Expand-AccucutTrustedPackage');
    const order = [
      '[System.IO.FileMode]::CreateNew',
      'Assert-AccucutTrustedPath -Path $copy -Root $Root -ProtectedRoot',
      'Get-AccucutTrustedSha256 -Path $copy',
      'ZipFile]::OpenRead($copy)',
      'ExtractToFile($entry, $destination, $false)',
      '[System.IO.Directory]::Move($unpacked, $release)',
      'Assert-AccucutTrustedNoLinks -Path $release',
    ];
    let position = -1;
    for (const marker of order) {
      const found = expand.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    expect(expand).toContain('Refusing to unpack it');
    expect(expand).not.toContain('OpenRead($ZipPath');
    expect(functionBody(install, 'Get-AccucutTrustedSha256')).toContain('[System.IO.FileShare]::Read');
  });

  it('rules A and B, with the SIDs, the masks, the generic-rights mapping and the CREATOR OWNER exception, are in the block', () => {
    const block = read('deploy/windows/install.ps1').match(/# >>> ACCUCUT TRUST BLOCK v1\n[\s\S]*?# <<< ACCUCUT TRUST BLOCK v1/)?.[0] ?? '';
    for (const part of [
      "'S-1-5-32-544'", "'S-1-5-18'", "'S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464'", '0x1200A9', '0xD0040', '0xC0040', '0x1301BF',
      '268435456', '1073741824', '2147483648', '536870912', '0x1F01FF', '0x120116', '0x120089', '0x1200A0', "'S-1-3-0'", 'ReparsePoint', 'IsCallback', 'not understood',
    ]) {
      expect(block, part).toContain(part);
    }
    // The block itself uses no cmdlet that a loaded module could shadow (see also Trust.Tests.ps1, which checks this on the syntax tree).
    const commands = [...block.matchAll(/\b(Get-ChildItem|Get-Content|Set-Content|Get-Acl|Set-Acl|Test-Path|Join-Path|Split-Path|Remove-Item|New-Item|Copy-Item|Move-Item|Start-Process|Invoke-Expression|Write-Host|Get-Command)\b/g)].map((match) => match[1]);
    expect(commands).toEqual([]);
  });

  it('old trust helpers and ad-hoc checks are gone from every script and from the module', () => {
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1', 'deploy/windows/AccucutOps.psm1']) {
      const text = code(path);
      for (const gone of ['Assert-AccucutPathTrusted', 'Get-AccucutPathSecurity', 'Assert-AccucutInstallTrusted', 'Initialize-AccucutVerifiedRelease', 'Start-AccucutInstall', 'Import-AccucutVerifiedModule', 'Assert-AccucutUpdateRunsFromInstall']) {
        expect(text, `${path} still has ${gone}`).not.toContain(gone);
      }
    }
  });

  it('every script in deploy/windows that loads or runs code carries the identical trust block; every other script has no load site (Amendment 2.1, test 3)', () => {
    const pattern = /# >>> ACCUCUT TRUST BLOCK v1\n[\s\S]*?# <<< ACCUCUT TRUST BLOCK v1/;
    const reference = read('deploy/windows/install.ps1').match(pattern)?.[0] ?? '';
    const files = readdirSync(fileURLToPath(new URL('../../deploy/windows', import.meta.url))).filter((name) => /\.(ps1|psm1)$/.test(name));
    expect(files).toEqual(expect.arrayContaining(['install.ps1', 'update.ps1', 'backup.ps1', 'clear-copies.ps1', 'restore.ps1', 'AccucutOps.psm1']));
    expect(files).not.toContain('clean-logs.ps1');
    for (const name of files) {
      const source = code('deploy/windows/' + name);
      const loads = /Import-Module|Import-AccucutTrustedModule|Invoke-AccucutTrustedScript|Start-Process|Invoke-Expression|Process\]::Start|^\s*(?:&|\.)\s+[$'"(]/m.test(source);
      const text = read('deploy/windows/' + name);
      if (loads) expect(text.match(pattern)?.[0], name + ' loads or runs code, so it carries the block').toBe(reference);
      else expect(text, name + ' has no load site and needs no block').not.toContain('ACCUCUT TRUST BLOCK');
    }
  });

  it('the worker prunes the logs: there is no clean-logs.ps1, no scheduled task, no LOCAL SERVICE entry, and exactly the four entries of Amendment 2.1', () => {
    expect(() => readFileSync(fileURLToPath(new URL('../../deploy/windows/clean-logs.ps1', import.meta.url)))).toThrow();
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1', 'deploy/windows/backup.ps1', 'deploy/windows/clear-copies.ps1', 'deploy/windows/restore.ps1', 'deploy/windows/ci/assert-install.ps1', 'scripts/package-windows.ps1']) {
      const source = code(path);
      expect(source, path + ' registers a task or names clean-logs').not.toMatch(/Register-ScheduledTask|New-ScheduledTask|schtasks|clean-logs/);
      if (path !== 'deploy/windows/ci/assert-install.ps1') expect(source, path + ' names a shared account').not.toMatch(/S-1-5-19|LOCAL SERVICE/);
    }
    // The module registers one task only: the weekly backup (Amendment 3), inside Register-AccucutBackupTask, and names no shared account.
    const moduleCode = code('deploy/windows/AccucutOps.psm1');
    expect(moduleCode).not.toMatch(/schtasks|clean-logs|S-1-5-19|LOCAL SERVICE|NETWORK SERVICE|S-1-5-20/);
    expect(functionBody(moduleCode, 'Register-AccucutBackupTask')).toContain('Register-ScheduledTask -TaskName $script:BackupTaskName');
    expect((moduleCode.match(/Register-ScheduledTask/g) ?? []).length).toBe(1);
    // The only entries: Administrators and SYSTEM (made with the root), then Read and execute on the root and Modify on logs for the two service SIDs.
    const grant = functionBody(code('deploy/windows/AccucutOps.psm1'), 'Grant-AccucutInstallFolderAccess');
    expect(grant).toContain('Grant-AccucutFolderAccess -Path $Paths.Root -Account $account -Rights ReadAndExecute');
    expect(grant).toContain('Grant-AccucutFolderAccess -Path $Paths.Logs -Account $account -Rights Modify');
    expect((grant.match(/Grant-AccucutFolderAccess/g) ?? []).length).toBe(2);
    expect(code('deploy/windows/install.ps1')).toContain('Grant-AccucutInstallFolderAccess -Paths $paths -ServiceSid $accounts');
    expect((code('deploy/windows/install.ps1').match(/Grant-AccucutFolderAccess/g) ?? []).length).toBe(0);
    // update.ps1 lets the two service accounts write in logs when it checks it (rule B, -Writer), and nobody else.
    expect(code('deploy/windows/update.ps1')).toMatch(/Combine\(\$Root, 'logs'\)\) -Root \$Root -ProtectedRoot -Writer @\(\(Get-AccucutUpdateServiceSid -Name 'AccucutApp'\), \(Get-AccucutUpdateServiceSid -Name 'AccucutWorker'\)\)/);
    // assert-install.ps1 checks the exact entries and that no task exists.
    const assertInstall = code('deploy/windows/ci/assert-install.ps1');
    for (const part of ['Get-AceList', '0x1F01FF|False|3|Allow', '0x1200A9|False|3|Allow', '0x1301BF|False|3|Allow', "'S-1-5-19', 'S-1-5-20', 'S-1-5-11', 'S-1-5-32-545', 'S-1-1-0'", "Get-ScheduledTask -TaskName 'Accucut log cleanup'"]) {
      expect(assertInstall, part).toContain(part);
    }
    // The install tells the worker which folder to prune, as an absolute path with forward slashes, and the worker runs the job.
    expect(code('deploy/windows/install.ps1')).toContain("\"LOG_DIRECTORY=$($paths.Logs.Replace('\\', '/'))\"");
    const worker = read('src/worker/main.ts');
    expect(worker).toContain("import { scheduleLogPrune } from '../server/jobs/log-prune';");
    expect(worker).toContain('scheduleLogPrune(process.env.LOG_DIRECTORY, log)');
    const job = read('src/server/jobs/log-prune.ts');
    expect(job).toContain("export const LOG_PRUNE_CRON = '30 3 * * *';");
    expect(job).toContain("export const LOG_PRUNE_TIMEZONE = 'Asia/Kolkata';");
    const jobCode = job
      .split('\n')
      .filter((line) => !/^\s*(\/\*|\*|\/\/)/.test(line))
      .join('\n');
    expect(jobCode).not.toMatch(/job_runs|jobRuns|readFile|createReadStream/);
  });

  it('install and update logs are new files with unpredictable names, created with CreateNew and held open; nothing appends to a log (review SQR-03)', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    expect(ops).not.toMatch(/Add-Content|Out-File|Set-Content/);
    const log = functionBody(ops, 'Write-AccucutLog');
    expect(log).toContain('[System.IO.FileMode]::CreateNew');
    expect(log).toContain('[System.IO.FileShare]::Read');
    expect(log).toContain('already exists');
    expect(functionBody(ops, 'New-AccucutLogFileName')).toContain('[guid]::NewGuid()');
    expect(code('deploy/windows/install.ps1')).toContain("(New-AccucutLogFileName -Prefix 'install')");
    expect(code('deploy/windows/update.ps1')).toContain("(New-AccucutLogFileName -Prefix 'update')");
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1']) expect(code(path)).not.toMatch(/Add-Content|Out-File|\.log"/);
    // The root is removed only after the open log was closed and copied.
    const remove = functionBody(code('deploy/windows/install.ps1'), 'Remove-AccucutInstallRoot');
    expect(remove.indexOf('Close-AccucutLog')).toBeGreaterThan(0);
    expect(remove.indexOf('Close-AccucutLog')).toBeLessThan(remove.indexOf('[System.IO.File]::Copy($LogFile'));
    expect(remove.indexOf('[System.IO.File]::Copy($LogFile')).toBeLessThan(remove.indexOf('Remove-AccucutTrustedTree'));
  });

  it('update: every step from the junction switch to the health check is inside the rollback, which has its own try for each step and ends in "Call your IT person" (review SQR-02, SQR-09)', () => {
    const update = code('deploy/windows/update.ps1');
    const body = functionBody(update, 'Invoke-AccucutUpdate');
    const order = [
      '$exeSnapshot[$name] = [System.IO.File]::ReadAllBytes(',
      'Stop-AccucutServices',
      '$healthy = $false',
      'try {\n        Set-AccucutCurrentRelease -Paths $paths -Tag $newTag',
      'Initialize-AccucutServiceFiles',
      'Resolve-AccucutTrustedExecutable -Path ([System.IO.Path]::Combine($paths.Services, "$name.exe"))',
      'Update-AccucutServiceProgram -Paths $paths -Name @($changed)',
      '$healthy = Start-AccucutServicesAndCheck',
      'catch {\n        Invoke-AccucutRollback',
      'if (-not $healthy) {\n        Invoke-AccucutRollback',
      'Remove-AccucutOldReleases',
    ];
    let position = -1;
    for (const marker of order) {
      const found = body.indexOf(marker, position + 1);
      expect(found, marker + ' is missing or out of order').toBeGreaterThan(position);
      position = found;
    }
    const rollback = functionBody(update, 'Invoke-AccucutRollback');
    expect((rollback.match(/^\s*try \{/gm) ?? []).length).toBeGreaterThanOrEqual(4);
    for (const step of ['Stop-AccucutServices', 'Set-AccucutCurrentRelease -Paths $Paths -Tag $OldTag', 'Restore-AccucutServiceFiles -Paths $Paths -Snapshot $Snapshot -ExeSnapshot $ExeSnapshot', 'Start-AccucutServicesAndCheck']) {
      expect(rollback, step).toContain(step);
    }
    expect(rollback).toContain('Call your IT person');
    expect(rollback.trimEnd().endsWith('}')).toBe(true);
    // The WinSW programs are restored byte for byte, and each is trust-checked before the refresh.
    const restore = functionBody(update, 'Restore-AccucutServiceFiles');
    expect(restore.indexOf('WriteAllBytes($exe')).toBeGreaterThan(0);
    expect(restore.indexOf('Resolve-AccucutTrustedExecutable -Path $exe')).toBeGreaterThan(restore.indexOf('WriteAllBytes($exe'));
    expect(restore.indexOf('Update-AccucutServiceProgram')).toBeGreaterThan(restore.indexOf('Resolve-AccucutTrustedExecutable -Path $exe'));
  });

  it('the security of a path is read as attributes, descriptor, attributes again, and a difference is refused; Get-Item is used in one place (Amendment 2.1)', () => {
    const install = code('deploy/windows/install.ps1');
    const security = functionBody(install, 'Get-AccucutTrustSecurity');
    expect((security.match(/Get-AccucutTrustAttributes -Path \$Path/g) ?? []).length).toBe(2);
    expect(security.indexOf('Get-AccucutTrustAttributes')).toBeLessThan(security.indexOf('GetAccessControl'));
    expect(security.indexOf('GetAccessControl')).toBeLessThan(security.lastIndexOf('Get-AccucutTrustAttributes'));
    expect(security).toContain('changed while its permissions were being read');
    expect(functionBody(install, 'Get-AccucutTrustAttributes')).toContain('[System.IO.File]::GetAttributes($Path)');
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1']) {
      const text = code(path);
      expect((text.match(/Get-Item\b/g) ?? []).length).toBe(1);
      expect(functionBody(text, 'Get-AccucutTrustedCurrent')).toContain('Microsoft.PowerShell.Management\\Get-Item -LiteralPath $current -Force');
    }
  });

  it('the second half of the install refuses an existing install and never removes one; programs are checked before each run (review SQR-05, SQR-06)', () => {
    const install = code('deploy/windows/install.ps1');
    const present = functionBody(install, 'Test-AccucutInstallPresent');
    expect(present).toContain("[System.IO.Path]::Combine($Root, 'config')");
    expect(present).toContain('install-state.json');
    const body = functionBody(install, 'Invoke-AccucutInstall');
    // node, psql and WinSW are resolved (trust-checked) in the text before the first call that runs them.
    expect(body.indexOf('$nodeExe = Resolve-AccucutTrustedExecutable')).toBeLessThan(body.indexOf('Invoke-AccucutNative -FilePath $nodeExe'));
    expect(body.indexOf('$psql = Resolve-AccucutTrustedExecutable')).toBeLessThan(body.indexOf('Invoke-AccucutNative -FilePath $psql'));
    expect(body.indexOf('$winsw = Resolve-AccucutTrustedExecutable')).toBeLessThan(body.indexOf('Invoke-AccucutNative -FilePath $winsw'));
    expect(body.indexOf('$nodeExe = Resolve-AccucutTrustedExecutable')).toBeLessThan(body.indexOf('Invoke-AccucutMigration'));
    const update = code('deploy/windows/update.ps1');
    const updateBody = functionBody(update, 'Invoke-AccucutUpdate');
    expect(updateBody.indexOf('$nodeExe = Resolve-AccucutTrustedExecutable')).toBeLessThan(updateBody.indexOf('Invoke-AccucutMigration'));
    expect(functionBody(update, 'Update-AccucutServiceProgram').indexOf('Resolve-AccucutTrustedExecutable')).toBeLessThan(functionBody(update, 'Update-AccucutServiceProgram').indexOf('Invoke-AccucutNative -FilePath $winsw'));
  });

  it('both READMEs: unpack into an administrator-only folder (never under C:\\), and every install or update command shows -Sha256 (review SQR-04, R-T1)', () => {
    for (const path of ['README.md', 'deploy/windows/README.md']) {
      const text = read(path);
      expect(text, path + ' tells IT to unpack under C:\\').not.toMatch(/C:\\accucut-pkg/i);
      const commands = text.split('\n').filter((line) => /(?:^|[\s\x60])\.\\(?:install|update)\.ps1 /.test(line) || /^\s*\x60?\.\\(?:install|update)\.ps1/.test(line));
      expect(commands.length, path + ' shows no install or update command').toBeGreaterThan(0);
      for (const line of commands) expect(line, path + ': ' + line).toContain('-Sha256');
    }
    expect(read('README.md')).toContain('C:\\Program Files\\accucut-pkg');
    expect(read('deploy/windows/README.md')).toContain('C:\\Program Files\\accucut-pkg');
  });

  it('settings files: locked before they are filled', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    expect(ops.indexOf('WriteAllBytes($Path')).toBeLessThan(ops.indexOf('Set-AccucutFileAcl -Path $Path'));
    expect(ops.indexOf('Set-AccucutFileAcl -Path $Path')).toBeLessThan(ops.indexOf('WriteAllText($Path'));
  });

  it('update: runs only as the installed update.ps1, checks the whole chain before the module is loaded, takes the backup before it stops anything, and rolls the junction back on a failed health check', () => {
    const update = code('deploy/windows/update.ps1');
    const environment = functionBody(update, 'Import-AccucutUpdateEnvironment');
    const checks = [
      'Test-AccucutScriptAdministrator',
      'Assert-AccucutTrustedRootShape -Root $Root',
      'Get-AccucutTrustedCurrent -Root $Root',
      "'current\\update.ps1'",
      'Assert-AccucutTrustedPath -Path $old -Root $Root -ProtectedRoot',
      "Assert-AccucutTrustedPath -Path ([System.IO.Path]::Combine($old, 'AccucutOps.psm1')) -Root $Root -ProtectedRoot",
      "Assert-AccucutTrustedPath -Path ([System.IO.Path]::Combine($Root, 'config'))",
      "Assert-AccucutTrustedPath -Path ([System.IO.Path]::Combine($Root, 'services'))",
      "Assert-AccucutTrustedPath -Path ([System.IO.Path]::Combine($Root, 'logs'))",
      'Assert-AccucutTrustedNoLinks -Path $old',
      'Import-AccucutTrustedModule -Root $Root -Release $old',
    ];
    let position = -1;
    for (const marker of checks) {
      const found = environment.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    expect((update.match(/Import-AccucutTrustedModule -Root/g) ?? []).length).toBe(1);
    expect(update.indexOf('$oldRelease = Import-AccucutUpdateEnvironment')).toBeLessThan(update.indexOf('Invoke-AccucutLockedUpdate -ZipPath $ZipPath'));
    expect(update).toContain("if ($MyInvocation.InvocationName -ne '.') {");

    const body = functionBody(update, 'Invoke-AccucutUpdate');
    const order = [
      'Get-AccucutTrustedSha256 -Path $ZipPath',
      'Invoke-AccucutReleaseBackup -Root $Root -OldRelease $OldRelease',
      'Expand-AccucutTrustedPackage -Root $Root -ZipPath $ZipPath -Sha256 $expected -RefuseTag $oldTag -ReplaceExisting',
      'Stop-AccucutServices',
      'Assert-AccucutTrustedPath -Path $target -Root $Root -ProtectedRoot',
      'Assert-AccucutTrustedNoLinks -Path $target',
      '$nodeExe = Resolve-AccucutTrustedExecutable',
      'Invoke-AccucutMigration -ReleaseDirectory $target',
      'Set-AccucutCurrentRelease -Paths $paths -Tag $newTag',
      '[void](Resolve-AccucutTrustedExecutable -Path ([System.IO.Path]::Combine($paths.Services, "$name.exe")))',
      'Start-AccucutServicesAndCheck',
    ];
    let place = -1;
    for (const marker of order) {
      const found = body.indexOf(marker, place + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(place);
      place = found;
    }
    expect(body).toContain('Call your IT person');
    expect(body).toMatch(/Remove-AccucutOldReleases -Paths \$paths -Keep @\(\$newTag, \$oldTag\)/);
    expect(body).not.toContain('Copy-Item');
    // The new release's scripts are never run by an update; the backup script is the running release's own, through the checked wrapper.
    expect(update).not.toMatch(/Invoke-AccucutTrustedScript -Root \$Root -Path \$target/);
    expect(functionBody(update, 'Invoke-AccucutReleaseBackup')).toContain('Invoke-AccucutTrustedScript -Root $Root -Path $script');
  });

  it('install, update and restore take the one deploy lock after the module is loaded and before they change anything, and let it go in a finally block; the trust block does not know it (DEF-163)', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    // The lock is a file in the install root, <Root>\deploy.lock, opened with no sharing and deleted on close; there is no named mutex (a local account could create one first).
    expect(functionBody(ops, 'Get-AccucutPaths')).toContain("DeployLock     = Join-Path $Root 'deploy.lock'");
    expect(ops).not.toMatch(/Mutex|Global\\AccucutDeploy/);
    const enter = functionBody(ops, 'Enter-AccucutDeployLock');
    // No sharing, but inheritable: node and the schema engine keep the lock until they exit, even if PowerShell is killed. Own protected entries: Administrators and SYSTEM only.
    expect(enter).toContain("[System.IO.FileShare]'None, Inheritable'");
    expect(enter).toContain("@('S-1-5-32-544', 'S-1-5-18')");
    expect(enter).not.toContain('GetCurrent()');
    expect(enter).toContain('SetAccessRuleProtection($true, $false)');
    expect(enter).toContain('[System.IO.FileOptions]::DeleteOnClose');
    expect(enter).toContain('-2147024864');
    expect(enter).not.toContain('FileShare]::Delete');
    expect(enter).toContain('Another install, update or restore is running. Wait for it to finish. Nothing was changed.');
    expect(ops).toMatch(/Export-ModuleMember[\s\S]*'Enter-AccucutDeployLock'[\s\S]*'Exit-AccucutDeployLock'/);

    const callers = [
      {
        file: 'deploy/windows/install.ps1',
        name: 'Invoke-AccucutInstallSecondHalf',
        order: ['Import-AccucutTrustedModule -Root $Root -Release $release', 'Enter-AccucutDeployLock', 'try {', 'Invoke-AccucutInstall -Root $Root', 'finally {', 'Exit-AccucutDeployLock'],
      },
      {
        file: 'deploy/windows/update.ps1',
        name: 'Invoke-AccucutLockedUpdate',
        order: ['Enter-AccucutDeployLock', 'try {', 'Invoke-AccucutUpdate -ZipPath', 'finally {', 'Exit-AccucutDeployLock'],
      },
      {
        file: 'deploy/windows/restore.ps1',
        name: 'Invoke-AccucutRestoreScript',
        order: ['Import-AccucutTrustedModule -Root $root -Release $release', 'Get-AccucutPaths -Root $root', 'Enter-AccucutDeployLock -Path $paths.DeployLock', 'try {', 'Invoke-AccucutRestore -Paths', 'finally {', 'Exit-AccucutDeployLock'],
      },
    ];
    for (const { file, name, order } of callers) {
      const body = functionBody(code(file), name);
      let place = -1;
      for (const marker of order) {
        const found = body.indexOf(marker, place + 1);
        expect(found, file + ': ' + marker + ' is missing or out of order').toBeGreaterThan(place);
        place = found;
      }
      const block = read(file).match(/# >>> ACCUCUT TRUST BLOCK v1\n[\s\S]*?# <<< ACCUCUT TRUST BLOCK v1/)?.[0] ?? '';
      expect(block, file + ' has no trust block to check').not.toBe('');
      expect(block, file + ': the lock stays outside the byte-identical trust block').not.toMatch(/DeployLock|Mutex|deploy\.lock/);
    }
    // The update's script body runs the locked wrapper, never the update itself.
    const update = code('deploy/windows/update.ps1');
    expect(update.slice(update.indexOf("if ($MyInvocation.InvocationName -ne '.')"))).not.toMatch(/Invoke-AccucutUpdate\b/);
  });
});

describe('the repository after this story (AC-10)', () => {
  it('has no Dockerfile and no production Compose file; the development database file stays', () => {
    const tracked = read('compose.dev.yml');
    expect(tracked).toContain('Local development database only');
    expect(tracked).toContain('/opt/accucut/db/create-roles.psql');
    for (const missing of ['Dockerfile', 'docker-compose.yml', 'compose.yml', 'compose.prod.yml']) {
      expect(() => readFileSync(fileURLToPath(new URL(`../../${missing}`, import.meta.url)))).toThrow();
    }
  });

  it('keeps one SQL source of the three roles, which the development database and the Windows install both read', () => {
    expect(read('deploy/db/create-roles.psql')).toContain('CREATE ROLE accucut_owner LOGIN PASSWORD');
    expect(read('deploy/db/create-roles.psql')).toContain('GRANT pg_read_all_data TO accucut_backup;');
    expect(read('docker/postgres-init/01-create-roles.sh')).toContain('--file "$roles_sql"');
    expect(read('deploy/windows/install.ps1')).toContain("sql\\create-roles.psql");
    expect(read('scripts/package-windows.ps1')).toContain('deploy\\db\\create-roles.psql');
  });
});

describe('STORY-10.05: the weekly backup, the watch and the clear on Windows (ADR-015 Amendment 3), static guards', () => {
  it('the package carries backup.ps1 and clear-copies.ps1 next to install.ps1 and update.ps1', () => {
    const pack = read('scripts/package-windows.ps1');
    expect(pack).toContain("'install.ps1', 'update.ps1', 'backup.ps1', 'clear-copies.ps1', 'restore.ps1', 'AccucutOps.psm1'");
  });

  it('install: the backup account and task come first, then the entries that name the account, then the services; the first backup runs after the state file is written; the password is never logged', () => {
    const install = code('deploy/windows/install.ps1');
    const body = functionBody(install, 'Invoke-AccucutInstall');
    const order = [
      '$powershellExe = Resolve-AccucutTrustedExecutable',
      '[void](Register-AccucutEventSource)',
      '$backupSid = Register-AccucutBackupTask -Paths $paths -PowerShellPath $powershellExe',
      '$created.BackupAccount = $true',
      'Grant-AccucutBackupRootAccess -Paths $paths -BackupSid $backupSid',
      'New-AccucutBackupFolder -Path $paths.Backups -BackupSid $backupSid',
      'Write-AccucutBackupConfig -Paths $paths -BackupSid $backupSid -BackupPassword $settings.BackupPassword',
      '[void](Initialize-AccucutServiceFiles',
      'Grant-AccucutInstallFolderAccess -Paths $paths -ServiceSid $accounts',
      'Start-AccucutServices',
      '[System.IO.File]::WriteAllText($paths.StateFile',
      'Invoke-AccucutFirstBackup -PsqlPath $psql -Connection $connection -LogFile $logFile',
    ];
    let position = -1;
    for (const marker of order) {
      const found = body.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    // The role's password: invented once, given to the role SQL through the environment and to the settings writer, and to nothing that logs or runs a program.
    expect(body).toContain('DB_BACKUP_PASSWORD = $settings.BackupPassword');
    for (const line of body.split('\n').filter((entry) => /Write-AccucutLog|Write-Host|Invoke-AccucutNative|Set-Content|Out-File/.test(entry))) {
      expect(line, line).not.toMatch(/BackupPassword|backupPassword/);
    }
    // The first backup waits for the task for at most 5 minutes, and says what to do when the batch-logon right is missing.
    const first = functionBody(install, 'Invoke-AccucutFirstBackup');
    expect(first).toContain('Wait-AccucutBackupTask -TimeoutSeconds 300');
    expect(first).toContain("Windows refused the logon of AccucutBackup ('Log on as a batch job'; Security log event 4625, status 0xC000015B)");
    expect(first).toContain("Start-ScheduledTask 'Accucut weekly backup'");
    expect(first).toContain('Test-AccucutLogonTypeFailure -TaskResult $result');
    expect(first).toContain("result->>'status' = 'ok'");
    // A failure that happens before the services are registered removes the account and the task too, and only when this run made them.
    expect(body).toContain('if ($created.BackupAccount) {');
    expect(body.indexOf('Remove-AccucutBackupAccount')).toBeGreaterThan(body.indexOf('INSTALL FAILED'));
    // The recipient is a public key, from the values file or a question; it never goes to .env.
    const settings = functionBody(install, 'Get-AccucutInstallSettings');
    expect(settings).toContain("-Name 'BACKUP_AGE_RECIPIENT'");
    expect(settings).toContain("'^age1[0-9a-z]{58}$'");
    expect(settings).not.toContain("$values['BACKUP_AGE_RECIPIENT']");
    // .env tells the worker which drive roots to measure (forward slashes, like LOG_DIRECTORY).
    expect(body).toContain('"BACKUP_VOLUME=$backupVolume"');
    expect(body).toContain('"PG_DATA_VOLUME=$dataVolume"');
  });

  it('backup.ps1 and clear-copies.ps1: no parameter that moves the root, the folder or a program; checks before work; every program by full path; exit code 1 on any failure', () => {
    for (const name of ['backup.ps1', 'clear-copies.ps1']) {
      const text = code(`deploy/windows/${name}`);
      const source = read(`deploy/windows/${name}`);
      expect(text, name).not.toMatch(/Read-Host|Add-Content|Out-File|Set-Content|PGPASSWORD|AGE-SECRET-KEY|Start-Process|Invoke-Expression/);
      expect(text, name).toContain("if ($MyInvocation.InvocationName -ne '.') {");
      expect(text, name).toContain('exit 0');
      expect(text, name).toContain('exit 1');
      expect(text, name).toContain('Hide-AccucutSecrets');
      // Everything that is run comes through Resolve-AccucutTrustedExecutable; nothing is looked up through PATH.
      expect(text, name).not.toMatch(/Get-Command -Name (?!Hide-AccucutSecrets)/);
      expect(text, name).not.toMatch(/-FilePath|Process\]::Start\(\$[a-z]*Info/);
      expect(source.match(/^\[CmdletBinding\(\)\]\r?\nparam\(([\s\S]*?)\r?\n\)/m)?.[1] ?? '').toBe(name === 'backup.ps1' ? "\n    [ValidateSet('weekly', 'release')][string]$Reason = 'weekly'" : '');
    }
    const backup = functionBody(code('deploy/windows/backup.ps1'), 'Invoke-AccucutBackupScript');
    expect((backup.match(/Resolve-AccucutTrustedExecutable/g) ?? []).length).toBe(3);
    expect(backup).toContain("[System.IO.Path]::Combine($release, 'bin\\age.exe')");
    // One Application event per run (ADR-015 Amendment 3.1 point 5), never a log file: AccucutBackup has no right on logs.
    expect(backup).toContain("Write-AccucutBackupEvent -EntryType Information -EventId 1000");
    expect(backup).toContain('Write-AccucutBackupEvent -EntryType Error -EventId $eventId');
    expect(code('deploy/windows/backup.ps1')).toContain("[System.Diagnostics.EventLog]::WriteEntry('Accucut', $text,");
    expect(backup).toContain("[System.IO.Path]::Combine($settings.PgBinDirectory, 'pg_dump.exe')");
    expect(backup).toContain("[System.IO.Path]::Combine($settings.PgBinDirectory, 'psql.exe')");
    const folder = functionBody(code('deploy/windows/backup.ps1'), 'Assert-AccucutBackupFolderTrusted');
    expect(folder).toContain('Assert-AccucutTrustedPath -Path $Directory -Root $Root -ProtectedRoot -Writer $writers');
    expect(folder).toContain("'S-1-5-32-544'");
    expect(folder).toContain('$security.Protected');
  });

  it('the backup run writes only with CreateNew, deletes only through the proving functions, and keeps secrets off command lines and out of logs', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    // (code() drops comment lines, so the region starts at its first constant.)
    const region = ops.slice(ops.indexOf('$script:BackupAccountName ='));
    expect(region).not.toMatch(/PGPASSWORD|--password|AGE-SECRET-KEY|Out-File|Add-Content|Set-Content|Remove-Item|Directory\]::Delete|-Recurse|Get-ChildItem|Start-Process/);
    expect(region).not.toMatch(/FileName = .*cmd/);
    expect(region).toContain("'PGPASSFILE'");
    expect(region).toMatch(/KeepFreeFraction = 0\.20/);
    expect(region).toMatch(/BackupKeepNewest = 4/);
    expect(region).toMatch(/BackupRetentionYears = 2/);
    expect(region).toContain("'^accucut-(\\d{8})-(\\d{6})-(weekly|release)\\.age$'");
    // The program that is run for the dump and the encryption is started with redirected streams and both exit codes are read.
    const pipe = functionBody(region, 'Invoke-AccucutBackupPipe');
    expect(pipe).toContain('$dumpCode = $dump.ExitCode');
    expect(pipe).toContain('$ageCode = $age.ExitCode');
    expect(pipe).toContain('[System.IO.FileMode]::CreateNew');
    expect(pipe).toContain('BaseStream');
    expect(pipe).toContain('$source.CopyTo($sink)');
    expect(pipe).toContain('$script:AgeHeader');
    expect(pipe).not.toMatch(/FileName\s*=.*cmd/i);
    expect(pipe).not.toMatch(/\|\s*Out-|Get-Content|ConvertTo-Json|Write-Output/);
    // job_runs: INSERT only, as accucut_backup, values quoted by psql.
    const row = functionBody(region, 'Add-AccucutJobRun');
    expect(row).toContain("INSERT INTO job_runs (job, started_at, finished_at, result) VALUES (:'job', :'started'::timestamptz, :'finished'::timestamptz, :'result'::jsonb);");
    expect(row).not.toMatch(/UPDATE|DELETE|SELECT/);
    expect(row).toContain('$script:BackupDatabaseRole');
  });

  it('stage 13 makes a throwaway age key, gives the install the public half, asserts the backup and exercises it on the real install, and deletes the private key', () => {
    expect(WORKFLOW).toContain('Make a throwaway age key pair for the backups of this run');
    expect(WORKFLOW).toContain('age-keygen.exe');
    expect(WORKFLOW).toContain('"BACKUP_AGE_RECIPIENT=$($env:ACCUCUT_AGE_PUBLIC)"');
    expect(WORKFLOW).toContain("Write-Host \"::add-mask::$($line.Trim())\"");
    expect(WORKFLOW).toContain('Exercise backup.ps1 and clear-copies.ps1 on the real install');
    expect(WORKFLOW).toContain('exercise-backup.ps1 -ValuesFile $env:ACCUCUT_VALUES -MarkerFile $marker');
    expect(WORKFLOW).toContain('Remove-Item -LiteralPath $env:ACCUCUT_AGE_KEY -Force');
    // The key is made before the PostgreSQL step that writes the values file, and the exercise runs after the install is asserted and before the update.
    const order = ['Make a throwaway age key pair', 'Start PostgreSQL 17 and change its administrator password', 'Install from the unpacked zip', 'Assert the install', 'Exercise backup.ps1 and clear-copies.ps1', 'Update to the second release'];
    let position = -1;
    for (const marker of order) {
      const found = WORKFLOW.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    // Every assert-install call gets the key file, and the updates run with the real release backup (no -NoBackup).
    const calls = [...WORKFLOW.matchAll(/assert-install\.ps1 [^\n]*/g)].map((match) => match[0]);
    expect(calls.length).toBeGreaterThanOrEqual(5);
    for (const call of calls) expect(call).toContain('-AgeKeyFile $env:ACCUCUT_AGE_KEY');
    expect(WORKFLOW).not.toContain('-NoBackup');
    // No private key or password is written into the workflow.
    expect(WORKFLOW).not.toMatch(/AGE-SECRET-KEY-1[A-Z0-9]{20,}/);
    // The change is limited to this workflow: the required check is untouched.
    expect(CI).toMatch(/needs: \[verify, e2e\]/);
  });

  it('age is started with a console input encoding that has no preamble, and the encoding is put back (a UTF-8 console put EF BB BF in front of an administrator\'s release dump)', () => {
    const pipe = functionBody(code('deploy/windows/AccucutOps.psm1'), 'Invoke-AccucutBackupPipe');
    const swap = pipe.indexOf('[System.Console]::InputEncoding = [System.Text.Encoding]::GetEncoding(437)');
    expect(swap).toBeGreaterThan(0);
    expect(pipe.indexOf('[void]$age.Start()')).toBeGreaterThan(swap);
    expect(pipe.indexOf('[System.Console]::InputEncoding = $consoleInput')).toBeGreaterThan(pipe.indexOf('[void]$age.Start()'));
    // The dump only ever goes through the streams: no writer of age's standard input is used.
    expect(pipe).not.toMatch(/StandardInput\.(Write|WriteLine|Flush)\b/);
    expect(pipe).toContain('$age.StandardInput.BaseStream');
  });

  it('a list of copies is always read as an array in the stage 13 scripts: one copy must not turn into a single object that has no Count (StrictMode)', () => {
    for (const name of ['exercise-backup.ps1', 'assert-install.ps1', 'assert-removal.ps1']) {
      const text = code('deploy/windows/ci/' + name);
      expect(text, name + ': a copy list is assigned without @()').not.toMatch(/^\s*\$\w+\s*=\s*(Get-Copies|Get-AccucutBackupCopy)\b/m);
      expect(text, name + ': .Count of a bare pipeline result').not.toMatch(/(?<!@)\(\s*(Get-Copies|Get-AccucutBackupCopy)\b[^)]*\)\.Count/);
    }
  });

  it('every psql and pg_dump the backup runs sees only PGPASSFILE of the PostgreSQL settings: inherited PG* variables are cleared first (stage 13: PGPASSWORD of the runner image)', () => {
    const ops = code('deploy/windows/AccucutOps.psm1');
    for (const name of ['Add-AccucutJobRun', 'Get-AccucutDatabaseInfo']) {
      expect(functionBody(ops, name), name).toMatch(/PGPASSFILE = \$PassFile[^\n]*-ClearPgEnvironment/);
    }
    const pipe = functionBody(ops, 'Invoke-AccucutBackupPipe');
    expect(pipe.indexOf('Clear-AccucutPgEnvironment')).toBeGreaterThan(0);
    expect(pipe.indexOf('Clear-AccucutPgEnvironment')).toBeLessThan(pipe.indexOf("EnvironmentVariables['PGPASSFILE']"));
    expect(code('deploy/windows/backup.ps1') + code('deploy/windows/clear-copies.ps1')).not.toMatch(/PGPASSWORD/);
  });

  it('ADR-015 Amendment 3.2: the install gives "Log on as a batch job" to the new SID alone, with the LSA calls made in memory, never with a program, Add-Type or secedit', () => {
    const files = readdirSync(fileURLToPath(new URL('../../deploy/windows', import.meta.url))).filter((name) => /\.(ps1|psm1)$/.test(name));
    for (const name of files) expect(code('deploy/windows/' + name), name + ' uses Add-Type').not.toMatch(/Add-Type/i);
    const ops = code('deploy/windows/AccucutOps.psm1');
    expect(ops).not.toMatch(/secedit|\bntrights\b|gpupdate\.exe|csc\.exe|OutputAssembly|CodeDom/i);
    expect((ops.match(/DefineDynamicAssembly/g) ?? []).length).toBe(1);
    expect((ops.match(/DefinePInvokeMethod/g) ?? []).length).toBe(1);
    expect([...ops.matchAll(/[\w-]+\.dll/gi)].map((match) => match[0].toLowerCase())).toEqual(['advapi32.dll']);
    const native = functionBody(ops, 'Get-AccucutLsaNative');
    expect(native).toContain('DefineDynamicAssembly');
    expect(native).toContain('[System.Environment]::Is64BitProcess');
    expect([...native.matchAll(/Name = '(Lsa\w+)'/g)].map((match) => match[1])).toEqual([
      'LsaOpenPolicy', 'LsaAddAccountRights', 'LsaRemoveAccountRights', 'LsaEnumerateAccountsWithUserRight', 'LsaFreeMemory', 'LsaClose', 'LsaNtStatusToWinError',
    ]);
    // The policy is opened with 0x811 and never with all access; the revoke never removes every right of the account.
    expect(functionBody(ops, 'Open-AccucutLsaPolicy')).toContain('[uint32]0x811');
    expect(ops).not.toMatch(/0xF0FFF|POLICY_ALL_ACCESS|983551/);
    expect(functionBody(ops, 'Remove-AccucutLsaHolder')).toContain('(Get-AccucutSidBytes -Sid $Sid), [byte]0, $name.Structure');
    // No -Right parameter on the grant: this module can give this one right and no other.
    const grant = functionBody(ops, 'Grant-AccucutBatchLogonRight');
    expect(grant).not.toMatch(/\[string\]\$Right|\$Right\b(?!s)/);
    expect(grant).toContain("$right = 'SeBatchLogonRight'");
    // The install order: user, then the right, then the task; the right goes before the user on removal.
    const register = functionBody(ops, 'Register-AccucutBackupTask');
    expect(register.indexOf('New-LocalUser')).toBeLessThan(register.indexOf('Grant-AccucutBatchLogonRight -Sid $user.SID.Value'));
    expect(register.indexOf('Grant-AccucutBatchLogonRight -Sid $user.SID.Value')).toBeLessThan(register.indexOf('Register-ScheduledTask'));
    const remove = functionBody(ops, 'Remove-AccucutBackupAccount');
    expect(remove.indexOf('Unregister-ScheduledTask')).toBeLessThan(remove.indexOf('Revoke-AccucutBatchLogonRight'));
    expect(remove.indexOf('Revoke-AccucutBatchLogonRight')).toBeLessThan(remove.indexOf('Remove-LocalUser'));
    // The policy check is the first thing the install does with the backup account's right, and before anything is created; update.ps1 only looks.
    const installBody = functionBody(code('deploy/windows/install.ps1'), 'Invoke-AccucutInstall');
    expect(installBody.indexOf('Test-AccucutBatchRightPolicy -PolicyConfirmed:$BatchRightPolicyConfirmed')).toBeGreaterThan(0);
    expect(installBody.indexOf('Test-AccucutBatchRightPolicy')).toBeLessThan(installBody.indexOf('Write-AccucutSecureFile'));
    expect(installBody.indexOf('Test-AccucutBatchRightPolicy')).toBeLessThan(installBody.indexOf('CREATE DATABASE'));
    expect(code('deploy/windows/install.ps1')).toContain('[switch]$BatchRightPolicyConfirmed');
    const update = code('deploy/windows/update.ps1');
    expect(update).not.toMatch(/Grant-AccucutBatchLogonRight|Revoke-AccucutBatchLogonRight/);
    expect(functionBody(update, 'Write-AccucutBatchRightWarning')).toContain("Get-AccucutRightHolder -Right 'SeBatchLogonRight'");
  });

  it('assert-install checks, on the real install, the account, the task, the exact entries, the first backup, a restore and what the backup role can and cannot do', () => {
    const assertInstall = code('deploy/windows/ci/assert-install.ps1');
    for (const part of [
      "Get-LocalUser -Name 'AccucutBackup'",
      '$null -eq $backupUser.PasswordExpires',
      '-not $backupUser.UserMayChangePassword',
      'is an explicit member of no local group',
      "Get-ScheduledTask -TaskName 'Accucut weekly backup'",
      "$principalSid -eq $backupSid",
      "([string]$task.Principal.LogonType).Trim() -eq 'Password'",
      "([string]$task.Principal.RunLevel).Trim() -eq 'Limited'",
      'MSFT_TaskWeeklyTrigger',
      '[int]$task.Triggers[0].DaysOfWeek -eq 1',
      "'-NoProfile -NonInteractive -ExecutionPolicy Bypass -File \"' + (Join-Path $paths.Current 'backup.ps1') + '\" -Reason weekly'",
      '"$backupSid|0x1200A9|False|3|Allow"',
      '"$backupSid|0x1301BF|False|3|Allow"',
      '"$backupSid|0x120089|False|0|Allow"',
      '[uint32]$taskInfo.LastTaskResult -eq 0',
      "ProviderName = 'Accucut'; Id = 1000",
      'rolcanlogin',
      "result->>'status' = 'ok'",
      'pg_restore.exe',
      "pg_has_role('accucut_backup', 'pg_read_all_data', 'member')",
      'accucut_backup can INSERT into job_runs',
      'UPDATE on job_runs',
      'DELETE on job_runs',
      'INSERT into another table',
      'CREATE TABLE',
      'does not name AccucutBackup',
    ]) {
      expect(assertInstall, part).toContain(part);
    }
    // The root has five entries, the logs folder the same five inherited ones plus Modify for the two service accounts: seven entries in all (ADR-015 Amendment 3.4).
    expect(assertInstall).toMatch(/the install folder holds exactly five entries/);
    expect(assertInstall).toMatch(/the logs folder holds exactly those five inherited entries plus Modify for the two service accounts/);
    expect(assertInstall).toContain("'S-1-5-19', 'S-1-5-20', 'S-1-5-11', 'S-1-5-32-545', 'S-1-1-0'");
  });

  it('STORY-10.09a AC-7: assert-install checks the heartbeat row and the prune function on the real install, and the README says that a stopped worker turns /api/health to 503', () => {
    const assertInstall = code('deploy/windows/ci/assert-install.ps1');
    for (const part of [
      "job = 'heartbeat' AND finished_at > now() - interval '3 minutes'",
      'the worker wrote a heartbeat row in the last 3 minutes',
      "proname = 'prune_heartbeat_runs'",
      "'true|accucut_owner|0|{\"search_path=pg_catalog, pg_temp\"}'",
      "has_function_privilege('accucut_app', 'public.prune_heartbeat_runs()', 'EXECUTE')",
      "has_table_privilege('accucut_app', 'job_runs', 'DELETE')",
      "'true|false|false'",
    ]) {
      expect(assertInstall, part).toContain(part);
    }
    // The heartbeat is checked after Invoke-SuperPsql is defined, which it uses.
    expect(assertInstall.indexOf('the worker wrote a heartbeat row')).toBeGreaterThan(assertInstall.indexOf('function Invoke-SuperPsql'));
    const readme = read('deploy/windows/README.md');
    expect(readme).toMatch(/503[^\n]*worker has stopped/);
    expect(readme).toContain('heartbeat every minute');
  });

  it('STORY-10.09a AC-7: install, update and restore all still wait for /api/health with the 180 s allowance, and the worker is started before the wait (its first heartbeat is written at start)', () => {
    for (const path of ['deploy/windows/install.ps1', 'deploy/windows/update.ps1']) {
      expect(code(path), path).toContain('$HealthTimeoutSeconds = 180');
      expect(code(path), path).toContain('Wait-AccucutHealth');
    }
    expect(functionBody(code('deploy/windows/AccucutOps.psm1'), 'Invoke-AccucutRestore')).toContain('Wait-AccucutHealth -Url $HealthUrl');
    const ops = code('deploy/windows/AccucutOps.psm1');
    expect(ops).toMatch(/\$script:ServiceNames = @\('AccucutApp', 'AccucutWorker'\)/);
    // restore.ps1 starts both services before it waits, so the worker's heartbeat can turn the check green.
    const restore = functionBody(ops, 'Invoke-AccucutRestore');
    expect(restore.indexOf('Start-AccucutServices')).toBeGreaterThanOrEqual(0);
    expect(restore.indexOf('Start-AccucutServices')).toBeLessThan(restore.indexOf('Wait-AccucutHealth'));
  });

  it('exercise-backup.ps1 runs a release backup, more copies, a clear with a wrong then the right date, planted things that are not the backup\'s own, and a replaced module', () => {
    const exercise = code('deploy/windows/ci/exercise-backup.ps1');
    for (const part of [
      "-Argument @('-Reason', 'release')",
      "-Name 'clear-copies.ps1' -Answer @('1999-01-01')",
      "-Answer @('yesterday')",
      '-Answer @($today, \'no\')',
      '-Answer @($today, \'YES\')',
      'mklink /J',
      "accucut-20200101-000000-weekly.age",
      '/grant \'*S-1-5-32-545:(W)\'',
      '/remove:g \'*S-1-5-32-545\'',
      'can be changed by S-1-5-32-545',
      'the tampered module was never loaded by',
      'the module was put back byte for byte',
      // ADR-015 Amendment 3.4, change spec S6: restore.ps1 as an elevated administrator, up to the copy list.
      "-Name 'restore.ps1' -Answer @('')",
      "restore.ps1, run by an administrator and stopped with Enter at the copy list, exits 0",
      'Stopped by the Admin before a copy was chosen',
      "Id = 1100..1112",
      '$restoreEvents.Count -eq 1',
      '$restoreEvents[0].Id -eq 1101',
      "EndsWith(\" Run by $runner.\")",
      '/api/health still answers 200 after the stopped restore',
    ]) {
      expect(exercise, part).toContain(part);
    }
    expect(exercise).toMatch(/finally \{[^}]*WriteAllBytes\(\$module, \$originalBytes\)[^}]*icacls\.exe[^}]*\/remove:g/);
  });
});

describe('STORY-10.11: the guided restore and the Admin endpoint on Windows (ADR-015 Amendment 3 forward note), static guards', () => {
  const ops = code('deploy/windows/AccucutOps.psm1');
  // The restore region of the module: from its first constant to the end of the Admin endpoint region (code() has dropped the comment lines).
  const restoreRegion = ops.slice(ops.indexOf('$script:RestoreDatabaseRole ='));

  it('AC-1, AC-3: restore.ps1 takes no argument, asks nothing itself, writes nothing, starts nothing, checks every program through the trust block, and exits 1 on any failure', () => {
    const source = read('deploy/windows/restore.ps1');
    const text = code('deploy/windows/restore.ps1');
    expect(source.match(/^\[CmdletBinding\(\)\]\r?\nparam\(\)/m)).not.toBeNull();
    expect(text).not.toMatch(/Read-Host|Add-Content|Out-File|Set-Content|WriteAllText|WriteAllBytes|PGPASSWORD|AGE-SECRET|Start-Process|Invoke-Expression|-FilePath|Process\]::Start\(\$[a-z]*Info/);
    expect(text).toContain("if ($MyInvocation.InvocationName -ne '.') {");
    expect(text).toContain('exit 0');
    expect(text).toContain('exit 1');
    expect(text).toContain('Hide-AccucutSecrets');
    expect(text).not.toMatch(/Get-Command -Name (?!Hide-AccucutSecrets)/);
    const body = functionBody(text, 'Invoke-AccucutRestoreScript');
    expect((body.match(/Resolve-AccucutTrustedExecutable/g) ?? []).length).toBe(5);
    for (const program of ["'bin\\age.exe'", "'pg_dump.exe'", "'pg_restore.exe'", "'psql.exe'", '$state.NodeExe']) expect(body).toContain(program);
    expect(body).toContain('-EndpointSid (Get-AccucutAdminGroupSid)');
    expect(body).toContain('http://127.0.0.1:$($state.Port)/api/health');
  });

  it('AC-8 fallback: restore.ps1 and the restore functions do not depend on JEA, a session or a virtual account (the same scripts run as a full administrator)', () => {
    for (const path of ['deploy/windows/restore.ps1', 'deploy/windows/clear-copies.ps1']) {
      expect(code(path), path).not.toMatch(/PSSession|Enter-PSSession|Invoke-Command|VirtualAccount|\bJEA\b|AccucutAdmin\b/);
    }
    const restore = functionBody(ops, 'Invoke-AccucutRestore');
    expect(restore).not.toMatch(/PSSession|Invoke-Command|VirtualAccount|\bJEA\b|WinRM/);
  });

  it('ADR-015 Amendment 3.4: restore.ps1 tells the Admin to run it in Windows PowerShell opened with Run as administrator, and no longer names an endpoint, a shortcut or a command of one', () => {
    const header = read('deploy/windows/restore.ps1').split('\n').slice(0, 14).join('\n');
    expect(header).toContain('Run it in Windows PowerShell opened with Run as administrator, from the installed folder (ADR-015 Amendment 3.4):');
    expect(header).toContain('cd C:\\Accucut\\current');
    expect(header).toContain('.\\restore.ps1');
    expect(header).toContain('It takes no arguments and needs no endpoint, session or virtual account.');
    expect(header).not.toMatch(/Accucut Admin|Restore-AccucutBackup|endpoint's|shortcut/);
  });

  it('ADR-015 Amendment 3.4: the restore names the Windows account that ran it, in the first line of restore.log (before the copy list) and in every event, and the account call never throws', () => {
    const restoreBody = functionBody(restoreRegion, 'Invoke-AccucutRestore');
    expect(restoreBody).toContain('Write-AccucutRestoreRecord -Paths $Paths -Message "Restore run by $(Get-AccucutRunningAccount)."');
    expect(restoreBody.indexOf('Restore run by $(Get-AccucutRunningAccount)')).toBeLessThan(restoreBody.indexOf('Get-AccucutRestoreChoice'));
    expect(restoreBody.indexOf('Restore run by $(Get-AccucutRunningAccount)')).toBeLessThan(restoreBody.indexOf("'Backup copies on this server, newest first"));
    const account = functionBody(restoreRegion, 'Get-AccucutRunningAccount');
    // QLT-681-02: the identity call is an internal function that Pester mocks, not an exported parameter that runs a script block.
    expect(account).toContain('Get-AccucutWindowsIdentityName');
    expect(account).not.toMatch(/Source|\.Invoke\(/);
    expect(functionBody(restoreRegion, 'Get-AccucutWindowsIdentityName')).toContain('[System.Security.Principal.WindowsIdentity]::GetCurrent().Name');
    expect(read('deploy/windows/AccucutOps.psm1')).not.toMatch(/Export-ModuleMember[\s\S]*'Get-AccucutWindowsIdentityName'/);
    expect(account).toContain("'unknown account'");
    expect(account).toMatch(/catch \{ return 'unknown account' \}/);
    const event = functionBody(restoreRegion, 'Write-AccucutRestoreEvent');
    expect(event).toContain('" Run by $(Get-AccucutRunningAccount)."');
    // The ending is added before the 1000-character cap and is never cut off by it, and the account is redacted like the rest.
    expect(event.indexOf('Run by')).toBeLessThan(event.indexOf('1000'));
    expect(event).toContain('Hide-AccucutSecrets');
    // The clear is not changed: its record is the backup-clear row of job_runs, which holds no account name.
    expect(functionBody(ops, 'Invoke-AccucutClearCopies')).not.toContain('Get-AccucutRunningAccount');
    expect((read('deploy/windows/AccucutOps.psm1').match(/Get-AccucutRunningAccount/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(read('deploy/windows/AccucutOps.psm1')).toMatch(/Export-ModuleMember[\s\S]*'Get-AccucutRunningAccount'/);
  });

  it('SQR-04 (#516): every process that gets standard input from Invoke-AccucutNative is started under the console-input guard, so that psql never reads a byte order mark', () => {
    const body = functionBody(read('deploy/windows/AccucutOps.psm1'), 'Invoke-AccucutNative');
    expect(body).toContain("if ($PSBoundParameters.ContainsKey('StdIn')) { $console = Set-AccucutConsoleInputNoPreamble }");
    expect(body).toContain('try { [void]$process.Start() } finally { Restore-AccucutConsoleInput -Encoding $console }');
    expect(body.indexOf('Set-AccucutConsoleInputNoPreamble')).toBeLessThan(body.indexOf('$process.Start()'));
    expect(body).not.toContain('\n    [void]$process.Start()\n');
    // QLT-681-03: the guard writes standard input in a console code page (437), so text above 127 is refused before the process starts, and the message never holds the text.
    // QLT-699-01: the test is case-sensitive (-cmatch): -match folds U+212A and U+0130 to ASCII k and i and would let them through to be written as K and I.
    expect(body).toContain("if ($PSBoundParameters.ContainsKey('StdIn') -and $StdIn -cmatch '[^\\x00-\\x7F]')");
    expect(body.indexOf('[^\\x00-\\x7F]')).toBeLessThan(body.indexOf('New-Object System.Diagnostics.ProcessStartInfo'));
    expect(body).toContain('-StdIn takes ASCII text only');
    const restoreSql = functionBody(read('deploy/windows/AccucutOps.psm1'), 'Invoke-AccucutRestoreSql');
    expect(restoreSql).toContain('-StdIn ("-- accucut restore`n" + $Sql)');
    expect(read('deploy/windows/tests/Restore.Tests.ps1')).toContain('SQR-04 (#516)');
  });

  it('AC-5: the key is read as a SecureString, held as bytes in memory, passed to age on standard input only, cleared at the end, and is in no command line, file, log, event or environment variable', () => {
    expect(functionBody(restoreRegion, 'Read-AccucutKeyInput')).toContain('-AsSecureString');
    const restore = functionBody(restoreRegion, 'Invoke-AccucutRestore');
    expect(restore).toContain('$keyBytes = [System.Text.Encoding]::ASCII.GetBytes($keyText + "`n")');
    expect(restore).toContain('[array]::Clear($keyBytes, 0, $keyBytes.Length)');
    expect(restore).toContain('Register-AccucutSecret -Value $keyText');
    for (const line of restore.split('\n').filter((entry) => /\$key(Text|Bytes|Secure)|\$secure\b/.test(entry))) {
      expect(line, line).not.toMatch(/Write-Host|Write-AccucutLog|Write-AccucutRestoreRecord|Write-AccucutRestoreEvent|Out-File|Set-Content|WriteAll|Add-Content|Arguments|EnvironmentVariables|Invoke-AccucutNative/);
    }
    for (const name of ['Invoke-AccucutRestorePipe', 'Test-AccucutBackupKey']) {
      const body = functionBody(restoreRegion, name);
      expect(body, name).toContain("'-d', '-i', '-', $CopyPath");
      expect(body, name).toContain('StandardInput.BaseStream');
      expect(body, name).not.toMatch(/FileName\s*=.*cmd|Out-File|Set-Content|WriteAll|Add-Content|\.Arguments[^\n]*KeyBytes|EnvironmentVariables\[[^\]]*\]\s*=\s*\$Key/);
    }
    // No literal key anywhere in the repository's restore files: only a pattern made from two pieces.
    for (const path of ['deploy/windows/AccucutOps.psm1', 'deploy/windows/restore.ps1']) {
      expect(read(path), path).not.toMatch(/AGE-SECRET-KEY-1[A-Z0-9]{20,}/);
    }
  });

  it('AC-5: no byte order mark can reach the key or the dump: age and pg_restore are started with a console input encoding that has no preamble, which is put back at once', () => {
    for (const name of ['Invoke-AccucutRestorePipe', 'Test-AccucutBackupKey']) {
      const body = functionBody(restoreRegion, name);
      expect(body.indexOf('Set-AccucutConsoleInputNoPreamble')).toBeGreaterThan(0);
      expect(body.indexOf('Set-AccucutConsoleInputNoPreamble')).toBeLessThan(body.indexOf('.Start()'));
      expect(body.indexOf('Restore-AccucutConsoleInput')).toBeGreaterThan(body.indexOf('.Start()'));
      expect(body).not.toMatch(/StandardInput\.(Write|WriteLine|Flush)\b/);
    }
    expect(functionBody(restoreRegion, 'Set-AccucutConsoleInputNoPreamble')).toContain('GetEncoding(437)');
  });

  it('AC-3: the pipe is age to pg_restore as bytes, in one transaction that stops at the first error, with both exit codes checked and the password only in PGPASSFILE', () => {
    const pipe = functionBody(restoreRegion, 'Invoke-AccucutRestorePipe');
    expect(pipe).toContain("'--no-password', '--exit-on-error', '--single-transaction'");
    expect(pipe).toContain('$ageCode = $age.ExitCode');
    expect(pipe).toContain('$restoreCode = $restore.ExitCode');
    expect(pipe).toContain('$age.StandardOutput.BaseStream.CopyTo($restore.StandardInput.BaseStream)');
    expect(pipe).toContain("EnvironmentVariables['PGPASSFILE'] = $PassFile");
    expect(pipe.indexOf('Clear-AccucutPgEnvironment')).toBeLessThan(pipe.indexOf("EnvironmentVariables['PGPASSFILE']"));
    expect(pipe).not.toMatch(/PGPASSWORD|\|\s*Out-|Get-Content|ConvertTo-Json|Write-Output|Start-Process/);
    // The decrypted dump is never written to a file: nothing in the pipe creates one.
    expect(pipe).not.toMatch(/FileStream|\[System\.IO\.File\]|Set-Content|Out-File/);
  });

  it('AC-1, AC-2, AC-3, AC-4: the restore does the steps of architecture 9.5 in order, and nothing is stopped or changed before the checks, the typed date and the key have passed', () => {
    const restore = functionBody(restoreRegion, 'Invoke-AccucutRestore');
    const order = [
      'Get-AccucutRestoreChoice',
      "Read-AccucutHostInput -Prompt 'Type the number of the copy to restore",
      'Get-AccucutFileSha256 -Path $copy.Path',
      'Test-AccucutRestoreVersion',
      'Test-AccucutRestoreRoom',
      'LOSES everything entered since then',
      'audit rows too',
      '-cne $dateText',
      'Read-AccucutKeyInput',
      'Test-AccucutBackupKey',
      "$stage = 'run'",
      'Stop-AccucutServices',
      'Invoke-AccucutBackup -Paths $Paths',
      'New-AccucutRestoreDatabase',
      'Invoke-AccucutRestorePipe',
      'Invoke-AccucutMigration',
      'Switch-AccucutRestoreDatabase -PsqlPath $Program.Psql -Settings $Settings -PassFile $passFile -Replacement $newName -Previous $oldName',
      'Start-AccucutServices',
      'Wait-AccucutHealth',
      'Remove-AccucutRestoreDatabase -PsqlPath $Program.Psql -Settings $Settings -PassFile $passFile -Name $oldName',
    ];
    let position = -1;
    for (const marker of order) {
      const found = restore.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    // Every failure path says "Call your IT person", and the roll back puts the old database back before the services are started again.
    expect(restore).toContain('Call your IT person.');
    const rollBack = restore.slice(restore.indexOf('$failure = $_.Exception'));
    expect(rollBack.indexOf('Switch-AccucutRestoreDatabase')).toBeGreaterThan(0);
    expect(rollBack.indexOf('Switch-AccucutRestoreDatabase')).toBeLessThan(rollBack.indexOf('Start-AccucutServices'));
    // The safety copy is an ordinary release copy, made with the restore role and its password file, not the backup account's.
    expect(restore).toContain("-Reason release -ReleaseTag 'before-restore' -PassFile $passFile -DatabaseRole $script:RestoreDatabaseRole -SkipPrune");
    // Outside the database: the record goes to restore.log and one Application event, whatever happens.
    expect(restore).toContain('Write-AccucutRestoreEvent -EntryType Information -EventId $script:RestoreEventDone');
    expect(restore).toContain('Write-AccucutRestoreEvent -EntryType Error -EventId $eventId');
    expect(restore).not.toMatch(/Add-AccucutJobRun/);
  });

  it('AC-3: the swap is two renames in one transaction, every name that reaches SQL is a name that a restore made, and nothing but those is ever dropped', () => {
    const swap = functionBody(restoreRegion, 'Switch-AccucutRestoreDatabase');
    expect(swap).toMatch(/BEGIN;`nALTER DATABASE `"\$live`" RENAME TO `"\$Previous`";`nALTER DATABASE `"\$Replacement`" RENAME TO `"\$live`";`nCOMMIT;/);
    expect(swap).toContain("Test-AccucutBackupSetting -Name 'database' -Value $live");
    for (const name of ['New-AccucutRestoreDatabase', 'Switch-AccucutRestoreDatabase', 'Remove-AccucutRestoreDatabase']) expect(functionBody(restoreRegion, name), name).toContain('Assert-AccucutRestoreDatabaseName');
    expect(restoreRegion).toContain("'^accucut_(new|old|failed)_\\d{14}$'");
    expect((restoreRegion.match(/DROP DATABASE/g) ?? []).length).toBe(1);
    expect(functionBody(restoreRegion, 'Remove-AccucutRestoreDatabase')).toContain('WITH (FORCE)');
    const create = functionBody(restoreRegion, 'New-AccucutRestoreDatabase');
    expect(create).toContain('OWNER accucut_owner');
    expect(create).toContain('REVOKE ALL ON DATABASE');
  });

  it('every SQL of the restore goes to psql on standard input as the restore role with only PGPASSFILE, and the restore writes no file but restore.log and the safety copy', () => {
    const sql = functionBody(restoreRegion, 'Invoke-AccucutRestoreSql');
    expect(sql).toContain('$script:RestoreDatabaseRole');
    expect(sql).toContain("-Environment @{ PGPASSFILE = $PassFile; PGCONNECT_TIMEOUT = '15' } -ClearPgEnvironment -StdIn");
    expect(sql).not.toMatch(/PGPASSWORD|--password/);
    const restoreOnly = restoreRegion.slice(0, restoreRegion.indexOf('function Get-AccucutAdminGroupSid'));
    expect(restoreOnly).not.toMatch(/Out-File|Add-Content|Set-Content|Remove-Item|Directory\]::Delete|File\]::Delete|-Recurse|Get-ChildItem|Start-Process/);
    // restore.log: created once with CreateNew, locked, appended with FileMode.Append, and a file that is not its own is never written to.
    const log = functionBody(restoreRegion, 'Add-AccucutRestoreLogLine');
    expect(log).toContain('[System.IO.FileMode]::CreateNew');
    expect(log).toContain('[System.IO.FileMode]::Append');
    expect(log).toContain('Test-AccucutRestoreLogFile');
    expect(functionBody(restoreRegion, 'Test-AccucutRestoreLogFile')).toContain('ReparsePoint');
  });

  it('ADR-015 Amendment 3 forward note: the restore role is not a superuser and cannot make roles, has CREATEDB, acts as the owner, and its password never comes from the file itself', () => {
    const sql = read('deploy/db/create-restore-role.psql');
    const statements = sql
      .split(/\r?\n/)
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n');
    expect(statements).toMatch(/CREATE ROLE accucut_restore LOGIN PASSWORD :'restore_password' NOSUPERUSER CREATEDB NOCREATEROLE;/);
    expect(statements).toContain('\\getenv restore_password DB_RESTORE_PASSWORD');
    expect(statements).toContain('GRANT accucut_owner TO accucut_restore WITH INHERIT TRUE, SET TRUE;');
    expect(statements).toContain('GRANT pg_signal_backend TO accucut_restore;');
    expect(statements).toContain("ALTER ROLE accucut_restore SET role = 'accucut_owner';");
    expect(statements).not.toMatch(/(?<!NO)SUPERUSER|(?<!NO)CREATEROLE|PASSWORD\s+'/);
    // The shared role script (the development database and CI) is not changed by this story: the restore role is Windows only.
    expect(read('deploy/db/create-roles.psql')).not.toContain('accucut_restore');
    expect(read('docker/postgres-init/01-create-roles.sh')).not.toContain('accucut_restore');
  });

  it('install: there is no -AdminAccount, no endpoint and no shortcut; the restore role comes after the three roles, and the first backup is the last step before the proxy checks', () => {
    const install = code('deploy/windows/install.ps1');
    expect(install).not.toContain('$AdminAccount');
    expect(install).not.toContain('AdminAccount');
    expect(install).not.toContain('Register-AccucutAdminEndpoint');
    expect(install).not.toContain('New-AccucutAdminShortcut');
    expect(install).not.toContain('Resolve-AccucutAdminAccount');
    expect(install).not.toContain('Accucut Admin');
    const body = functionBody(install, 'Invoke-AccucutInstall');
    const order = [
      "'sql\\create-roles.psql'",
      "'sql\\create-restore-role.psql'",
      'DB_RESTORE_PASSWORD = $settings.RestorePassword',
      'Write-AccucutRestoreConfig -Paths $paths -RestorePassword $settings.RestorePassword',
      'Initialize-AccucutServiceFiles',
      'Invoke-AccucutFirstBackup -PsqlPath $psql',
      'Invoke-AccucutProxyChecks',
    ];
    let position = -1;
    for (const marker of order) {
      const found = body.indexOf(marker, position + 1);
      expect(found, `${marker} is missing or out of order`).toBeGreaterThan(position);
      position = found;
    }
    for (const line of body.split('\n').filter((entry) => /Write-AccucutLog|Write-Host|Invoke-AccucutNative|Set-Content|Out-File/.test(entry))) {
      expect(line, line).not.toMatch(/RestorePassword|restorePassword/);
    }
    // The failed install drops the restore role with the others, and refuses roles that already exist.
    expect(install).toContain('DROP ROLE IF EXISTS accucut_restore; DROP ROLE IF EXISTS accucut_backup;');
    expect(install).toContain("'accucut_app', 'accucut_owner', 'accucut_backup', 'accucut_restore'");
    // The old command line is carried to the second half by nothing.
    expect(functionBody(install, 'Get-AccucutInstallChildArgument')).not.toContain('AdminAccount');
  });

  it('ADR-015 Amendment 3.4: the JEA wrapper is removed: no jea folder, no endpoint, group or shortcut code in the module, no service permission code, and the scripts keep only the inert group check', () => {
    expect(existsSync(fileURLToPath(new URL('../../deploy/windows/jea', import.meta.url)))).toBe(false);
    for (const name of ['AccucutAdmin.psrc', 'AccucutAdmin.pssc']) {
      expect(existsSync(fileURLToPath(new URL('../../deploy/windows/jea/' + name, import.meta.url))), name).toBe(false);
    }
    expect(existsSync(fileURLToPath(new URL('../../deploy/windows/tests/Jea.Tests.ps1', import.meta.url)))).toBe(false);
    expect(ops).not.toMatch(/Register-PSSessionConfiguration|Unregister-PSSessionConfiguration|New-PSSessionConfigurationFile|RunAsVirtualAccount|New-LocalGroup|WScript\.Shell|CreateShortcut|sdset/);
    for (const name of [
      'Resolve-AccucutAdminAccount', 'Get-AccucutAdminGroupMember\n', 'New-AccucutAdminGroup', 'Add-AccucutFileReadAccess', 'New-AccucutAdminFolder', 'Grant-AccucutServiceControl',
      'Grant-AccucutAdminEndpointAccess', 'New-AccucutAdminEndpointFiles', 'Register-AccucutPSSessionConfiguration', 'Register-AccucutAdminEndpoint', 'Unregister-AccucutAdminEndpoint',
      'AdminEndpointName', 'AdminAccountPattern', 'JeaConfig', 'JeaLogs',
    ]) {
      expect(ops, name).not.toContain(name.trim());
    }
    // Kept on purpose (change spec S2): the group look-up, which finds no group, and its name; the three scripts' -EndpointSid.
    expect(ops).toContain("$script:AdminGroupName = 'AccucutAdminRunAs'");
    expect(functionBody(restoreRegion, 'Get-AccucutAdminGroupSid')).toContain('NTAccount');
    expect(read('deploy/windows/AccucutOps.psm1')).toContain('#region The endpoint group: inert since ADR-015 Amendment 3.4 (no install creates it); removed after G8');
    expect(functionBody(restoreRegion, 'Write-AccucutRestoreConfig')).toContain('Administrators and SYSTEM only (ADR-015 Amendment 3.4).');
    for (const path of ['deploy/windows/backup.ps1', 'deploy/windows/clear-copies.ps1', 'deploy/windows/restore.ps1']) {
      expect(code(path), path).toContain('-EndpointSid (Get-AccucutAdminGroupSid)');
    }
    // The comment of the role script says who can read the file now.
    expect(read('deploy/db/create-restore-role.psql')).toContain('config\\restore.pgpass (Administrators and SYSTEM only; ADR-015 Amendment 3.4).');
    expect(read('deploy/db/create-restore-role.psql')).not.toContain('-AdminAccount');
  });

  it('the package carries restore.ps1 and the restore role SQL and no endpoint templates, and the module still starts no process, loads no module and makes no folder or service of its own', () => {
    const pack = read('scripts/package-windows.ps1');
    expect(pack).toContain("'restore.ps1', 'AccucutOps.psm1'");
    expect(pack).not.toContain("'jea'");
    expect(pack).not.toMatch(/jea\\|AccucutAdmin\.ps[rs]c/);
    expect(pack).toContain("'deploy\\db\\create-restore-role.psql'");
    expect(ops).not.toMatch(/Import-Module|Start-Process|Invoke-Expression|powershell\.exe|ZipFile\]::/i);
  });

  it('ADR-015 Amendment 3.4: the AC-8 kit is removed (it proved only the JEA path; it stays in Git history)', () => {
    expect(existsSync(fileURLToPath(new URL('../../deploy/windows/manual/AC-8-jea-prompt-check.md', import.meta.url)))).toBe(false);
    expect(existsSync(fileURLToPath(new URL('../../deploy/windows/manual', import.meta.url)))).toBe(false);
  });

  it('AC-10: the README has a restore chapter for a person who is not a system administrator, with the typed-date step and what to say to IT', () => {
    const readme = read('deploy/windows/README.md');
    const chapter = readme.slice(readme.indexOf('## Restore a backup (STORY-10.11)'), readme.indexOf('## The shared module'));
    expect(chapter.length).toBeGreaterThan(8956);
    for (const part of [
      'who is **not** a system administrator',
      'Everything entered after that day is lost',
      'audit rows too',
      'TYPE the date of the copy',
      'Nothing is shown on the screen',
      'Call your IT person',
      'read them the message and say which copy',
      'restore.log',
      'AccucutAdminRunAs',
      'full administrator',
      'Run as administrator',
      'cd C:\\Accucut\\current',
      '.\\restore.ps1',
      'Your own Windows account on the server, in the Administrators group',
      'one at a time',
      'names the Windows account that ran it',
    ]) {
      expect(chapter.toLowerCase(), part).toContain(part.toLowerCase());
    }
    // Nothing tells the Admin to open a shortcut that the install no longer makes, or to run a command of an endpoint that does not exist.
    for (const part of ['Double-click "Accucut Admin"', '-AdminAccount', 'Restore-AccucutBackup', 'Clear-AccucutCopies', 'AC-8-jea-prompt-check.md', 'Enter-PSSession']) {
      expect(chapter, part).not.toContain(part);
    }
    expect(readme).not.toContain('Accucut Admin' + '.lnk');
  });

  it('ADR-015 Amendment 3.3 R1 (inert since Amendment 3.4): both scripts still check a group named AccucutAdminRunAs through ADSI before the first prompt; with no group they do nothing, and stage 13 asserts that no such group exists', () => {
    for (const path of ['deploy/windows/restore.ps1', 'deploy/windows/clear-copies.ps1']) {
      const text = code(path);
      expect(functionBody(text, 'Get-AccucutAdminGroupMemberList'), path).toContain("Invoke('Members')");
      const assertion = functionBody(text, 'Assert-AccucutAdminGroupEmpty');
      expect(assertion, path).toContain("The group $groupName has members. It must have none: a member could read the restore's database password. Ask your IT person to remove them. Nothing was changed.");
      expect(assertion, path).toContain('could not be read');
      const body = functionBody(text, path.includes('restore') ? 'Invoke-AccucutRestoreScript' : 'Invoke-AccucutClearScript');
      expect(body.indexOf('Assert-AccucutAdminGroupEmpty'), path).toBeGreaterThan(body.indexOf('Import-AccucutTrustedModule'));
    }
    const assertInstall = code('deploy/windows/ci/assert-install.ps1');
    expect(assertInstall).toContain("'no local group AccucutAdminRunAs exists (no JEA endpoint: ADR-015 Amendment 3.4)'");
    expect(assertInstall).not.toContain('the install ran with -AdminAccount');
    expect(assertInstall).not.toContain('has no member');
  });

  it('ADR-015 Amendment 3.3 R2: restore.pgpass is checked at use (owner, protected, only Administrators, SYSTEM and the group with Read), and stage 13 asserts the exact entry counts', () => {
    const check = functionBody(code('deploy/windows/restore.ps1'), 'Assert-AccucutRestorePassFileTrusted');
    expect(check).toContain('Get-AccucutTrustSecurity -Path $Path');
    expect(check).toContain('-bnot [int64]0x120089');
    expect(check).toContain('deny entry');
    const body = functionBody(code('deploy/windows/restore.ps1'), 'Invoke-AccucutRestoreScript');
    expect(body).toContain('Assert-AccucutRestorePassFileTrusted -Path $paths.RestorePgpass -GroupSid (Get-AccucutAdminGroupSid)');
    expect(body.indexOf('Assert-AccucutRestorePassFileTrusted')).toBeLessThan(body.indexOf('Invoke-AccucutRestore -Paths'));
    const assertInstall = code('deploy/windows/ci/assert-install.ps1');
    for (const part of ['restore.pgpass holds exactly two entries', 'holds exactly three entries', 'the install folder holds exactly five entries', 'the backups folder holds exactly three entries']) {
      expect(assertInstall, part).toContain(part);
    }
    // No entry for an endpoint group any more, on any of them.
    for (const part of ['$groupSid|0x120089', '$groupSid|0x1200A9', '$groupSid|0x1301BF', 'holds exactly six entries', 'holds exactly four entries', 'the Admin endpoint\'s group']) {
      expect(assertInstall, part).not.toContain(part);
    }
  });

  it('ADR-015 Amendment 3.3 R3: a copy from a newer release stops with newer-release before the migration and the swap; an older one is migrated forward, and stage 13 does it for real', () => {
    const newer = functionBody(restoreRegion, 'Assert-AccucutRestoreNotNewer');
    expect(newer).toContain('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL');
    expect(newer).toContain("'migrate\\prisma\\migrations'");
    expect(newer).toContain("-Code 'newer-release'");
    expect(newer).toContain('This copy was made by a newer release of the portal than the one installed. Nothing was changed. Ask your IT person to install that release, then run the restore again.');
    const restore = functionBody(restoreRegion, 'Invoke-AccucutRestore');
    expect(restore.indexOf('Assert-AccucutRestoreNotNewer')).toBeGreaterThan(restore.indexOf('Invoke-AccucutRestorePipe -AgePath'));
    expect(restore.indexOf('Assert-AccucutRestoreNotNewer')).toBeLessThan(restore.indexOf('Invoke-AccucutMigration'));
    expect(restore.indexOf('Assert-AccucutRestoreNotNewer')).toBeLessThan(restore.indexOf('Switch-AccucutRestoreDatabase -PsqlPath $Program.Psql -Settings $Settings -PassFile $passFile -Replacement $newName'));
    expect(read('deploy/windows/tests/Restore.Tests.ps1')).toContain('one migration BEHIND the installed release');
  });

  it('ADR-015 Amendment 3.4: stage 13 installs on the path the guide documents (no -AdminAccount, no remoting switched on), and asserts that no endpoint, group, shortcut, jea folder or local account is left in the services\' permissions, after the install, the update and the rollback', () => {
    expect(WORKFLOW).not.toContain('-AdminAccount');
    expect(WORKFLOW).not.toContain('Enable-PSRemoting');
    expect(WORKFLOW).not.toContain('Make sure PowerShell remoting is on');
    expect(WORKFLOW).not.toContain('logs\\jea');
    expect(WORKFLOW).toContain('-NodeExe $env:ACCUCUT_NODE\n');
    const assertInstall = code('deploy/windows/ci/assert-install.ps1');
    for (const part of [
      'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WSMAN\\Plugin\\AccucutAdmin',
      "Get-PSSessionConfiguration -Name AccucutAdmin -ErrorAction SilentlyContinue",
      "'Accucut Admin.lnk'",
      "[Environment]::GetFolderPath('CommonDesktopDirectory')",
      "Join-Path $paths.Config 'jea'",
      "Join-Path $paths.Logs 'jea'",
      "'jea'))) 'the current release holds no jea folder'",
      "$aclEnd = $descriptor.IndexOf('S:')",
      "$accessList -notmatch 'S-1-5-21-'",
      'names no local or domain account or group in its permissions',
    ]) {
      expect(assertInstall, part).toContain(part);
    }
    expect(assertInstall).not.toContain('CCLCSWRPWPLORC');
    // The three runs of assert-install in the workflow (after the install, after the update, after the rollback) all carry these assertions: it is one script.
    expect((WORKFLOW.match(/assert-install\.ps1/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('ADR-015 Amendment 3.3 R5: no constrained cmdlet by its short name on the session path, and the top-level handlers redact with a flag, not a Get-Command probe', () => {
    for (const path of ['deploy/windows/AccucutOps.psm1', 'deploy/windows/restore.ps1', 'deploy/windows/clear-copies.ps1']) {
      const text = code(path);
      expect(text, path).not.toMatch(/(?<![\w.\\-])(?:Select-Object|Measure-Object|Get-Command|Get-Help|Out-Default|Get-FormatData)\b/);
    }
    expect(code('deploy/windows/AccucutOps.psm1')).toContain('Microsoft.PowerShell.Utility\\Select-Object');
    for (const path of ['deploy/windows/restore.ps1', 'deploy/windows/clear-copies.ps1']) {
      const text = code(path);
      expect(text, path).toContain('$script:AccucutModuleLoaded = $false');
      expect(text, path).toContain('if ($script:AccucutModuleLoaded) { $message = Hide-AccucutSecrets -Text $message }');
    }
  });
});

describe('no stray carriage return in the deploy texts (STORY-10.11, SQR-05)', () => {
  function textFiles(directory: string): string[] {
    const found: string[] = [];
    for (const entry of readdirSync(fileURLToPath(new URL(`../../${directory}`, import.meta.url)), { withFileTypes: true })) {
      const path = `${directory}/${entry.name}`;
      if (entry.isDirectory()) found.push(...textFiles(path));
      else if (/\.(md|ps1|psm1|psd1|xml|json|yml)$/.test(entry.name)) found.push(path);
    }
    return found;
  }

  it('a carriage return in a deploy .md or script file is always the first half of CRLF (a lone one is a backslash-r that was typed into a path, such as config<CR>estore.pgpass)', () => {
    const files = textFiles('deploy');
    expect(files.length).toBeGreaterThan(10);
    for (const path of files) {
      const raw = readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8');
      expect(raw.match(/\r(?!\n)/g) ?? [], path).toEqual([]);
    }
  });

  it('the README says who can read restore.pgpass as it is: Administrators and SYSTEM only', () => {
    const readme = read('deploy/windows/README.md');
    expect(readme).toContain('`migrate.env` and `restore.pgpass` by Administrators only');
    expect(readme).toContain('which only Administrators and SYSTEM can read');
    expect(readme).not.toContain('(Administrators only)');
    expect(readme).not.toContain('and the endpoint group with');
    expect(readme).not.toContain('-AdminAccount');
  });

  it('AQP-527 QLT-13: README P3009 step 0 finds the migration by command line (Win32_Process), not by the path of a node that is not the installed one, and keeps the advisory-lock query', () => {
    const readme = read('deploy/windows/README.md');
    const start = readme.indexOf('**First, make sure nothing of the update is still running.**');
    const end = readme.indexOf('**Nothing is lost.**');
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const step0 = readme.slice(start, end);
    expect(step0).toContain('Get-CimInstance Win32_Process');
    expect(step0).toContain('$_.CommandLine -like');
    expect(step0).toContain("'*\\releases\\*\\migrate\\*'");
    expect(step0).toContain('schema-engine-windows.exe');
    expect(step0).toContain('install-state.json');
    // The old check (Get-Process filtered on the program's path) never matched the installed node.
    expect(step0).not.toContain('Get-Process');
    expect(step0).not.toContain('$_.Path');
    // Read-only: nothing that stops or changes a process.
    expect(step0).not.toMatch(/Stop-Process|Remove-Item|taskkill/i);
    // The advisory-lock query stays.
    expect(step0).toContain('pg_locks');
    expect(step0).toContain('72707369');
  });
});

describe('AQP-667: the migration pre-flight on Windows (ADR-025), static guards (AC-667-8)', () => {
  /** The first line of a message, as the script builds it, so that the README cannot drift from what the operator reads. */
  const headline = (message: string): string => message.split('\n')[0] ?? '';
  const REFUSAL = buildRefusalMessage([{ pid: 1, virtualTransaction: '1/1', role: 'invented', applicationName: '', tables: ['invented'] }]);
  const REPORT = buildReportMessage('<name>', []);
  const HEADING = 'If an update stopped during the migrations (P3009)';

  function section(): string {
    const readme = read('deploy/windows/README.md');
    const start = readme.indexOf(`\n### ${HEADING}\n`);
    expect(start, 'the README section is missing').toBeGreaterThanOrEqual(0);
    const next = readme.slice(start + 1).search(/\n##+ /);
    return next === -1 ? readme.slice(start) : readme.slice(start, start + 1 + next);
  }

  it('the package carries the pre-flight under the name the module runs', () => {
    expect(code('scripts/package-windows.ps1')).toContain("New-EsbuildBundle -Entry 'scripts/migrate-preflight.ts' -OutFile (Join-Path $migrate 'migrate-preflight.mjs')");
    expect(functionBody(code('deploy/windows/AccucutOps.psm1'), 'Invoke-AccucutMigration')).toContain("Join-Path $migrate 'migrate-preflight.mjs'");
  });

  it('the README section holds the two texts the script prints, and the recovery of a timed-out CONCURRENTLY index', () => {
    expect(section()).toContain(headline(REFUSAL));
    expect(section()).toContain(headline(REPORT));
    expect(section()).toContain('DROP INDEX CONCURRENTLY IF EXISTS');
    expect(section()).toContain('migrate resolve');
  });

  it('"Migrating by hand" runs the pre-flight before the migration, with a command that also works where there is no .env file (AQP-688, QLT-01)', () => {
    const readme = read('deploy/windows/README.md');
    const preflight = readme.indexOf('`node --env-file-if-exists=.env --conditions=react-server --import tsx scripts/migrate-preflight.ts`');
    expect(preflight, 'the exact command').toBeGreaterThanOrEqual(0);
    expect(readme.indexOf('Only then run `npx prisma migrate deploy`', preflight)).toBeGreaterThan(preflight);
  });

  it('the report sends the reader to a README section that exists, with its Way B', () => {
    expect(REPORT).toContain(`README section "${HEADING}", Way B)`);
    expect(section()).toContain('Way B');
  });
});
