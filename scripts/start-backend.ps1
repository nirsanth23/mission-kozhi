param([string]$BackendDir = "Backend")

# Load environment variables from .env into the current process
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith('#')) {
            $pair = $line -split '=', 2
            if ($pair.Count -ge 2) {
                $name = $pair[0].Trim()
                $value = $pair[1].Trim()
                if ($value.StartsWith('"') -and $value.EndsWith('"')) { $value = $value.Substring(1, $value.Length - 2) }
                [System.Environment]::SetEnvironmentVariable($name, $value, 'Process')
                Write-Output ("Set $name")
            }
        }
    }
} else {
    Write-Output ".env not found"
}

# Change to backend directory and run mvnw (disable devtools restart by default)
Set-Location -Path $BackendDir
# Call mvnw with quoted arguments to avoid PowerShell parsing dots in property names
& .\mvnw.cmd 'spring-boot:run' '-DskipTests' '-Dspring.devtools.restart.enabled=false'
