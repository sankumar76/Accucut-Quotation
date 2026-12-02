#Requires -Modules @{ ModuleName = 'Pester'; ModuleVersion = '5.0.0' }
<#
  Pester 5 tests of update.ps1 (STORY-10.04 AC-3 and AC-4; ADR-015 Amendment 2), with services, programs, health and the zip mocked. The trust block has its own
  tests (Trust.Tests.ps1). The real update and the real rollback are proved by CI stage 13 on a Windows runner. All values here are invented and clearly fake.
#>

BeforeAll {
    $script:WindowsDirectory = Split-Path -Parent $PSScriptRoot
    Import-Module (Join-Path $script:WindowsDirectory 'AccucutOps.psm1') -Force -DisableNameChecking
    # Dot-sourcing defines the functions and does not run the update (the script runs it only when it is started, not sourced).
    . (Join-Path $script:WindowsDirectory 'update.ps1')
    $script:Trace = [System.Collections.Generic.List[string]]::new()
}

Describe 'the update checks before it loads anything, and runs only from the installed release (required test 17)' {
    BeforeEach {
        $script:Trace.Clear()
        Mock Test-AccucutScriptAdministrator { $true }
        Mock Assert-AccucutTrustedRootShape { $script:Trace.Add('shape') }
        Mock Get-AccucutTrustedCurrent { $script:Trace.Add('current'); return 'C:\Accucut\releases\old1' }
        Mock Assert-AccucutTrustedPath { $script:Trace.Add("path:$Path") }
        Mock Assert-AccucutTrustedNoLinks { $script:Trace.Add('nolinks') }
        Mock Import-AccucutTrustedModule { $script:Trace.Add('import') }
    }

    It 'checks the root shape, the current junction, the running release, its script and module, config, services and logs and the links, and only then loads the module' {
        $release = Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath 'C:\Accucut\current\update.ps1'
        $release | Should -Be 'C:\Accucut\releases\old1'
        ($script:Trace -join '|') | Should -Be ('shape|current|path:C:\Accucut\releases\old1|path:C:\Accucut\releases\old1\update.ps1|path:C:\Accucut\releases\old1\AccucutOps.psm1|' +
            'path:C:\Accucut\config|path:C:\Accucut\services|path:C:\Accucut\logs|nolinks|import')
        Should -Invoke Import-AccucutTrustedModule -Times 1 -Exactly -ParameterFilter { $Root -eq 'C:\Accucut' -and $Release -eq 'C:\Accucut\releases\old1' }
        # Every check is made with a protected root; the logs folder lets the two service accounts write, and nobody else.
        Should -Invoke Assert-AccucutTrustedPath -Times 6 -Exactly -ParameterFilter { $Root -eq 'C:\Accucut' -and $ProtectedRoot }
        Should -Invoke Assert-AccucutTrustedPath -Times 1 -Exactly -ParameterFilter { $Path -eq 'C:\Accucut\logs' -and @($Writer).Count -eq 2 -and @($Writer) -notcontains 'S-1-5-19' }
    }

    It 'also accepts the script as it is inside the running release folder' {
        { Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath 'C:\Accucut\releases\old1\update.ps1' } | Should -Not -Throw
        Should -Invoke Import-AccucutTrustedModule -Times 1 -Exactly
    }

    It 'run from anywhere else (a download folder, the new release, the scratch folder, a copy) stops before anything is checked or loaded (<Where>)' -ForEach @(
        @{ Where = 'a download folder'; ScriptFile = 'C:\Users\someone\Downloads\update.ps1' }
        @{ Where = 'the new release'; ScriptFile = 'C:\Accucut\releases\new2\update.ps1' }
        @{ Where = 'the scratch folder'; ScriptFile = 'C:\Accucut\.in\abc\x\update.ps1' }
        @{ Where = 'the install folder itself'; ScriptFile = 'C:\Accucut\update.ps1' }
    ) {
        { Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath $ScriptFile } | Should -Throw '*Run the installed update.ps1*Nothing was changed*'
        Should -Invoke Import-AccucutTrustedModule -Times 0 -Exactly
        Should -Invoke Assert-AccucutTrustedPath -Times 0 -Exactly
    }

    It 'stops when it is not run as an administrator, before anything is checked' {
        Mock Test-AccucutScriptAdministrator { $false }
        { Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath 'C:\Accucut\current\update.ps1' } | Should -Throw '*as an administrator*'
        $script:Trace.Count | Should -Be 0
    }

    It 'stops, and loads nothing, when current is not a junction into releases (links are refused)' {
        Mock Get-AccucutTrustedCurrent { throw "'C:\Accucut\current' is not a junction. Refusing to use the install." }
        { Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath 'C:\Accucut\current\update.ps1' } | Should -Throw '*is not a junction*'
        Should -Invoke Import-AccucutTrustedModule -Times 0 -Exactly
    }

    It 'does not load the module when a check of the module, the release folder or a folder above it fails (<Part>)' -ForEach @(
        @{ Part = 'the module'; Match = '*AccucutOps.psm1' }
        @{ Part = 'the release folder'; Match = 'C:\Accucut\releases\old1' }
        @{ Part = 'the script'; Match = '*\update.ps1' }
        @{ Part = 'config'; Match = '*\config' }
        @{ Part = 'logs'; Match = '*\logs' }
    ) {
        $script:FailLike = $Match
        Mock Assert-AccucutTrustedPath { if ($Path -like $script:FailLike) { throw "'$Path' can be changed by S-1-5-32-545, who is not an administrator." } }
        { Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath 'C:\Accucut\current\update.ps1' } | Should -Throw '*can be changed by*'
        Should -Invoke Import-AccucutTrustedModule -Times 0 -Exactly
    }

    It 'does not load the module when the running release holds a link' {
        Mock Assert-AccucutTrustedNoLinks { throw "'C:\Accucut\releases\old1\app' is a link." }
        { Import-AccucutUpdateEnvironment -Root 'C:\Accucut' -ScriptPath 'C:\Accucut\current\update.ps1' } | Should -Throw '*is a link*'
        Should -Invoke Import-AccucutTrustedModule -Times 0 -Exactly
    }
}

