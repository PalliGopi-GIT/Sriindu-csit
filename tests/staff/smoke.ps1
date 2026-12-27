# Fast authenticated smoke check of the AD-4 routes in the isolated environment.
# Fails immediately when a page returns a server error or an error boundary,
# instead of letting browser tests wait on missing elements.
# Requires the isolated cluster and server that focus.ps1 starts; run that script
# with -SmokeOnly to use this instead of the full browser suite.
$ErrorActionPreference = 'Stop'
$base = $env:SITE_ORIGIN
if (!$base) { throw 'SITE_ORIGIN is not set' }
if (!$env:SEED_PASSWORD) { throw 'SEED_PASSWORD is not set' }

function New-Session([string]$email) {
  $body = @{ email = $email; password = $env:SEED_PASSWORD } | ConvertTo-Json
  $login = Invoke-WebRequest -Uri "$base/api/users/login" -Method Post -Body $body `
    -ContentType 'application/json' -Headers @{ Origin = $base } -SessionVariable s -UseBasicParsing
  if ($login.StatusCode -ne 200) { throw "Sign-in failed for $email" }
  return $s
}

function Check-Route($session, [string]$path) {
  try {
    $r = Invoke-WebRequest -Uri ($base + $path) -WebSession $session -UseBasicParsing -TimeoutSec 30
    if ($r.StatusCode -ge 500) { throw "HTTP $($r.StatusCode)" }
    if ($r.Content -match 'Application error|Internal Server Error|__next_error__') {
      throw 'page rendered an error boundary'
    }
    Write-Output ("PASS {0,-34} {1}" -f $path, $r.StatusCode)
  } catch {
    Write-Output ("FAIL {0,-34} {1}" -f $path, $_.Exception.Message)
    throw
  }
}

$editor = New-Session 'editor@example.test'
foreach ($p in @('/staff/announcements', '/staff/announcements/new', '/staff/events', '/staff/events/new',
    '/staff/manage/faculty', '/staff/manage/faculty/new', '/staff/manage/achievements',
    '/staff/manage/pages', '/staff/manage/resources', '/staff/manage/audit-logs')) {
  Check-Route $editor $p
}

$faculty = New-Session 'faculty@example.test'
foreach ($p in @('/staff/profile', '/staff/profile', '/staff/manage/audit-logs')) { Check-Route $faculty $p }

$publisher = New-Session 'publisher@example.test'
foreach ($p in @('/staff/review', '/staff/albums', '/staff/manage/staff', '/staff/manage/companies',
    '/staff/manage/placement-reports', '/staff/manage/academic-years', '/staff/manage/programs')) {
  Check-Route $publisher $p
}

$admin = New-Session 'admin@example.test'
foreach ($p in @('/staff/manage/users', '/staff/manage/users/new', '/staff/settings')) {
  Check-Route $admin $p
}

Write-Output 'SMOKE PASSED'
