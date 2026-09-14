param([ValidateRange(1,65535)][int]$Port=5173)
$ErrorActionPreference='Stop'
$stateFile=Join-Path $PSScriptRoot ".local-launch/server-$Port.json"
if(-not(Test-Path -LiteralPath $stateFile)){Write-Output 'No managed server record exists for this port.';exit}
$record=Get-Content -Raw -LiteralPath $stateFile | ConvertFrom-Json
$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($record.pid)"
if($process){$expected=Join-Path $PSScriptRoot 'node_modules/vite/bin/vite.js';if($record.root -ne $PSScriptRoot -or $process.Name -ne 'node.exe' -or -not $process.CommandLine.Contains($expected) -or -not $process.CommandLine.Contains("--port $Port")){throw 'Server process identity changed; refusing to stop another process.'};Stop-Process -Id $record.pid}
Remove-Item -LiteralPath $stateFile
Write-Output "Stopped the managed server on port $Port."