Describe 'the service SID before the module is loaded' {
    It 'is the same as the module computes, for both services (the copy in update.ps1 may never drift)' {
        foreach ($name in 'AccucutApp', 'AccucutWorker') {
            Get-AccucutUpdateServiceSid -Name $name | Should -Be (Get-AccucutServiceSid -Name $name)
        }
        Get-AccucutUpdateServiceSid -Name 'TrustedInstaller' | Should -Be 'S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464'
    }
}

Describe 'the release backup (AC-3)' {
    BeforeEach {
        Mock Invoke-AccucutTrustedScript { 0 }
    }

    It 'runs backup.ps1 of the running release through the checked wrapper, with -Reason release' {
        $release = Join-Path $TestDrive ('old-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
        New-Item -ItemType Directory -Path $release | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $release 'backup.ps1'), '# stand-in')
        $script:BackupRelease = $release
        Invoke-AccucutReleaseBackup -Root $TestDrive -OldRelease $release | Should -BeTrue
        Should -Invoke Invoke-AccucutTrustedScript -Times 1 -Exactly -ParameterFilter { $Path -eq (Join-Path $script:BackupRelease 'backup.ps1') -and (($ArgumentList -join ' ') -eq '-Reason release') }
    }

    It 'says there is none when the running release has no backup.ps1, and runs nothing' {
        Invoke-AccucutReleaseBackup -Root $TestDrive -OldRelease (Join-Path $TestDrive 'no-backup-here') | Should -BeFalse
        Should -Invoke Invoke-AccucutTrustedScript -Times 0 -Exactly
    }

    It 'stops the update when the backup fails' {
        $release = Join-Path $TestDrive ('old-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
        New-Item -ItemType Directory -Path $release | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $release 'backup.ps1'), '# stand-in')
        Mock Invoke-AccucutTrustedScript { 3 }
        { Invoke-AccucutReleaseBackup -Root $TestDrive -OldRelease $release } | Should -Throw '*backup.ps1 failed*'
    }
}

