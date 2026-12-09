# Run one release slice on a fresh database. Keep previous screenshots and reports
# in place by selecting only the specs under verification.
param([Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]+\.spec\.ts$')][string[]]$Specs)
$ErrorActionPreference = 'Stop'
$ports = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port
if ($ports -contains 55446 -or $ports -contains 3494) { throw 'An isolated test port is occupied.' }
$bin = Join-Path $env:TEMP 'csit-wp7-pg17/pgsql/bin'
$work = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ('csit-release-' + [guid]::NewGuid()))
$cluster = Join-Path $work.FullName 'cluster'
$pw = Join-Path $work.FullName 'bootstrap'
$env:PGPASSWORD = [guid]::NewGuid().ToString('N')
$env:DATABASE_URL = "postgresql://portal:$($env:PGPASSWORD)@127.0.0.1:55446/postgres"
$env:DATABASE_URL_UNPOOLED = $env:DATABASE_URL
$env:PAYLOAD_SECRET = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$env:SEED_PASSWORD = [guid]::NewGuid().ToString('N')
$env:S3_BUCKET = 'staff-portal-ad-dev'
$env:SITE_ORIGIN = 'http://localhost:3494'
$env:NEXT_PUBLIC_SITE_URL = $env:SITE_ORIGIN
$env:PLAYWRIGHT_BASE_URL = $env:SITE_ORIGIN
$env:IGRIS_ENABLED = 'false'
$env:PAYLOAD_TELEMETRY_DISABLED = '1'
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:CI = 'true'
$started = $false
try {
  [IO.File]::WriteAllText($pw, $env:PGPASSWORD)
  & "$bin/initdb.exe" -D $cluster -U portal -A scram-sha-256 "--pwfile=$pw" --locale=C -E UTF8 | Out-Null
  if ($LASTEXITCODE) { throw 'Isolated initdb failed.' }
  Remove-Item -LiteralPath $pw
  $log = Join-Path $work.FullName 'postgres.log'
  $ctl = Start-Process -FilePath "$bin/pg_ctl.exe" -ArgumentList ('start -D "' + $cluster + '" -o "-h 127.0.0.1 -p 55446" -l "' + $log + '" -w') -WindowStyle Hidden -PassThru
  if (!$ctl.WaitForExit(60000) -or $ctl.ExitCode) { throw 'Loopback database did not start.' }
  $started = $true
  Write-Output 'Migrating isolated database'
  & node node_modules/payload/bin.js migrate
  if ($LASTEXITCODE) { throw 'Migration failed.' }
  Write-Output 'Seeding isolated fixtures'
  & node node_modules/tsx/dist/cli.mjs tests/staff/fixtures.ts
  if ($LASTEXITCODE) { throw 'Fixtures failed.' }
  Write-Output 'Building production application'
  & node node_modules/next/dist/bin/next build
  if ($LASTEXITCODE) { throw 'Production build failed.' }
  Write-Output 'Running release browser tests'
  $command = 'node node_modules/@playwright/test/cli.js test --config=tests/staff/playwright.release.config.ts ' + ($Specs -join ' ')
  & node node_modules/start-server-and-test/src/bin/start.js 'node node_modules/next/dist/bin/next start --hostname localhost -p 3494' http://localhost:3494/staff/login $command
  if ($LASTEXITCODE) { throw 'Browser tests failed.' }
} finally {
  if (Test-Path -LiteralPath $pw) { Remove-Item -LiteralPath $pw }
  if ($started) { & "$bin/pg_ctl.exe" stop -D $cluster -m fast -w | Out-Null }
}
