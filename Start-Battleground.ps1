param([ValidateRange(1,65535)][int]$Port=5173,[switch]$NoOpen)
$ErrorActionPreference='Stop'
$launchRoot=$PSScriptRoot
Set-Location -LiteralPath $launchRoot
if(-not(Get-Command node -ErrorAction SilentlyContinue)){throw 'Install Node.js, reopen PowerShell, and retry.'}
if(-not(Test-Path -LiteralPath "$launchRoot/node_modules/vite/bin/vite.js")){& npm.cmd ci;if($LASTEXITCODE -ne 0){throw 'Dependency installation failed.'}}
$pythonExe=$env:NEXUS_PYTHON
if($pythonExe){if(-not(Test-Path -LiteralPath $pythonExe)){throw 'NEXUS_PYTHON must point to an existing Python executable.'};& $pythonExe --version}else{if(-not(Get-Command py -ErrorAction SilentlyContinue)){throw 'Install Python 3.13 or set NEXUS_PYTHON to its executable path.'};& py -3.13 --version}
if($LASTEXITCODE -ne 0){throw 'Install Python 3.13 or set NEXUS_PYTHON to its executable path.'}
if(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue){throw "Port $Port is already in use. Choose -Port with a different port."}
& npm.cmd run build
if($LASTEXITCODE -ne 0){throw 'Build failed; no server was started.'}
$launchState=Join-Path $launchRoot '.local-launch'
New-Item -ItemType Directory -Force -Path $launchState | Out-Null
$nodeExe=(Get-Command node).Source
$viteFile=Join-Path $launchRoot 'node_modules/vite/bin/vite.js'
$process=Start-Process -FilePath $nodeExe -ArgumentList @("`"$viteFile`"",'preview','--host','127.0.0.1','--port',"$Port",'--strictPort') -WorkingDirectory $launchRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput "$launchState/server-$Port.log" -RedirectStandardError "$launchState/server-$Port.error.log"
@{pid=$process.Id;port=$Port;root=$launchRoot}|ConvertTo-Json|Set-Content -LiteralPath "$launchState/server-$Port.json"
$ready=$false
for($i=0;$i -lt 30;$i++){try{$response=Invoke-WebRequest "http://127.0.0.1:$Port" -UseBasicParsing -TimeoutSec 1;if($response.StatusCode -eq 200){$ready=$true;break}}catch{};Start-Sleep -Milliseconds 250}
if(-not $ready){throw "Server did not become ready. Inspect $launchState/server-$Port.error.log"}
Write-Output "Battleground Builder is running at http://127.0.0.1:$Port. Stop with .\Stop-Battleground.ps1 -Port $Port"
if(-not $NoOpen){Start-Process "http://127.0.0.1:$Port"}
