<?php
// Main Configuration File
// ไฟล์การตั้งค่าหลัก

// Load environment variables first
require_once __DIR__ . '/load-env.php';

// Load database configuration
require_once __DIR__ . '/database.php';

// Load application configuration
require_once __DIR__ . '/app.php';

// Additional global configurations
define('SITE_NAME', 'StockPro - ระบบจัดการสต๊อกสินค้า');
define('SITE_DESCRIPTION', 'ระบบจัดการสต๊อกสินค้าที่ครบครันและใช้งานง่าย');
define('SITE_KEYWORDS', 'สต๊อกสินค้า, จัดการสินค้า, ระบบคลังสินค้า, Stock Management');

// API Configuration
define('API_VERSION', 'v1');
define('API_BASE_URL', getBaseUrl() . '/api/' . API_VERSION);

// Cache Configuration
define('CACHE_ENABLED', true);
define('CACHE_DURATION', 3600); // 1 hour

// Notification Configuration
define('NOTIFICATION_EMAIL', true);
define('NOTIFICATION_SMS', false);

// Backup Configuration
define('BACKUP_ENABLED', true);
define('BACKUP_RETENTION_DAYS', 30);

// Debug Configuration
if (APP_ENV === 'development') {
    define('DEBUG_MODE', true);
    define('SHOW_ERRORS', true);
} else {
    define('DEBUG_MODE', false);
    define('SHOW_ERRORS', false);
}

// Helper function to get configuration value
function getConfig($key, $default = null) {
    return defined($key) ? constant($key) : $default;
}

// Helper function to check if feature is enabled
function isFeatureEnabled($feature) {
    $features = [
        'backup' => BACKUP_ENABLED,
        'cache' => CACHE_ENABLED,
        'debug' => DEBUG_MODE,
        'notifications' => NOTIFICATION_EMAIL
    ];
    
    return isset($features[$feature]) ? $features[$feature] : false;
}

// Helper function to get environment info
function getEnvironmentInfo() {
    return [
        'environment' => APP_ENV,
        'is_docker' => isDocker(),
        'php_version' => PHP_VERSION,
        'app_version' => APP_VERSION,
        'debug_mode' => DEBUG_MODE,
        'timezone' => date_default_timezone_get()
    ];
}

?>