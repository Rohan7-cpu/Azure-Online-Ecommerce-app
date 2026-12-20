# Starts both CloudMart Backend (http://localhost:5000) and Frontend (http://localhost:3000)
# in separate PowerShell windows for local testing and demo recording.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting CloudMart Backend API on http://localhost:5000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; npm start"

Start-Sleep -Seconds 2

Write-Host "Starting CloudMart Frontend UI on http://localhost:3000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm run dev"

Start-Sleep -Seconds 3
Start-Process "http://localhost:3000"
Write-Host "CloudMart is running! Frontend: http://localhost:3000 | Backend Health: http://localhost:5000/health/ready" -ForegroundColor Yellow
