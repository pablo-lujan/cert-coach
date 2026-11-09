# Internal shareable workspace export (colleague tier).
# Includes the engine, the tools, docs and the cert banks/raw/images so a colleague
# can study the same material. Excludes owner-only state: progress.json, study logs,
# .cert-coach/, keys, node_modules, sim run artifacts.
# The public tier is `npm pack` (no banks). See HANDOFF.md section 4.
param(
  [string]$Repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path,
  [string]$Out,
  [switch]$KeepProgress
)

$stamp = Get-Date -Format "yyyyMMdd-HHmm"
if (-not $Out) {
  $desktop = [Environment]::GetFolderPath("Desktop")
  if (-not $desktop) { $desktop = $Repo }
  $Out = Join-Path $desktop "cert-coach-private-$stamp.zip"
}
$stage = Join-Path $env:TEMP "cert-coach-private-$stamp"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force $stage | Out-Null

$items = @(
  "AGENTS.md", "README.md", "EERO_PORT.md", "BROWSER_CERT_CREATION.md", "LICENSE", "package.json",
  "Start-CertCoach.ps1",
  ".pi", "engine", "web", "tests", "docs", "sim", "steward", "HANDOFF.md",
  "DP600", "PL300", "DATABRICKSDA", "SAPC03"
)
$copied = 0
foreach ($item in $items) {
  $src = Join-Path $Repo $item
  if (Test-Path $src) {
    Copy-Item $src (Join-Path $stage $item) -Recurse -Force
    $copied++
  }
}
# A silent empty archive is worse than a failed export: assert the repo root resolved.
if (-not (Test-Path (Join-Path $stage "AGENTS.md"))) {
  throw "Staging is empty - repo root resolved to '$Repo'. Check the `$Repo default."
}
# Never ship dependencies; they are reinstalled on the other PC.
Get-ChildItem $stage -Recurse -Directory -Filter "node_modules" -ErrorAction SilentlyContinue |
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

# Simulation run artifacts and scratch files are regenerable and bulky.
foreach ($junk in @("sim\runs", "tmp", ".git", "_backups")) {
  $path = Join-Path $stage $junk
  if (Test-Path $path) { Remove-Item $path -Recurse -Force -ErrorAction SilentlyContinue }
}
Get-ChildItem $stage -Recurse -Directory -Filter ".cert-coach" -ErrorAction SilentlyContinue |
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue

# Reset learner state in the archive (not in the real workspace) unless asked.
if (-not $KeepProgress) {
  foreach ($cert in @("DP600", "PL300", "DATABRICKSDA", "SAPC03")) {
    $certDir = Join-Path $stage $cert
    if (-not (Test-Path $certDir)) { continue }
    $metaPath = Join-Path $certDir "cert_meta.json"
    $bankPath = Join-Path $certDir "bank.json"
    if (-not (Test-Path $metaPath) -or -not (Test-Path $bankPath)) { continue }
    try {
      $meta = Get-Content $metaPath -Raw | ConvertFrom-Json
      $bank = Get-Content $bankPath -Raw | ConvertFrom-Json
      $itemsByQid = [ordered]@{}
      foreach ($q in $bank) {
        if (-not $q.id) { continue }
        $itemsByQid[$q.id] = [ordered]@{
          box = 0
          attempts = 0
          correct = 0
          wrong = 0
          streak = 0
          due = $null
          last_seen = $null
          confidence = $null
          node = $q.node
          domain = $q.domain
          lastCorrect = $null
        }
      }
      $now = (Get-Date).ToUniversalTime().ToString("o")
      $progress = [ordered]@{
        schema = 2
        cert = $meta.code
        created_at = $now
        updated_at = $now
        items = $itemsByQid
        sessions = @()
        readiness = $null
      }
      $progress | ConvertTo-Json -Depth 20 | Set-Content (Join-Path $certDir "progress.json") -Encoding UTF8
      $log = Join-Path $certDir "study_log.md"
      if (Test-Path $log) { Remove-Item $log -Force }
      Write-Host "Reset progress in archive: $cert"
    } catch {
      Write-Warning "Could not reset $cert progress in archive: $($_.Exception.Message)"
    }
  }
}

@"
CERT COACH WORKSPACE (internal share)

Includes the engine, the pi extension and skill, the web console, the steward, the
simulator, the docs, and four certification workspaces: DP600, PL300, DATABRICKSDA,
SAPC03. Each workspace has its blueprint, concept DAG, theory, and a verified question
bank. Banks are shared internally: keep them inside the organisation.

Left out on purpose (owner-only or regenerable): progress.json, study_log.md,
.cert-coach/, node_modules/, sim/runs/, tmp/, and any API keys.

Quickstart:
  1. Install Node.js >= 22.19, then pi.
  2. Extract this archive and run:  npm install
  3. Web console, one command (PowerShell):
       .\Start-CertCoach.ps1 -Cert DATABRICKSDA
     If PowerShell blocks the script:
       powershell -NoProfile -ExecutionPolicy Bypass -File .\Start-CertCoach.ps1 -Cert DATABRICKSDA
     If Windows blocked the downloaded file:
       Unblock-File .\Start-CertCoach.ps1
     Equivalent manual form:
       npm.cmd install
       node web/bin/cert-coach-web.mjs --cert DATABRICKSDA --workspace .
     TUI instead of the browser:
       pi --extension ./.pi/extensions/cert-coach.ts
  4. Open the token URL the console prints.

Studying needs no API key: questions, grading, and readiness all work offline. Only the
teaching chat needs a provider key; without one the console shows
"chat: disabled - <reason>" and everything else still works.

Picking up where a session left off: read HANDOFF.md Part 1 (current state), then run
cert_status. Never hand-edit progress.json - the console and StudyLoop own it.
"@ | Set-Content (Join-Path $stage "README-TRANSFER.txt") -Encoding UTF8

if (Test-Path $Out) { Remove-Item $Out -Force }
$fileCount = (Get-ChildItem $stage -Recurse -File -ErrorAction SilentlyContinue).Count
Write-Host "Archived $fileCount files from $copied top-level items."
# Entry-name separators matter: Compress-Archive and .NET Framework's ZipFile both
# write backslashes, which extract as literal characters on macOS and Linux. bsdtar
# (bundled with Windows 10+) writes forward slashes, so prefer it.
$tar = Join-Path $env:SystemRoot "System32\tar.exe"
if (Test-Path $tar) {
  Push-Location $stage
  & $tar -a -c -f $Out *
  Pop-Location
  if ($LASTEXITCODE -ne 0) { throw "tar.exe failed with exit code $LASTEXITCODE" }
} else {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $Out, [System.IO.Compression.CompressionLevel]::Optimal, $false)
}
Remove-Item $stage -Recurse -Force

Write-Host "Internal archive: $Out"
Write-Host "Share inside the organisation only - it contains the question banks."
