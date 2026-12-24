# Regista (ou remove) a tarefa diaria do Task Scheduler do Windows para a
# recolha automatica AXIS // 3D. Corre numa consola PowerShell normal; se o
# Windows pedir elevacao, abre o PowerShell como Administrador.
#
#   powershell -ExecutionPolicy Bypass -File scripts\register-daily-task.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\register-daily-task.ps1 -Time 04:15
#   powershell -ExecutionPolicy Bypass -File scripts\register-daily-task.ps1 -ExtraArgs "--no-images"
#   powershell -ExecutionPolicy Bypass -File scripts\register-daily-task.ps1 -DryRun
#   powershell -ExecutionPolicy Bypass -File scripts\register-daily-task.ps1 -Unregister

param(
  [string]$Time = '03:30',
  [string]$TaskName = 'AXIS3D-RecolhaDiaria',
  [string]$ExtraArgs = '',
  [switch]$Unregister,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$wrapper = Join-Path $PSScriptRoot 'run-daily.cmd'

if ($Unregister) {
  if ($DryRun) {
    Write-Host "Unregister-ScheduledTask -TaskName '$TaskName' -Confirm:`$false"
    exit 0
  }
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Host "Tarefa '$TaskName' removida."
  exit 0
}

if ($Time -notmatch '^([01]\d|2[0-3]):[0-5]\d$') {
  throw "Hora invalida '$Time': usa HH:mm (24h), por exemplo 03:30."
}
if (-not (Test-Path -LiteralPath $wrapper)) {
  throw "Nao encontrei $wrapper"
}

$argument = "-NoProfile -ExecutionPolicy Bypass -File `"$wrapper`""
if ($ExtraArgs.Trim()) { $argument += " $($ExtraArgs.Trim())" }

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $argument -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Hours 6)

if ($DryRun) {
  Write-Host "Tarefa:   $TaskName"
  Write-Host "Quando:   todos os dias as $Time"
  Write-Host "Pasta:    $root"
  Write-Host "Acao:     powershell.exe $argument"
  Write-Host "Log:      .cache\logs\task.log"
  exit 0
}

Register-ScheduledTask `
  -TaskName $TaskName `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description 'AXIS // 3D - recolha diaria de catalogo, fichas e imagens' `
  -Force | Out-Null

Write-Host "Tarefa '$TaskName' agendada para todos os dias as $Time."
Write-Host "Ver estado:  Get-ScheduledTask -TaskName '$TaskName' | Get-ScheduledTaskInfo"
Write-Host "Correr ja:   Start-ScheduledTask -TaskName '$TaskName'"
Write-Host "Log:         .cache\logs\task.log e .cache\logs\collect-latest.json"
