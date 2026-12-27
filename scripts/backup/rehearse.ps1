# Rehearse against a fresh loopback PostgreSQL 17 cluster. Run from the repo root.
param([Parameter(Mandatory)][string]$PostgresBin, [int]$Port = 55437)
$ErrorActionPreference = 'Stop'
function Run-Pg([string]$name, [string[]]$arguments) {
  $result = & (Join-Path $PostgresBin "$name.exe") @arguments
  if ($LASTEXITCODE) { throw "$name failed ($LASTEXITCODE)" }
  $result
}
$work = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ("csit-restore-" + [guid]::NewGuid()))
$cluster = Join-Path $work.FullName 'cluster'
$passwordFile = Join-Path $work.FullName 'bootstrap'
$env:PGPASSWORD = [guid]::NewGuid().ToString('N')
[IO.File]::WriteAllText($passwordFile, $env:PGPASSWORD)
$env:PGUSER = 'rehearsal'
$env:PGHOST = '127.0.0.1'
$env:PGPORT = "$Port"
$env:PGDATABASE = 'postgres'
$env:PGSSLMODE = 'disable'
$env:S3_BUCKET = ''
$env:PAYLOAD_SECRET = [guid]::NewGuid().ToString('N')
$env:DATABASE_URL = "postgresql://rehearsal:$($env:PGPASSWORD)@127.0.0.1:$Port/source"
$env:DATABASE_URL_UNPOOLED = $env:DATABASE_URL
$started = $false
try {
  Run-Pg initdb @('-D',$cluster,'-U','rehearsal','-A','scram-sha-256',"--pwfile=$passwordFile",'--locale=C','-E','UTF8') | Out-Null
  # The database server outlives pg_ctl. Avoid an inherited PowerShell pipeline handle.
  $log = Join-Path $work.FullName 'server.log'
  $ctl = Start-Process -FilePath (Join-Path $PostgresBin 'pg_ctl.exe') -ArgumentList "start -D `"$cluster`" -o `"-h 127.0.0.1 -p $Port`" -l `"$log`" -w" -WindowStyle Hidden -PassThru
  if (!$ctl.WaitForExit(60000) -or $ctl.ExitCode -ne 0) { throw 'Loopback cluster startup failed' }
  $started = $true
  Run-Pg createdb @('source')
  Run-Pg createdb @('recovered')
  & npm.cmd run migrate *> $null
  if ($LASTEXITCODE) { throw 'Migration on empty loopback source failed' }
  $original = Join-Path $work.FullName 'source-media'
  $backup = Join-Path $work.FullName 'archive'
  $restored = Join-Path $work.FullName 'recovered-media'
  New-Item -ItemType Directory -Path $original,$backup,$restored | Out-Null
  $key = [guid]::NewGuid().ToString('N') + '.png'
  $file = Join-Path $original $key
  & node -e "require('sharp')({create:{width:8,height:8,channels:3,background:'teal'}}).png().toFile(process.argv[1]).catch(()=>process.exit(1))" $file
  if ($LASTEXITCODE) { throw 'Synthetic image creation failed' }
  $hash = (Get-FileHash -LiteralPath $file).Hash.ToLowerInvariant()
  $seed = "INSERT INTO media (alt, filename, checksum, visibility, consent_status) VALUES ('Recovery fixture','$key','$hash','public','approved'); INSERT INTO faculty (name,slug,photo_id,_status) SELECT 'Recovery fixture','recovery-fixture',id,'published' FROM media; INSERT INTO faculty (name,slug,_status) VALUES ('Private fixture','private-fixture','draft');"
  Run-Pg psql @('-X','-v','ON_ERROR_STOP=1','-d','source','-c',$seed) | Out-Null
  $archive = Join-Path $backup 'content.dump'
  Run-Pg pg_dump @('-Fc','-d','source','-f',$archive)
  Copy-Item -LiteralPath $file -Destination $backup
  @{key=$key;sha256=$hash} | ConvertTo-Json | Set-Content (Join-Path $backup 'manifest.json')
  $timer = [Diagnostics.Stopwatch]::StartNew()
  Run-Pg pg_restore @('--exit-on-error','--single-transaction','-d','recovered',$archive)
  $manifest = Get-Content (Join-Path $backup 'manifest.json') -Raw | ConvertFrom-Json
  if ($manifest.key -cne $key) { throw 'Unexpected manifest key' }
  Copy-Item -LiteralPath (Join-Path $backup $key) -Destination $restored
  $verify = "SELECT m.checksum FROM faculty f JOIN media m ON m.id=f.photo_id WHERE f.slug='recovery-fixture' AND f._status='published' AND m.filename='$key' AND m.visibility='public' AND m.consent_status='approved'"
  $persisted = Run-Pg psql @('-XAt','-d','recovered','-c',$verify)
  $digest = (Get-FileHash (Join-Path $restored $key)).Hash.ToLowerInvariant()
  if ($digest -cne $persisted -or $digest -cne $manifest.sha256) { throw 'Restored media or reference mismatch' }
  $draft = Run-Pg psql @('-XAt','-d','recovered','-c',"SELECT count(*) FROM faculty WHERE slug='private-fixture' AND _status='draft'")
  if ($draft -ne '1') { throw 'Draft state was lost' }
  "PASSED PostgreSQL custom archive restore, draft state, published relationship and media SHA-256. Recovery took $($timer.ElapsedMilliseconds) ms."
} finally {
  if ($started) { Run-Pg pg_ctl @('stop','-D',$cluster,'-m','fast','-w') | Out-Null }
  $target = (Resolve-Path -LiteralPath $work.FullName).Path
  if ((Split-Path $target -Parent) -eq ([IO.Path]::GetTempPath().TrimEnd('\')) -and (Split-Path $target -Leaf) -match '^csit-restore-[0-9a-f-]{36}$') {
    Remove-Item -LiteralPath $target -Recurse -Force
  }
}

