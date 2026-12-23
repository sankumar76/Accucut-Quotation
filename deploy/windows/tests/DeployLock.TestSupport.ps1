# Helpers for the Pester tests of the deploy lock (DEF-163). Dot-sourced by AccucutOps.Tests.ps1, install.Tests.ps1, update.Tests.ps1 and Restore.Tests.ps1;
# Pester does not run this file by itself (only *.Tests.ps1 are tests).
#
# The lock is a file opened with no sharing, so a second open fails even on the same thread: a test can hold the lock with a plain stream. The paths are made per test
# under TestDrive, so the tests never touch a real <Root>\deploy.lock.

function New-TestDeployLockPath {
    return (Join-Path $TestDrive ('deploy-' + [guid]::NewGuid().ToString('N') + '.lock'))
}

function Start-TestHeldDeployLock {
    # Holds the file the way the real lock does (no sharing, deleted on close), as if another run had it. Returns the open stream.
    param([Parameter(Mandatory)][string]$Path)

    return [System.IO.FileStream]::new($Path, [System.IO.FileMode]::OpenOrCreate, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None, 1, [System.IO.FileOptions]::DeleteOnClose)
}

function Stop-TestHeldDeployLock {
    param([Parameter(Mandatory)]$Holder)

    $Holder.Dispose()
}

function Test-DeployLockFree {
    # True when nothing holds the file open: it can be opened with no sharing (and is deleted again at once).
    param([Parameter(Mandatory)][string]$Path)

    try {
        $probe = [System.IO.FileStream]::new($Path, [System.IO.FileMode]::OpenOrCreate, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None, 1, [System.IO.FileOptions]::DeleteOnClose)
    }
    catch [System.IO.IOException] {
        return $false
    }
    catch [System.UnauthorizedAccessException] {
        # A file that Enter-AccucutDeployLock made has its own access list, which a run that is not elevated is not in: it cannot be opened, so it is not free.
        return $false
    }
    $probe.Dispose()
    return $true
}
