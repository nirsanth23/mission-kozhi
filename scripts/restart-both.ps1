param([string]$RootDir = "${PWD}")

# Stop processes listening on specified ports
$ports = @(8081, 5175)
foreach ($port in $ports) {
    Write-Output "Checking port $port"
    $pids = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -ErrorAction SilentlyContinue)
    if ($pids -and $pids.Count -gt 0) {
        $pids | Sort-Object -Unique | ForEach-Object {
            try {
                Stop-Process -Id $_ -Force -ErrorAction Stop
                Write-Output ("Stopped {0} on port {1}" -f $_, $port)
            } catch {
                Write-Output ("Failed to stop {0} on port {1}: {2}" -f $_, $port, $_.Exception.Message)
            }
        }
    } else {
        Write-Output "No PID listening on $port"
    }
}

# Start backend in a new PowerShell process (uses scripts/start-backend.ps1)
$backendScript = Join-Path (Resolve-Path $PSScriptRoot).Path 'start-backend.ps1'
Write-Output "Starting backend with $backendScript"
Start-Process -FilePath "powershell" -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File',"$backendScript" -WorkingDirectory (Resolve-Path .).Path -WindowStyle Hidden -PassThru | Out-Null

# Start frontend (npm run dev) in a new PowerShell process
$frontendPath = Join-Path (Resolve-Path .).Path 'Frontend'
Write-Output "Starting frontend in $frontendPath"
$frontendCmd = "Set-Location -Path '$frontendPath'; npm run dev"
Start-Process -FilePath "powershell" -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-Command',"$frontendCmd" -WorkingDirectory $frontendPath -WindowStyle Hidden -PassThru | Out-Null

Write-Output "Restart commands issued. Backend: http://localhost:8081, Frontend: http://localhost:5175 (Vite may pick another port)."