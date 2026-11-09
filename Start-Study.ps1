# Start-Study.ps1 - open the study agent for a certification, with context loaded.
#
#   .\Start-Study.ps1                       # SAPC03, starts the resume flow
#   .\Start-Study.ps1 -Cert PL300           # a different workspace
#   .\Start-Study.ps1 -Resume               # continue the last session instead of a new one
#   .\Start-Study.ps1 -DryRun               # print the command, launch nothing
#
# Why this exists: the coaching loop (cert_ask) runs in the TERMINAL, not the browser.
# The web console is the reading/practice surface; the terminal is where you get quizzed.
#
# What happens on launch:
#   1. pi loads the cert-coach extension (the cert_* tools).
#   2. The repo's AGENTS.md is read automatically (project instructions).
#   3. The agent is told to start that certification, which makes it read the skill,
#      the cert's CONTEXT.md and GLOSSARY.md, then run cert_status before asking anything.

[CmdletBinding()]
param(
  [string]$Cert = "SAPC03",
  [switch]$Resume,
  [string]$Model,
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$root = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
Set-Location $root

function Fail($m) { Write-Host ""; Write-Host "ERROR: $m" -ForegroundColor Red; exit 1 }

# ---- 1. workspace sanity ----------------------------------------------------
$certDir = Join-Path $root $Cert
if (-not (Test-Path $certDir)) {
  $available = Get-ChildItem $root -Directory |
    Where-Object { Test-Path (Join-Path $_.FullName "cert_meta.json") } |
    Select-Object -ExpandProperty Name
  Fail "Workspace '$Cert' not found in $root. Available: $($available -join ', ')"
}
foreach ($f in @("cert_meta.json", "dag.json", "bank.json", "theory.md")) {
  if (-not (Test-Path (Join-Path $certDir $f))) { Fail "Workspace '$Cert' is incomplete: $f is missing." }
}

$extension = Join-Path $root ".pi\extensions\cert-coach.ts"
if (-not (Test-Path $extension)) { Fail "Extension not found: $extension" }

# ---- 2. pi available? -------------------------------------------------------
$pi = Get-Command pi -ErrorAction SilentlyContinue
if (-not $pi) { Fail "pi was not found on PATH. Install it, or run: node <path-to-pi>/cli.js --extension ./.pi/extensions/cert-coach.ts" }

# ---- 3. is a web console holding the quiz lock? -----------------------------
$lock = Join-Path $root ".cert-coach\web.lock"
if (Test-Path $lock) {
  try {
    $info = Get-Content $lock -Raw | ConvertFrom-Json
    $alive = Get-Process -Id $info.pid -ErrorAction SilentlyContinue
    if ($alive) {
      Write-Host ""
      Write-Host "NOTE: a web console is running (pid $($info.pid), cert $($info.cert))." -ForegroundColor Yellow
      Write-Host "      One surface grades at a time: cert_ask in the terminal will refuse while it runs." -ForegroundColor Yellow
      Write-Host "      Close the console, or use it for reading and come back here to be quizzed." -ForegroundColor Yellow
    } else {
      Remove-Item $lock -Force -ErrorAction SilentlyContinue
    }
  } catch { Remove-Item $lock -Force -ErrorAction SilentlyContinue }
}

# ---- 4. build the command ---------------------------------------------------
$prompt = "Study $Cert. Start by reading this cert's CONTEXT.md and GLOSSARY.md, then run cert_status and tell me where I stand in plain language. Do not use codes I have not been given. Then ask me which resume action to take."
$args = @("--extension", $extension)
if ($Model) { $args += @("--model", $Model) }
if ($Resume) { $args += "--continue" }
$args += @("--", $prompt)

Write-Host ""
Write-Host "workspace : $Cert" -ForegroundColor DarkGray
Write-Host "extension : .pi\extensions\cert-coach.ts" -ForegroundColor DarkGray
if ($Resume) { Write-Host "session   : continuing the most recent one" -ForegroundColor DarkGray }
Write-Host ""
Write-Host "Starting the study agent. Useful things to type once it is up:" -ForegroundColor Green
Write-Host "  'quiz me'            -> one question at a time (cert_ask)"
Write-Host "  'where am I weak'    -> readiness, coverage, weakest topic"
Write-Host "  'teach me <topic>'   -> a lesson, then a check question"
Write-Host "  '/cert'              -> status"
Write-Host ""

if ($DryRun) {
  Write-Host "DRY RUN - would execute:" -ForegroundColor Yellow
  Write-Host ("  pi " + ($args -join " "))
  exit 0
}

& $pi.Source @args
exit $LASTEXITCODE