Describe 'Invoke-AccucutUpdate (AC-3, AC-4)' {
    BeforeEach {
        $script:Root = Join-Path $TestDrive ('u-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
        $script:Paths = Get-AccucutPaths -Root $script:Root
        $script:OldRelease = Join-Path $script:Paths.Releases 'old1'
        foreach ($directory in $script:Paths.Config, $script:Paths.Services, $script:Paths.Logs, $script:OldRelease) {
            New-Item -ItemType Directory -Path $directory -Force | Out-Null
        }
        [System.IO.File]::WriteAllText($script:Paths.StateFile, '{ "tag": "old1", "nodeExe": "C:\\fake\\node.exe", "port": 3000, "listenAddress": "0.0.0.0" }')
        foreach ($name in 'AccucutApp', 'AccucutWorker') {
            [System.IO.File]::WriteAllText((Join-Path $script:Paths.Services "$name.xml"), "<service>old $name</service>")
            [System.IO.File]::WriteAllBytes((Join-Path $script:Paths.Services "$name.exe"), [System.Text.Encoding]::ASCII.GetBytes("old winsw $name"))
        }
        $script:Zip = Join-Path $TestDrive ('new-' + [guid]::NewGuid().ToString('N').Substring(0, 6) + '.zip')
        [System.IO.File]::WriteAllText($script:Zip, 'a stand-in for the new release zip')
        $script:ZipHash = Get-AccucutTrustedSha256 -Path $script:Zip
        [System.IO.File]::WriteAllText("$($script:Zip).sha256", "$($script:ZipHash)  $(Split-Path -Leaf $script:Zip)`n")
        $script:Waits = 0
        $script:Logged = New-Object System.Collections.Generic.List[string]
        $script:Trace.Clear()

        Mock Assert-AccucutFreeSpace { }
        Mock Invoke-AccucutReleaseBackup { $script:Trace.Add('backup'); return $true }
        Mock Expand-AccucutTrustedPackage { $script:Trace.Add('expand'); return (Join-Path $script:Paths.Releases 'new2') }
        Mock Stop-AccucutServices { $script:Trace.Add('stop') }
        Mock Assert-AccucutTrustedPath { $script:Trace.Add("path:$(Split-Path -Leaf $Path)") }
        Mock Assert-AccucutTrustedNoLinks { $script:Trace.Add('nolinks') }
        Mock Resolve-AccucutTrustedExecutable { $script:Trace.Add("check:$(Split-Path -Leaf $Path)"); return $Path }
        Mock Read-AccucutEnvFile { [ordered]@{ MIGRATE_DATABASE_URL = 'postgresql://accucut_owner:FAKEownerPassword1@127.0.0.1:5432/accucut' } }
        Mock Invoke-AccucutMigration { $script:Trace.Add('migrate'); return [pscustomobject]@{ Deploy = 'migrations applied'; Seed = 'seed ok' } }
        Mock Set-AccucutCurrentRelease { $script:Trace.Add("switch:$Tag") }
        Mock Initialize-AccucutServiceFiles { , @() }
        Mock Update-AccucutServiceProgram { }
        Mock Restore-AccucutServiceFiles { $script:Trace.Add('restore') }
        Mock Start-AccucutServices { $script:Trace.Add('start') }
        Mock Wait-AccucutHealth { $true }
        Mock Get-AccucutHttpStatus { 200 }
        Mock Remove-AccucutOldReleases { , @('older0') }
        Mock Remove-AccucutOldLogs { , @() }
        Mock Write-AccucutLog { $script:Logged.Add($Message) }
        Mock Write-AccucutBatchRightWarning { }
        Mock Grant-AccucutBatchLogonRight { throw 'an update never grants the right' }
        Mock Revoke-AccucutBatchLogonRight { throw 'an update never takes the right away' }
    }

    It 'AC-3: checks the zip, takes the release backup, unpacks the checked copy, stops, checks the new release, migrates, switches, starts, checks health, and keeps the current and the previous release only' {
        Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10
        ($script:Trace -join '|') | Should -Be 'backup|expand|stop|path:new2|nolinks|check:node.exe|migrate|switch:new2|check:AccucutApp.exe|check:AccucutWorker.exe|start'
        # The update only looks at the batch-logon right once, and neither gives nor takes it away (ADR-015 Amendment 3.2).
        Should -Invoke Write-AccucutBatchRightWarning -Times 1 -Exactly
        Should -Invoke Grant-AccucutBatchLogonRight -Times 0 -Exactly
        Should -Invoke Revoke-AccucutBatchLogonRight -Times 0 -Exactly
        Should -Invoke Expand-AccucutTrustedPackage -Times 1 -Exactly -ParameterFilter { $Root -eq $script:Root -and $ZipPath -eq $script:Zip -and $Sha256 -eq $script:ZipHash -and $RefuseTag -eq 'old1' -and $ReplaceExisting }
        Should -Invoke Invoke-AccucutMigration -Times 1 -Exactly -ParameterFilter { $ReleaseDirectory -like '*\releases\new2' -and $MigrateDatabaseUrl -like '*accucut_owner*' }
        Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly -ParameterFilter { $Tag -eq 'old1' }
        Should -Invoke Wait-AccucutHealth -Times 1 -Exactly -ParameterFilter { $Url -eq 'http://127.0.0.1:3000/api/health' }
        Should -Invoke Remove-AccucutOldReleases -Times 1 -Exactly -ParameterFilter { $Keep -contains 'new2' -and $Keep -contains 'old1' -and $Keep.Count -eq 2 }
        (Get-Content -LiteralPath $script:Paths.StateFile -Raw | ConvertFrom-Json).tag | Should -Be 'new2'
        ($script:Logged -join "`n") | Should -BeLike '*Updated to new2 (previous: old1)*'
    }

    It 'resolves node and every WinSW program by full path before they are used, and refreshes only the services whose XML changed' {
        Mock Initialize-AccucutServiceFiles { , @('AccucutApp') }
        Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10
        Should -Invoke Resolve-AccucutTrustedExecutable -Times 1 -Exactly -ParameterFilter { $Path -eq 'C:\fake\node.exe' }
        Should -Invoke Resolve-AccucutTrustedExecutable -Times 1 -Exactly -ParameterFilter { $Path -eq (Join-Path $script:Paths.Services 'AccucutApp.exe') }
        Should -Invoke Resolve-AccucutTrustedExecutable -Times 1 -Exactly -ParameterFilter { $Path -eq (Join-Path $script:Paths.Services 'AccucutWorker.exe') }
        Should -Invoke Update-AccucutServiceProgram -Times 1 -Exactly -ParameterFilter { @($Name) -contains 'AccucutApp' -and @($Name).Count -eq 1 }
    }

    It 'AC-3: a changed zip is refused before the backup, before anything is unpacked and before a service stops' {
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Sha256 ('0' * 64) -Root $script:Root -OldRelease $script:OldRelease } | Should -Throw '*does not match*Nothing was changed*'
        $script:Trace.Count | Should -Be 0
    }

    It 'AC-3: stops before changing anything when the release backup cannot be taken' {
        Mock Invoke-AccucutReleaseBackup { throw 'backup failed on purpose' }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease } | Should -Throw '*backup failed on purpose*'
        Should -Invoke Expand-AccucutTrustedPackage -Times 0 -Exactly
        Should -Invoke Stop-AccucutServices -Times 0 -Exactly
        Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly
    }

    It 'AC-3: no backup script, no update, unless -NoBackup is given on purpose, and then it says so' {
        Mock Invoke-AccucutReleaseBackup { $false }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease } | Should -Throw '*no backup script*Nothing was changed*'
        Should -Invoke Stop-AccucutServices -Times 0 -Exactly
        Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -NoBackup
        Should -Invoke Invoke-AccucutReleaseBackup -Times 1 -Exactly
        Should -Invoke Set-AccucutCurrentRelease -Times 1 -Exactly -ParameterFilter { $Tag -eq 'new2' }
        ($script:Logged -join "`n") | Should -BeLike '*NO BACKUP WAS TAKEN*'
    }

    It 'never reuses an existing release folder: the unpacking is asked to replace it, and refuses the running release' {
        Mock Expand-AccucutTrustedPackage { throw 'Release old1 is already the running release. Nothing was changed.' }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -NoBackup } | Should -Throw '*already the running release*'
        Should -Invoke Stop-AccucutServices -Times 0 -Exactly
        Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly
    }

    It 'a copy of the zip that does not match (the zip was swapped after the first check) stops the update before a service stops' {
        Mock Expand-AccucutTrustedPackage { throw 'The SHA-256 of the copy of the zip does not match. Nothing was installed.' }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -NoBackup } | Should -Throw '*of the copy of the zip does not match*'
        Should -Invoke Stop-AccucutServices -Times 0 -Exactly
        Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly
    }

    It 'AC-4: when health fails, the junction moves back, the previous release starts, and it says "Call your IT person"' {
        Mock Wait-AccucutHealth { $script:Waits++; $script:Waits -ge 2 }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*rolled back to old1*Call your IT person*'
        Should -Invoke Set-AccucutCurrentRelease -Times 1 -Exactly -ParameterFilter { $Tag -eq 'new2' }
        Should -Invoke Set-AccucutCurrentRelease -Times 1 -Exactly -ParameterFilter { $Tag -eq 'old1' }
        Should -Invoke Stop-AccucutServices -Times 2 -Exactly
        Should -Invoke Start-AccucutServices -Times 2 -Exactly
        Should -Invoke Restore-AccucutServiceFiles -Times 1 -Exactly
        Should -Invoke Remove-AccucutOldReleases -Times 0 -Exactly
        ($script:Logged -join "`n") | Should -BeLike '*Rolling back to old1*'
        ($script:Logged -join "`n") | Should -BeLike '*Release old1 is running again*'
        $script:Logged | Should -Contain 'Call your IT person.'
        (Get-Content -LiteralPath $script:Paths.StateFile -Raw | ConvertFrom-Json).tag | Should -Be 'old1'
    }

    It 'AC-4: a new release whose service cannot even start is rolled back the same way' {
        $script:Starts = 0
        Mock Start-AccucutServices { $script:Starts++; if ($script:Starts -eq 1) { throw 'the service did not respond in a timely fashion' } }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*rolled back to old1*Call your IT person*'
        Should -Invoke Set-AccucutCurrentRelease -Times 1 -Exactly -ParameterFilter { $Tag -eq 'old1' }
        Should -Invoke Start-AccucutServices -Times 2 -Exactly
        Should -Invoke Wait-AccucutHealth -Times 1 -Exactly
        ($script:Logged -join "`n") | Should -BeLike '*A service did not start*'
    }

    It 'AC-4: says so loudly when the previous release does not answer either' {
        Mock Wait-AccucutHealth { $false }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*Call your IT person*'
        ($script:Logged -join "`n") | Should -BeLike '*did not answer either. The portal is DOWN*'
    }

    It 'AC-4: when the migrations fail, the junction is not moved and the previous release is started again' {
        Mock Invoke-AccucutMigration { throw 'migration failed on purpose' }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*stopped before the switch*old1 is running again*Call your IT person*'
        Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly
        Should -Invoke Stop-AccucutServices -Times 1 -Exactly
        Should -Invoke Start-AccucutServices -Times 1 -Exactly
        Should -Invoke Remove-AccucutOldReleases -Times 0 -Exactly
    }

    It 'AC-4 (review SQR-02): a failure of Initialize-AccucutServiceFiles after the junction moved is rolled back, with the message' {
        Mock Initialize-AccucutServiceFiles { throw 'the service files could not be written' }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*rolled back to old1*Call your IT person*'
        ($script:Trace -join '|') | Should -BeLike '*switch:new2*stop*switch:old1*restore*start'
        Should -Invoke Stop-AccucutServices -Times 2 -Exactly
        Should -Invoke Start-AccucutServices -Times 1 -Exactly
        Should -Invoke Remove-AccucutOldReleases -Times 0 -Exactly
        $script:Logged | Should -Contain 'Call your IT person.'
        ($script:Logged -join "`n") | Should -BeLike '*the service files could not be written*'
        (Get-Content -LiteralPath $script:Paths.StateFile -Raw | ConvertFrom-Json).tag | Should -Be 'old1'
    }

    It 'AC-4 (review SQR-02): a WinSW program that fails the trust check after the switch is rolled back (the old release starts again)' {
        Mock Resolve-AccucutTrustedExecutable {
            $script:Trace.Add("check:$(Split-Path -Leaf $Path)")
            if ($Path -like '*Accucut*.exe') { throw "'$Path' can be changed by S-1-5-32-545" }
            return $Path
        }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*rolled back to old1*Call your IT person*'
        ($script:Trace -join '|') | Should -BeLike '*switch:new2*switch:old1*restore*start'
        Should -Invoke Start-AccucutServices -Times 1 -Exactly
        $script:Logged | Should -Contain 'Call your IT person.'
    }

    It 'AC-4 (review SQR-02): a failure of the service refresh after the switch is rolled back' {
        Mock Initialize-AccucutServiceFiles { , @('AccucutApp') }
        Mock Update-AccucutServiceProgram { throw 'refresh failed' }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*rolled back to old1*Call your IT person*'
        ($script:Trace -join '|') | Should -BeLike '*switch:new2*switch:old1*restore*start'
        Should -Invoke Start-AccucutServices -Times 1 -Exactly
    }

    It 'AC-4 (review SQR-02): a failure of the junction switch itself is rolled back (the junction may be half moved)' {
        Mock Set-AccucutCurrentRelease { $script:Trace.Add("switch:$Tag"); if ($Tag -eq 'new2') { throw 'the junction could not be moved' } }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*rolled back to old1*Call your IT person*'
        ($script:Trace -join '|') | Should -BeLike '*switch:new2*switch:old1*start'
    }

    It 'AC-4 (review SQR-02): the rollback puts the service XML and the WinSW programs back as they were before the update (the snapshot is of the bytes)' {
        Mock Wait-AccucutHealth { $false }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*Call your IT person*'
        Should -Invoke Restore-AccucutServiceFiles -Times 1 -Exactly -ParameterFilter {
            $Snapshot['AccucutApp'] -eq '<service>old AccucutApp</service>' -and
            [System.Text.Encoding]::ASCII.GetString([byte[]]$ExeSnapshot['AccucutWorker']) -eq 'old winsw AccucutWorker'
        }
    }

    It 'AC-4 (review SQR-02): one failing rollback step never skips starting the previous release, and the message names what failed (<Step>)' -ForEach @(
        @{ Step = 'stopping the services' }
        @{ Step = 'moving the current junction back' }
        @{ Step = 'restoring the service files' }
    ) {
        Mock Wait-AccucutHealth { $false }
        $script:FailStep = $Step
        $script:Stops = 0
        Mock Stop-AccucutServices { $script:Stops++; if ($script:FailStep -eq 'stopping the services' -and $script:Stops -ge 2) { throw 'cannot stop' } }
        Mock Set-AccucutCurrentRelease { if ($script:FailStep -eq 'moving the current junction back' -and $Tag -eq 'old1') { throw 'cannot move back' } }
        Mock Restore-AccucutServiceFiles { if ($script:FailStep -eq 'restoring the service files') { throw 'cannot restore' } }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw "*rollback to old1 was incomplete*$Step*Call your IT person*"
        Should -Invoke Start-AccucutServices -Times 2 -Exactly
        $script:Logged | Should -Contain 'Call your IT person.'
    }

    It 'AC-4 (review SQR-02): when starting the previous release throws in the rollback, the message says so' {
        $script:Starts = 0
        Mock Start-AccucutServices { $script:Starts++; if ($script:Starts -eq 2) { throw 'the old service did not start' } }
        Mock Wait-AccucutHealth { $false }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*Call your IT person*'
        ($script:Logged -join "`n") | Should -BeLike '*DOWN*'
    }

    It 'checks the new release again after it is unpacked and the services are stopped: a link or a changed permission stops the update, with no migration and the old release running again' {
        Mock Assert-AccucutTrustedNoLinks { throw "'C:\Accucut\releases\new2\app' is a link." }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*stopped before the switch*Call your IT person*'
        Should -Invoke Invoke-AccucutMigration -Times 0 -Exactly
        Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly
        Should -Invoke Start-AccucutServices -Times 1 -Exactly
        Mock Assert-AccucutTrustedPath { throw "'C:\Accucut\releases\new2' can be changed by S-1-5-32-545" }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*stopped before the switch*'
        Should -Invoke Invoke-AccucutMigration -Times 0 -Exactly
    }

    It 'refuses a node.exe that fails the trust check, with no migration and the old release running again' {
        Mock Resolve-AccucutTrustedExecutable { throw "'C:\fake\node.exe' can be changed by S-1-5-32-545" }
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease -HealthTimeoutSeconds 10 } | Should -Throw '*stopped before the switch*'
        Should -Invoke Invoke-AccucutMigration -Times 0 -Exactly
        Should -Invoke Start-AccucutServices -Times 1 -Exactly
    }

    It 'stops when nothing is installed, and when no zip is given' {
        { Invoke-AccucutUpdate -Root $script:Root -OldRelease $script:OldRelease } | Should -Throw '*Give the new release zip*'
        Remove-Item -LiteralPath $script:Paths.StateFile
        { Invoke-AccucutUpdate -ZipPath $script:Zip -Root $script:Root -OldRelease $script:OldRelease } | Should -Throw '*Run install.ps1 first*'
    }
}

