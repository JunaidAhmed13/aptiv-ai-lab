# Stop the whole Aptiv system: tunnel, backend, local website and Ollama (frees the GPU).
# Run:  & "D:\AI Lab Project\stop-all.ps1"
# Only Aptiv's own processes are stopped; other Python/Node programs are left alone.

# 1. Tunnel (scripts/tunnel.py and its ssh link to localhost.run)
Get-CimInstance Win32_Process |
    Where-Object { $_.CommandLine -match 'tunnel\.py|localhost\.run' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; Write-Host "Stopped tunnel ($($_.Name) $($_.ProcessId))" }

# 2. Backend (port 8000) and local website (port 3000)
foreach ($port in 8000, 3000) {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue; Write-Host "Stopped process on port $port" }
}
Get-CimInstance Win32_Process |
    Where-Object { $_.CommandLine -match 'uvicorn app\.main' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

# 3. Ollama (the AI model, this is what uses the GPU)
Get-Process 'ollama', 'ollama app', 'ollama_llama_server' -ErrorAction SilentlyContinue |
    Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "Stopped Ollama"

# 4. Check
Start-Sleep 2
try { Invoke-WebRequest http://127.0.0.1:8000/health -UseBasicParsing -TimeoutSec 2 | Out-Null; Write-Host "WARNING: backend still running" } catch { Write-Host "Backend: off" }
try { Invoke-WebRequest http://127.0.0.1:11434/api/version -UseBasicParsing -TimeoutSec 2 | Out-Null; Write-Host "WARNING: Ollama still running" } catch { Write-Host "Ollama: off" }
if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
    nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader | ForEach-Object { Write-Host "GPU: $_" }
}
Write-Host "Done. The website stays up but cannot screen CVs until you run start-all.ps1 again."
