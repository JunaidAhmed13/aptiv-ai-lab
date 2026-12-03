# Start the Aptiv backend. Run from anywhere: .\start.ps1
Set-Location $PSScriptRoot
try {
    Invoke-WebRequest http://localhost:11434/api/version -UseBasicParsing -TimeoutSec 3 | Out-Null
} catch {
    Write-Host "Ollama is not running. Starting it..."
    Start-Process "$env:LOCALAPPDATA\Programs\Ollama\ollama app.exe"
    Start-Sleep 6
}
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
