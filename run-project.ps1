param(
    [switch]$NoDocker
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $repoRoot

function Test-Command {
    param([string]$Name)
    return $null -ne (Get-Command $Name -ErrorAction SilentlyContinue)
}

function Get-PythonCommand {
    if (Test-Command "py") {
        $oldNativeErrorPref = $PSNativeCommandUseErrorActionPreference
        $PSNativeCommandUseErrorActionPreference = $false
        foreach ($v in @("3.12", "3.11", "3.10")) {
            try {
                & py "-$v" -c "import sys" 1>$null 2>$null
            }
            catch {
                continue
            }
            if ($LASTEXITCODE -eq 0) {
                $PSNativeCommandUseErrorActionPreference = $oldNativeErrorPref
                return "py -$v"
            }
        }
        $PSNativeCommandUseErrorActionPreference = $oldNativeErrorPref
    }

    if (Test-Command "python") {
        $version = (& python -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')").Trim()
        if (@("3.10", "3.11", "3.12") -contains $version) {
            return "python"
        }
    }

    throw "No compatible Python found for local mode. Install Python 3.10/3.11/3.12 (with py launcher), then re-run run-project.bat. If you prefer Docker, use run-docker.bat."
}

function Start-Local {
    $pythonCmd = Get-PythonCommand

    Write-Host "[1/4] Installing backend dependencies..." -ForegroundColor Cyan
    & cmd /c "$pythonCmd -m pip install -r requirements.txt"
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to install backend dependencies."
    }

    Write-Host "[2/4] Installing frontend dependencies..." -ForegroundColor Cyan
    Push-Location "$repoRoot\frontend"
    npm install
    if ($LASTEXITCODE -ne 0) {
        Pop-Location
        throw "Failed to install frontend dependencies."
    }
    Pop-Location

    $apiCommand = "Set-Location '$repoRoot'; $pythonCmd -m uvicorn api.main:app --host 0.0.0.0 --port 8000"
    $webCommand = "Set-Location '$repoRoot\frontend'; npm run dev"

    Write-Host "[3/4] Starting API in a new terminal..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $apiCommand

    Write-Host "[4/4] Starting frontend in a new terminal..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $webCommand

    Write-Host "" 
    Write-Host "App is starting in local mode:" -ForegroundColor Green
    Write-Host "- Frontend: http://localhost:3000"
    Write-Host "- API Docs: http://localhost:8000/docs"
}

if (-not $NoDocker -and (Test-Command "docker")) {
    docker compose version *> $null
    if ($LASTEXITCODE -eq 0) {
        docker info *> $null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "Docker detected. Starting with docker compose..." -ForegroundColor Green
            docker compose up --build --remove-orphans
            if ($LASTEXITCODE -eq 0) {
                exit 0
            }

            Write-Warning "Docker Compose failed. Falling back to local mode."
            Start-Local
            exit 0
        }

        Write-Warning "Docker CLI found, but daemon is not running. Falling back to local mode."
        Start-Local
        exit 0
    }
}

Write-Host "Docker not detected or disabled. Starting in local mode..." -ForegroundColor Yellow
Start-Local
