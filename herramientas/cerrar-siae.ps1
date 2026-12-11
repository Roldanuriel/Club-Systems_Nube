param([string]$InstallDir = "$env:LOCALAPPDATA\SIAE")
$ErrorActionPreference = "SilentlyContinue"
$node = Join-Path $InstallDir "runtime\node.exe"
Get-Process -Name "SIAE" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
$procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
  $_.Name -ieq 'node.exe' -and (
    ($_.ExecutablePath -and $_.ExecutablePath -ieq $node) -or
    ($_.CommandLine -and ($_.CommandLine -like '*siae-launcher.cjs*' -or $_.CommandLine -like '*.output*server*index.mjs*'))
  )
}
foreach ($p in $procs) { try { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue } catch {} }
Start-Sleep -Milliseconds 1500
