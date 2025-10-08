<?php
// Environment Variables Loader
// โหลดตัวแปรสภาพแวดล้อม

function loadEnvironmentVariables() {
    $envFile = '';
    
    // Check if running in Docker
    if (file_exists('/.dockerenv') || getenv('DOCKER_ENV') === 'true') {
        $envFile = __DIR__ . '/docker.env';
    } else {
        $envFile = __DIR__ . '/local.env';
    }
    
    // Load environment file if exists
    if (file_exists($envFile)) {
        $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            if (strpos($line, '#') === 0) continue; // Skip comments
            
            $parts = explode('=', $line, 2);
            if (count($parts) === 2) {
                $key = trim($parts[0]);
                $value = trim($parts[1]);
                
                // Remove quotes if present
                if (preg_match('/^["\'](.*)["\']$/', $value, $matches)) {
                    $value = $matches[1];
                }
                
                putenv("$key=$value");
                $_ENV[$key] = $value;
                $_SERVER[$key] = $value;
            }
        }
    }
}

// Load environment variables
loadEnvironmentVariables();

?>