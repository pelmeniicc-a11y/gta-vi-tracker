$ErrorActionPreference = 'Stop'
$bridgeDir = Split-Path -Parent $PSScriptRoot
$nodePath = (Get-Command node).Source
$scriptPath = Join-Path $bridgeDir 'src\index.ts'
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute $nodePath -Argument ('--env-file="' + (Join-Path $bridgeDir '.env') + '" "' + $scriptPath + '"') -WorkingDirectory $bridgeDir
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -RestartCount 10 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -StartWhenAvailable
Register-ScheduledTask -TaskName 'Pelmeniicc Printer Bridge' -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'Private outbound printer bridge for the personal wiki' -Force
Write-Host 'Installed. It starts at your next sign-in. Start now with: Start-ScheduledTask -TaskName "Pelmeniicc Printer Bridge"'
