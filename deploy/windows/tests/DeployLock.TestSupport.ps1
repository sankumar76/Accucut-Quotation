# Helpers for the Pester tests of the deploy lock (DEF-163). Dot-sourced by AccucutOps.Tests.ps1, install.Tests.ps1, update.Tests.ps1 and Restore.Tests.ps1;
# Pester does not run this file by itself (only *.Tests.ps1 are tests).
#
# A held lock must be held, and looked at, by ANOTHER thread: a Windows mutex is re-entrant for the thread that owns it, so a test that took it on its own thread
# would never be refused and could never see that it was still held. The holder is a second runspace, started with BeginInvoke (its own thread). The names are
# made per test and sit in the Local namespace, so the tests never touch the real lock `Global\AccucutDeploy`.

function New-TestDeployLockName {
    return ('Local\AccucutDeployTest-' + [guid]::NewGuid().ToString('N'))
}

function Start-TestHeldDeployLock {
    # Tries to take the named lock on another thread and, if it gets it, keeps it until Stop-TestHeldDeployLock. Returns the holder; Acquired says whether it got the lock.
    # Throws when it did not get it, unless -AllowBusy is given.
    param(
        [Parameter(Mandatory)][string]$Name,
        [switch]$AllowBusy
    )

    $result = [bool[]]::new(1)
    $answered = [System.Threading.ManualResetEventSlim]::new($false)
    $letGo = [System.Threading.ManualResetEventSlim]::new($false)
    $shell = [powershell]::Create()
    [void]$shell.AddScript({
            param($LockName, $Result, $Answered, $LetGo)
            $mutex = [System.Threading.Mutex]::new($false, $LockName)
            $Result[0] = $mutex.WaitOne(0)
            $Answered.Set()
            if ($Result[0]) {
                [void]$LetGo.Wait(60000)
                $mutex.ReleaseMutex()
            }
            $mutex.Dispose()
        }).AddArgument($Name).AddArgument($result).AddArgument($answered).AddArgument($letGo)
    $handle = $shell.BeginInvoke()
    if (-not $answered.Wait(30000)) { throw 'The test helper did not answer.' }
    $holder = [pscustomobject]@{ Shell = $shell; Handle = $handle; LetGo = $letGo; Acquired = $result[0] }
    if (-not $holder.Acquired -and -not $AllowBusy) {
        Stop-TestHeldDeployLock -Holder $holder
        throw "The test helper could not take the lock '$Name': it is already held."
    }
    return $holder
}

function Stop-TestHeldDeployLock {
    param([Parameter(Mandatory)]$Holder)

    $Holder.LetGo.Set()
    [void]$Holder.Shell.EndInvoke($Holder.Handle)
    $Holder.Shell.Dispose()
}

function Test-DeployLockFree {
    # True when another thread can take the named lock (and lets it go again at once).
    param([Parameter(Mandatory)][string]$Name)

    $probe = Start-TestHeldDeployLock -Name $Name -AllowBusy
    $free = [bool]$probe.Acquired
    Stop-TestHeldDeployLock -Holder $probe
    return $free
}
