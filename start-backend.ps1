# Load environment variables from .env
if (Test-Path .env) {
    Get-Content .env | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line -like "*=*") {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim().Trim('"', "'")
            [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
        }
    }
    Write-Host "✅ Environment variables loaded from .env"
} else {
    Write-Host "❌ Error: .env file not found in root directory"
    Exit 1
}

# Run the backend
Set-Location Backend
./mvnw spring-boot:run "-Dspring-boot.run.jvmArguments=-Dapp.data.seed.enabled=true" "-Denforcer.skip=true"
