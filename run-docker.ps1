$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $repoRoot

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker is not installed or not in PATH."
    exit 1
}

try {
    docker compose version *> $null
}
catch {
    Write-Error "Docker Compose is not available. Install or enable Docker Compose plugin."
    exit 1
}

docker info *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Error "Docker is installed but the Docker daemon is not running. Start Docker Desktop and retry."
    exit 1
}

Write-Host "Starting app with Docker Compose..." -ForegroundColor Green
docker compose up --build --remove-orphans
if ($LASTEXITCODE -ne 0) {
    Write-Error "Docker Compose failed. Run 'docker compose build --no-cache' then retry, or check Docker Desktop logs."
    exit $LASTEXITCODE
}
exit $LASTEXITCODE
