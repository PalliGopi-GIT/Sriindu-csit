# Focused isolated run: same isolation as isolated.ps1 but only the current
# package's spec, so iterating does not rerun the whole suite. Pass -SmokeOnly to
# stop after the authenticated route smoke check, which fails fast on any server
# error instead of letting a browser test wait for elements that cannot appear.
param([switch]$SmokeOnly, [string]$Grep)
$ErrorActionPreference = 'Stop'
$bin = Join-Path $env:TEMP 'csit-wp7-pg17/pgsql/bin'
$work = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ('csit-focus-' + [guid]::NewGuid()))
$cluster = Join-Path $work.FullName 'cluster'
$pw = Join-Path $work.FullName 'bootstrap'
$env:PGPASSWORD = [guid]::NewGuid().ToString('N')
[IO.File]::WriteAllText($pw, $env:PGPASSWORD)
$env:DATABASE_URL = "postgresql://portal:$($env:PGPASSWORD)@127.0.0.1:55446/postgres"
$env:DATABASE_URL_UNPOOLED = $env:DATABASE_URL
$env:PAYLOAD_SECRET = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$env:SEED_PASSWORD = [guid]::NewGuid().ToString('N')
$env:S3_BUCKET = 'staff-portal-ad-dev'
$env:SITE_ORIGIN = 'http://localhost:3494'
$env:NEXT_PUBLIC_SITE_URL = $env:SITE_ORIGIN
$env:PLAYWRIGHT_BASE_URL = $env:SITE_ORIGIN
$env:IGRIS_ENABLED = 'false'
$started = $false
try {
  foreach ($port in @(55446, 3494)) {
    $busy = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -eq $port }
    if ($busy) { throw "Port $port is in use. Stop that process and rerun." }
  }
  & "$bin/initdb.exe" -D $cluster -U portal -A scram-sha-256 "--pwfile=$pw" --locale=C -E UTF8 | Out-Null
  if ($LASTEXITCODE) { throw 'initdb failed' }
  Remove-Item -LiteralPath $pw
  $log = Join-Path $work.FullName 'postgres.log'
  $ctl = Start-Process -FilePath "$bin/pg_ctl.exe" -ArgumentList ('start -D "' + $cluster + '" -o "-h 127.0.0.1 -p 55446" -l "' + $log + '" -w') -WindowStyle Hidden -PassThru
  if (!$ctl.WaitForExit(60000) -or $ctl.ExitCode -ne 0) { throw 'Isolated database did not start' }
  $started = $true
  & npm.cmd run migrate *> $null
  if ($LASTEXITCODE) { throw 'Fresh migration failed' }
  & node node_modules/tsx/dist/cli.mjs tests/staff/fixtures.ts
  if ($LASTEXITCODE) { throw 'Fixtures failed' }
  $buildLog = Join-Path $work.FullName 'build.log'
  & npm.cmd run build *> $buildLog
  if ($LASTEXITCODE) { Get-Content $buildLog -Tail 40; throw 'Build failed' }
  & node node_modules/start-server-and-test/src/bin/start.js 'node node_modules/next/dist/bin/next start --hostname localhost -p 3494' http://localhost:3494/staff/login 'powershell -NoProfile -ExecutionPolicy Bypass -File tests/staff/smoke.ps1'
  if ($LASTEXITCODE) { throw 'Route smoke check failed' }
  if ($SmokeOnly) { Write-Output 'SMOKE-ONLY COMPLETE'; return }
  if ($Grep) { $env:STAFF_GREP = $Grep }
  & node node_modules/start-server-and-test/src/bin/start.js 'node node_modules/next/dist/bin/next start --hostname localhost -p 3494' http://localhost:3494/staff/login 'node node_modules/@playwright/test/cli.js test --config=tests/staff/playwright.focus.config.ts'
  if ($LASTEXITCODE) { throw 'Focused verification failed' }
}
finally {
  if (Test-Path -LiteralPath $pw) { Remove-Item -LiteralPath $pw }
  if ($started) { & "$bin/pg_ctl.exe" stop -D $cluster -m immediate -w | Out-Null }
}
