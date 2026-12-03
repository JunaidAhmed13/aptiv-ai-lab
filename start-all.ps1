# Start the whole Aptiv system: Ollama (AI model) -> backend (agents) -> frontend (website).
# Run:  & "D:\AI Lab Project\start-all.ps1"     then open http://localhost:3000
$root = $PSScriptRoot

# 1. Ollama, with the saved settings (models on D:, 2 parallel requests)
try {
    Invoke-WebRequest http://localhost:11434/api/version -UseBasicParsing -TimeoutSec 2 | Out-Null
    Write-Host "Ollama already running"
} catch {
    foreach ($v in 'OLLAMA_MODELS','OLLAMA_NUM_PARALLEL','OLLAMA_FLASH_ATTENTION','OLLAMA_KV_CACHE_TYPE') {
        Set-Item "env:$v" ([Environment]::GetEnvironmentVariable($v, 'User'))
    }
    Start-Process "$env:LOCALAPPDATA\Programs\Ollama\ollama app.exe"
    Write-Host "Starting Ollama..."
    for ($i = 0; $i -lt 20; $i++) {
        try { Invoke-WebRequest http://localhost:11434/api/version -UseBasicParsing -TimeoutSec 2 | Out-Null; break } catch { Start-Sleep 2 }
    }
}

# 2. Backend (FastAPI + agents) in its own window
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root\backend'; uv run uvicorn app.main:app --host 127.0.0.1 --port 8000 --http h11"

# 3. Tunnel, so the live website (Vercel) can reach this laptop. It publishes its
#    address to Supabase by itself and reconnects if it drops.
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root\backend'; Start-Sleep 15; uv run python scripts/tunnel.py"

# 4. Local website (optional: the live site works without it)
Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$root\frontend'; npm run dev"

Write-Host "Backend: http://127.0.0.1:8000/health   Local site: http://localhost:3000   Live site: https://aptivcv.vercel.app"
Write-Host "Keep the windows open: closing them takes the live site's AI engine offline."
