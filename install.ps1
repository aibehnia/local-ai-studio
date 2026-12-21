$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (!(Get-Command node -ErrorAction SilentlyContinue)) { throw "Install Node.js 22+ from https://nodejs.org first." }
node -e 'if(+process.versions.node.split(".")[0]<22){process.exit(1)}'
if ($LASTEXITCODE -ne 0) { throw "Node.js 22+ is required." }
npm.cmd install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed." }
npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw "Checks failed." }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw "Build failed." }
Write-Host "Open http://localhost:8080 in Chrome or Edge. Keep this terminal open."
npm.cmd start
