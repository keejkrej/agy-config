# Apply Antigravity CLI configuration from this repo.
[CmdletBinding()]
param(
  [string]$ConfigDir = $(if ($env:AGY_CONFIG_DIR) { $env:AGY_CONFIG_DIR } else { Join-Path $HOME ".gemini/config" })
)

$ErrorActionPreference = "Stop"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js is required to install the Antigravity config."
}
& node (Join-Path $PSScriptRoot "scripts/install.mjs") $ConfigDir
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