Describe 'Restore-AccucutServiceFiles puts the service files back as they were' {
    It 'rewrites a changed XML and refreshes that service, and leaves an unchanged one alone' {
        $root = Join-Path $TestDrive ('r-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
        $paths = Get-AccucutPaths -Root $root
        New-Item -ItemType Directory -Path $paths.Services -Force | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $paths.Services 'AccucutApp.xml'), '<service>new</service>')
        [System.IO.File]::WriteAllText((Join-Path $paths.Services 'AccucutWorker.xml'), '<service>same</service>')
        Mock Update-AccucutServiceProgram { }
        Restore-AccucutServiceFiles -Paths $paths -Snapshot @{ AccucutApp = '<service>old</service>'; AccucutWorker = '<service>same</service>' }
        (Get-Content -LiteralPath (Join-Path $paths.Services 'AccucutApp.xml') -Raw) | Should -Be '<service>old</service>'
        Should -Invoke Update-AccucutServiceProgram -Times 1 -Exactly -ParameterFilter { @($Name) -contains 'AccucutApp' }
        Should -Invoke Update-AccucutServiceProgram -Times 0 -Exactly -ParameterFilter { @($Name) -contains 'AccucutWorker' }
    }
}

Describe 'a release with a different WinSW program rolls back to the old bytes (ADR-015 Amendment 2.1, review SQR-09)' {
    BeforeEach {
        $script:RestoreRoot = Join-Path $TestDrive ('w-' + [guid]::NewGuid().ToString('N').Substring(0, 6))
        $script:RestorePaths = Get-AccucutPaths -Root $script:RestoreRoot
        New-Item -ItemType Directory -Path $script:RestorePaths.Services -Force | Out-Null
        $script:OldExe = [System.Text.Encoding]::ASCII.GetBytes('the old winsw program')
        $script:NewExe = [System.Text.Encoding]::ASCII.GetBytes('the new release brought another winsw program')
        foreach ($name in 'AccucutApp', 'AccucutWorker') {
            [System.IO.File]::WriteAllText((Join-Path $script:RestorePaths.Services "$name.xml"), "<service>$name</service>")
            [System.IO.File]::WriteAllBytes((Join-Path $script:RestorePaths.Services "$name.exe"), $script:OldExe)
        }
        $script:Trace.Clear()
        Mock Resolve-AccucutTrustedExecutable { $script:Trace.Add("check:$(Split-Path -Leaf $Path)"); return $Path }
        Mock Update-AccucutServiceProgram { $script:Trace.Add("refresh:$(@($Name) -join ',')") }
    }

    It 'writes back the old program, trust-checks it, and only then refreshes that service; the program that did not change is left alone' {
        [System.IO.File]::WriteAllBytes((Join-Path $script:RestorePaths.Services 'AccucutApp.exe'), $script:NewExe)
        $xml = @{ AccucutApp = '<service>AccucutApp</service>'; AccucutWorker = '<service>AccucutWorker</service>' }
        $exe = @{ AccucutApp = $script:OldExe; AccucutWorker = $script:OldExe }
        Restore-AccucutServiceFiles -Paths $script:RestorePaths -Snapshot $xml -ExeSnapshot $exe
        [System.Convert]::ToBase64String([System.IO.File]::ReadAllBytes((Join-Path $script:RestorePaths.Services 'AccucutApp.exe'))) | Should -Be ([System.Convert]::ToBase64String($script:OldExe))
        ($script:Trace -join '|') | Should -Be 'check:AccucutApp.exe|refresh:AccucutApp'
    }

    It 'does nothing when neither the XML nor the program changed' {
        $xml = @{ AccucutApp = '<service>AccucutApp</service>'; AccucutWorker = '<service>AccucutWorker</service>' }
        $exe = @{ AccucutApp = $script:OldExe; AccucutWorker = $script:OldExe }
        Restore-AccucutServiceFiles -Paths $script:RestorePaths -Snapshot $xml -ExeSnapshot $exe
        $script:Trace.Count | Should -Be 0
    }

    It 'writes back a program that was deleted, and one that was changed together with its XML, with a single refresh each' {
        Remove-Item -LiteralPath (Join-Path $script:RestorePaths.Services 'AccucutWorker.exe')
        [System.IO.File]::WriteAllBytes((Join-Path $script:RestorePaths.Services 'AccucutApp.exe'), $script:NewExe)
        [System.IO.File]::WriteAllText((Join-Path $script:RestorePaths.Services 'AccucutApp.xml'), '<service>changed</service>')
        $xml = @{ AccucutApp = '<service>AccucutApp</service>'; AccucutWorker = '<service>AccucutWorker</service>' }
        $exe = @{ AccucutApp = $script:OldExe; AccucutWorker = $script:OldExe }
        Restore-AccucutServiceFiles -Paths $script:RestorePaths -Snapshot $xml -ExeSnapshot $exe
        [System.Convert]::ToBase64String([System.IO.File]::ReadAllBytes((Join-Path $script:RestorePaths.Services 'AccucutWorker.exe'))) | Should -Be ([System.Convert]::ToBase64String($script:OldExe))
        [System.Convert]::ToBase64String([System.IO.File]::ReadAllBytes((Join-Path $script:RestorePaths.Services 'AccucutApp.exe'))) | Should -Be ([System.Convert]::ToBase64String($script:OldExe))
        (Get-Content -LiteralPath (Join-Path $script:RestorePaths.Services 'AccucutApp.xml') -Raw) | Should -Be '<service>AccucutApp</service>'
        @($script:Trace | Where-Object { $_ -like 'refresh:*' }).Count | Should -Be 2
    }

    It 'stops, so that the caller says so, when a program that was written back fails the trust check' {
        [System.IO.File]::WriteAllBytes((Join-Path $script:RestorePaths.Services 'AccucutApp.exe'), $script:NewExe)
        Mock Resolve-AccucutTrustedExecutable { throw "'$Path' can be changed by S-1-5-32-545" }
        $xml = @{ AccucutApp = '<service>AccucutApp</service>' }
        { Restore-AccucutServiceFiles -Paths $script:RestorePaths -Snapshot $xml -ExeSnapshot @{ AccucutApp = $script:OldExe } } | Should -Throw '*can be changed by*'
        Should -Invoke Update-AccucutServiceProgram -Times 0 -Exactly
    }
}

