Write-Host "Starting PHP Built-in Server..." -ForegroundColor Green
Write-Host ""
Write-Host "Server will be available at: http://localhost:8000" -ForegroundColor Yellow
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Cyan
Write-Host ""

try {
    php -S localhost:8000
} catch {
    Write-Host "Error: PHP is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install PHP or add it to your PATH" -ForegroundColor Red
    Read-Host "Press Enter to continue"
} 