# Start-CertCoach.ps1 - one-command launcher for the certification coach console.
#
#   .\Start-CertCoach.ps1                          # DP600, random port, opens the browser
#   .\Start-CertCoach.ps1 -Cert DATABRICKSDA       # pick a workspace
#   .\Start-CertCoach.ps1 -Port 5600 -NoOpen       # fixed port, do not open a browser
#   .\Start-CertCoach.ps1 -BindHost 0.0.0.0        # let other machines on the LAN connect
#                                                  # (needs a firewall rule; see below)
#
# Needs Node.js >= 22.19. No API key is required to study; only the optional teaching
# chat needs a provider key (see README.md "Model setup").
#
# If PowerShell refuses to run this file ("running scripts is disabled"), use:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\Start-CertCoach.ps1
# A copy downloaded from the internet can also be blocked by Windows; then run:
#   Unblock-File .\Start-CertCoach.ps1

[CmdletBinding()]
param(
  [string]$Cert = "DP600",
  [int]$Port = 0,
  [string]$BindHost = "127.0.0.1",
  [switch]$WithChat,
  [switch]$WithLogs,
  [switch]$NoOpen,
  [switch]$SkipInstall,
  [string]$Pi
)

$ErrorActionPreference = "Stop"
$root = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
Set-Location $root

function Fail($message) {
  Write-Host ""
  Write-Host "ERROR: $message" -ForegroundColor Red
  exit 1
}

# ---- 1. Node.js -------------------------------------------------------------
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  Fail "Node.js was not found on PATH. Install Node.js 22.19 or newer from https://nodejs.org and reopen PowerShell."
}
$nodeVersion = (& node --version).Trim().TrimStart("v")
$minVersion = [version]"22.19.0"
if ([version]$nodeVersion -lt $minVersion) {
  Fail "Node.js $nodeVersion is too old; 22.19.0 or newer is required."
}
Write-Host "node $nodeVersion" -ForegroundColor DarkGray

# ---- 2. Workspace check -----------------------------------------------------
$certDir = Join-Path $root $Cert
$required = @("cert_meta.json", "dag.json", "bank.json", "theory.md")
if (-not (Test-Path $certDir)) {
  $available = Get-ChildItem $root -Directory |
    Where-Object { Test-Path (Join-Path $_.FullName "cert_meta.json") } |
    Select-Object -ExpandProperty Name
  Fail "Workspace '$Cert' not found in $root. Available: $($available -join ', ')"
}
foreach ($file in $required) {
  if (-not (Test-Path (Join-Path $certDir $file))) {
    Fail "Workspace '$Cert' is incomplete: $file is missing."
  }
}
Write-Host "workspace $Cert" -ForegroundColor DarkGray

# ---- 3. Dependencies --------------------------------------------------------
$needsInstall = -not (Test-Path (Join-Path $root "node_modules\@earendil-works"))
if ($needsInstall -and -not $SkipInstall) {
  $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if (-not $npm) { $npm = Get-Command npm -ErrorAction SilentlyContinue }
  if (-not $npm) { Fail "npm was not found on PATH, so dependencies cannot be installed." }
  Write-Host "Installing dependencies (first run, about a minute)..." -ForegroundColor Cyan
  # npm writes warnings to stderr; PowerShell 5.1 turns that into red "NativeCommandError"
  # text even on success. Judge by the exit code, not by the colour.
  & $npm.Source install --omit=dev --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { Fail "npm install failed with exit code $LASTEXITCODE." }
}
if (-not (Test-Path (Join-Path $root "node_modules\@earendil-works"))) {
  Fail "Dependencies are missing. Run: npm.cmd install"
}

# ---- 4. Launch --------------------------------------------------------------
$launcher = Join-Path $root "web\bin\cert-coach-web.mjs"
if (-not (Test-Path $launcher)) { Fail "Launcher not found: $launcher" }

$cliArgs = @($launcher, "--cert", $Cert, "--workspace", $root, "--port", "$Port", "--host", $BindHost)
if ($WithChat) { $cliArgs += "--with-chat" }
if ($WithLogs) { $cliArgs += "--with-logs" }
if ($BindHost -ne "127.0.0.1" -and $BindHost -ne "localhost") {
  Write-Host ""
  Write-Host "NOTE: binding to $BindHost exposes this console (and its question bank) to your network." -ForegroundColor Yellow
  Write-Host "      Windows Firewall must allow inbound TCP $Port, e.g. in an elevated PowerShell:" -ForegroundColor Yellow
  Write-Host "        New-NetFirewallRule -DisplayName 'Cert Coach' -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Public" -ForegroundColor Yellow
}
if ($NoOpen) { $cliArgs += "--no-open" }
if ($Pi) { $cliArgs += @("--pi", $Pi) }

Write-Host ""
Write-Host "Starting the coach. Open the URL printed below, then start with the 20-question Probe." -ForegroundColor Green
Write-Host "Press Ctrl+C to stop." -ForegroundColor DarkGray
Write-Host ""

& node @cliArgs
exit $LASTEXITCODE
