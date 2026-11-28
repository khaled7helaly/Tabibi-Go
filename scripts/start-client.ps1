# Starts the Tabibi Go CLIENT API (patient/provider backend) on its own port.
# This is one of the two independent servers: its own Express app, its own routes,
# controllers, middleware, authentication, package.json and .env. Port: 5000.
#
# Run from anywhere:   powershell -ExecutionPolicy Bypass -File .\scripts\start-client.ps1

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot          # repo root (parent of .\scripts)
$clientApi = Join-Path $root 'apps\client\api'

Write-Host "Starting Client API from $clientApi (expects PORT=5000 in apps/client/api/.env)" -ForegroundColor Cyan

Push-Location $clientApi
try {
    if (-not (Test-Path 'node_modules')) {
        Write-Host 'node_modules missing - running npm install...' -ForegroundColor Yellow
        npm install
    }
    npm start
}
finally {
    Pop-Location
}
