# Run in PowerShell from repo root after:
#   $env:GITHUB_TOKEN = "ghp_..."   # PAT with repo access to SmartTech254/peerlink
#   .\scripts\push-to-github.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

$tok = $env:GITHUB_TOKEN; if (-not $tok) { $tok = $env:GH_TOKEN }
if (-not $tok) {
  Write-Host "Set `$env:GITHUB_TOKEN to a GitHub PAT (repo scope), then run this script again."
  exit 1
}

$remote = "https://$tok@github.com/SmartTech254/peerlink.git"
git push -u $remote main:main
Write-Host "Done."
