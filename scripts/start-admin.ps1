# Starts the Tabibi Go ADMIN API (admin dashboard backend) on its own port.
# This is the other independent server: its own Express app, its own routes,
# controllers, middleware, authentication, package.json and config.env. Port: 5001.
#
# Run from anywhere:   powershell -ExecutionPolicy Bypass -File .\scripts\start-admin.ps1

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot          # repo root (parent of .\scripts)
$adminApi = Join-Path $root 'apps\admin\api'

Write-Host "Starting Admin API from $adminApi (expects PORT=5001 in apps/admin/api/config.env)" -ForegroundColor Cyan

Push-Location $adminApi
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
