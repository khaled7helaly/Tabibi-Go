# Launches BOTH Tabibi Go backends at the same time, each in its own PowerShell window.
# The two servers stay completely independent (own code, own port, own process); this script
# only opens two windows - it does not merge the applications.
#
#   Client API  ->  http://localhost:5000
#   Admin  API  ->  http://localhost:5001
#
# Run from anywhere:   powershell -ExecutionPolicy Bypass -File .\scripts\start-both.ps1

$root = Split-Path -Parent $PSScriptRoot

$clientScript = Join-Path $root 'scripts\start-client.ps1'
$adminScript = Join-Path $root 'scripts\start-admin.ps1'

Write-Host 'Opening the Client API window (port 5000)...' -ForegroundColor Cyan
Start-Process powershell -ArgumentList '-NoExit', '-ExecutionPolicy', 'Bypass', '-File', $clientScript

Write-Host 'Opening the Admin API window (port 5001)...' -ForegroundColor Cyan
Start-Process powershell -ArgumentList '-NoExit', '-ExecutionPolicy', 'Bypass', '-File', $adminScript

Write-Host 'Both backend windows launched. Close a window (or Ctrl+C in it) to stop that server.' -ForegroundColor Green
