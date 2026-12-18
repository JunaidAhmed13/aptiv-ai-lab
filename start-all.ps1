# Start Aptiv: Ollama (AI model) -> tunnel (hidden) -> backend (this window).
# Easiest: double-click "Start Aptiv.bat". Close this window or run "Stop Aptiv.bat" to stop.
$root = $PSScriptRoot
$ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$host.UI.RawUI.WindowTitle = "Aptiv engine (close this window or run Stop Aptiv to stop)"

function Test-Ollama { try { Invoke-WebRequest http://127.0.0.1:11434/api/version -UseBasicParsing -TimeoutSec 2 | Out-Null; $true } catch { $false } }

# 1. Ollama
if (-not (Test-Ollama)) {
    foreach ($v in 'OLLAMA_MODELS','OLLAMA_NUM_PARALLEL','OLLAMA_FLASH_ATTENTION','OLLAMA_KV_CACHE_TYPE') {
        Set-Item "env:$v" ([Environment]::GetEnvironmentVariable($v, 'User'))
    }
    Start-Process "$env:LOCALAPPDATA\Programs\Ollama\ollama app.exe"
    Write-Host "Starting Ollama..." -NoNewline
    for ($i = 0; $i -lt 30 -and -not (Test-Ollama); $i++) { Start-Sleep 1; Write-Host "." -NoNewline }
    Write-Host ""
}
Write-Host "Ollama: on"

# 2. Tunnel, hidden (lets the website reach this laptop; it publishes its address to Supabase)
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'tunnel\.py' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Process $ps -WindowStyle Hidden -WorkingDirectory "$root\backend" `
    -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 10; uv run python scripts/tunnel.py'
Write-Host "Tunnel: starting in the background"

# 3. Backend, in this window
Write-Host "Backend: starting (website https://aptivcv.vercel.app goes online in about 20 s)"
Set-Location "$root\backend"
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --http h11
