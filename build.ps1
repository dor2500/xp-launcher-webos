# Packages the launcher; add -Install to also put it on the TV that ares-setup-device calls "tv".
param([switch]$Install)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path app/a/l/start0.png)) { throw 'Run first: python build/extract.py <XP disc folder or .iso>' }
node test/ssap.test.js; if ($LASTEXITCODE) { throw 'bridge test failed' }
node test/service.test.js; if ($LASTEXITCODE) { throw 'service test failed' }
python build/ltr.py | Out-Null; if ($LASTEXITCODE) { throw 'ltr.py failed' }
node test/lang.test.js; if ($LASTEXITCODE) { throw 'language test failed' }
New-Item -ItemType Directory -Force dist | Out-Null
ares-package app service -o dist; if ($LASTEXITCODE) { throw 'packaging failed' }
$ipk = Get-ChildItem dist/*.ipk | Sort-Object LastWriteTime | Select-Object -Last 1
Write-Host $ipk.FullName
if ($Install) {
  ares-install -d tv $ipk.FullName; if ($LASTEXITCODE) { throw 'install failed' }
  ares-launch -d tv com.dorp.xplauncher
}