Describe 'Start-AccucutServicesAndCheck always lets the caller reach its rollback' {
    It 'returns false, and logs a warning, when a service does not start; and the health answer otherwise' {
        Mock Write-AccucutLog { }
        Mock Start-AccucutServices { throw 'the service did not respond in a timely fashion' }
        Start-AccucutServicesAndCheck -HealthUrl 'http://127.0.0.1:3000/api/health' -TimeoutSeconds 10 | Should -BeFalse
        Should -Invoke Write-AccucutLog -Times 1 -Exactly -ParameterFilter { $Level -eq 'Warning' }
        Mock Start-AccucutServices { }
        Mock Wait-AccucutHealth { $true }
        Start-AccucutServicesAndCheck -HealthUrl 'http://127.0.0.1:3000/api/health' -TimeoutSeconds 10 | Should -BeTrue
    }
}

Describe 'the update warns when AccucutBackup lost the batch-logon right, and still completes (ADR-015 Amendment 3.2)' {
    BeforeEach {
        $script:Warned = New-Object System.Collections.Generic.List[string]
        Mock Write-AccucutLog { if ($Level -eq 'Warning') { $script:Warned.Add($Message) } }
    }

    It 'says nothing when the account still holds the right' {
        Mock Get-AccucutBackupAccountSid { 'S-1-5-21-1-2-3-1005' }
        Mock Get-AccucutRightHolder { @('S-1-5-32-544', 'S-1-5-21-1-2-3-1005') }
        Write-AccucutBatchRightWarning
        $script:Warned.Count | Should -Be 0
    }

    It 'warns, without stopping, when the right is missing' {
        Mock Get-AccucutBackupAccountSid { 'S-1-5-21-1-2-3-1005' }
        Mock Get-AccucutRightHolder { @('S-1-5-32-544', 'S-1-5-32-551') }
        { Write-AccucutBatchRightWarning } | Should -Not -Throw
        $script:Warned.Count | Should -Be 1
        $script:Warned[0] | Should -BeLike "The weekly backup cannot log on: AccucutBackup no longer has 'Log on as a batch job'*"
    }

    It 'warns, without stopping, when the account or the policy cannot be read' {
        Mock Get-AccucutBackupAccountSid { throw "The local account 'AccucutBackup' does not exist on this server" }
        { Write-AccucutBatchRightWarning } | Should -Not -Throw
        $script:Warned.Count | Should -Be 1
        $script:Warned[0] | Should -BeLike '*Could not check that AccucutBackup still has*'
    }

    It 'only reads: it calls neither the grant nor the revoke' {
        Mock Get-AccucutBackupAccountSid { 'S-1-5-21-1-2-3-1005' }
        Mock Get-AccucutRightHolder { @() }
        Mock Grant-AccucutBatchLogonRight { throw 'must not grant' }
        Mock Revoke-AccucutBatchLogonRight { throw 'must not revoke' }
        { Write-AccucutBatchRightWarning } | Should -Not -Throw
    }
}

Describe 'Invoke-AccucutLockedUpdate: the update runs under the deploy lock (DEF-163)' {
    BeforeAll {
        . (Join-Path $PSScriptRoot 'DeployLock.TestSupport.ps1')
        # The real functions, taken before any test mocks them.
        $script:RealEnter = (Get-Command -Name Enter-AccucutDeployLock -CommandType Function).ScriptBlock
        $script:RealExit = (Get-Command -Name Exit-AccucutDeployLock -CommandType Function).ScriptBlock
    }

    BeforeEach {
        $script:Trace.Clear()
        $script:LockPath = New-TestDeployLockPath
        Mock Enter-AccucutDeployLock { $script:Trace.Add('lock'); $script:AskedLockPath = $Path; & $script:RealEnter -Path $script:LockPath }
        Mock Exit-AccucutDeployLock { $script:Trace.Add('unlock'); & $script:RealExit -Lock $Lock }
        # Everything that would change something.
        Mock Invoke-AccucutReleaseBackup { $script:Trace.Add('backup'); return $true }
        Mock Stop-AccucutServices { $script:Trace.Add('stop') }
        Mock Expand-AccucutTrustedPackage { $script:Trace.Add('expand') }
        Mock Invoke-AccucutMigration { $script:Trace.Add('migrate') }
        Mock Set-AccucutCurrentRelease { $script:Trace.Add('switch') }
    }

    It 'takes the lock first, runs the update, and lets the lock go: lock, update, unlock' {
        Mock Invoke-AccucutUpdate { $script:Trace.Add('update:' + $Root + '|' + $OldRelease + '|' + $HealthTimeoutSeconds + '|' + $NoBackup.IsPresent) }
        Invoke-AccucutLockedUpdate -ZipPath 'C:\z\new.zip' -Root 'C:\Accucut' -OldRelease 'C:\Accucut\releases\old1' -NoBackup -HealthTimeoutSeconds 60
        ($script:Trace -join ',') | Should -Be 'lock,update:C:\Accucut|C:\Accucut\releases\old1|60|True,unlock'
        $script:AskedLockPath | Should -Be 'C:\Accucut\deploy.lock'
        Test-DeployLockFree -Path $script:LockPath | Should -BeTrue
    }

    It 'lets the lock go when the update fails, and the error still reaches the caller' {
        Mock Invoke-AccucutUpdate { $script:Trace.Add('update'); throw 'the update failed on purpose' }
        { Invoke-AccucutLockedUpdate -ZipPath 'C:\z\new.zip' -Root 'C:\Accucut' -OldRelease 'C:\Accucut\releases\old1' } | Should -Throw '*the update failed on purpose*'
        ($script:Trace -join ',') | Should -Be 'lock,update,unlock'
        Test-DeployLockFree -Path $script:LockPath | Should -BeTrue
    }

    It 'stops with nothing changed when an install, update or restore holds the lock: no backup, unpack, stop, migration or switch, and the holder keeps the lock' {
        $holder = Start-TestHeldDeployLock -Path $script:LockPath
        try {
            { Invoke-AccucutLockedUpdate -ZipPath 'C:\z\new.zip' -Root 'C:\nowhere' -OldRelease 'C:\nowhere\releases\old1' } | Should -Throw '*Another install, update or restore is running*Nothing was changed*'
            ($script:Trace -join ',') | Should -Be 'lock'
            Should -Invoke Invoke-AccucutReleaseBackup -Times 0 -Exactly
            Should -Invoke Stop-AccucutServices -Times 0 -Exactly
            Should -Invoke Expand-AccucutTrustedPackage -Times 0 -Exactly
            Should -Invoke Invoke-AccucutMigration -Times 0 -Exactly
            Should -Invoke Set-AccucutCurrentRelease -Times 0 -Exactly
            Test-DeployLockFree -Path $script:LockPath | Should -BeFalse
        }
        finally { Stop-TestHeldDeployLock -Holder $holder }
    }

    It 'is what the script runs: the script body calls Invoke-AccucutLockedUpdate, which takes the lock before Invoke-AccucutUpdate and lets it go in a finally block' {
        $text = Get-Content -LiteralPath (Join-Path $script:WindowsDirectory 'update.ps1') -Raw
        $main = $text.Substring($text.IndexOf('if ($MyInvocation.InvocationName -ne'))
        $main | Should -Match 'Invoke-AccucutLockedUpdate'
        $main | Should -Not -Match 'Invoke-AccucutUpdate\b'
        $function = [regex]::Match($text, '(?s)function Invoke-AccucutLockedUpdate \{.*?\r?\n\}\r?\n').Value
        $function | Should -Not -BeNullOrEmpty
        $function.IndexOf('Enter-AccucutDeployLock') | Should -BeGreaterThan 0
        $function.IndexOf('Invoke-AccucutUpdate -ZipPath') | Should -BeGreaterThan $function.IndexOf('Enter-AccucutDeployLock')
        $function.IndexOf('Exit-AccucutDeployLock') | Should -BeGreaterThan $function.IndexOf('finally')
    }

    It 'keeps the lock outside the byte-identical trust block: the block does not mention it' {
        $text = Get-Content -LiteralPath (Join-Path $script:WindowsDirectory 'update.ps1') -Raw
        $block = [regex]::Match($text, '(?s)# >>> ACCUCUT TRUST BLOCK v1.*# <<< ACCUCUT TRUST BLOCK v1').Value
        $block | Should -Not -BeNullOrEmpty
        $block | Should -Not -Match 'DeployLock|Mutex'
    }
}
