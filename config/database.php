<?php
// Suppress warnings and notices to prevent HTML output
error_reporting(E_ERROR | E_PARSE);
ini_set('display_errors', 0);

// Database Configuration for StockPro System
// ระบบจัดการสต๊อกสินค้า - การตั้งค่าฐานข้อมูล

// Environment detection
function isDocker() {
    return file_exists('/.dockerenv') || getenv('DOCKER_ENV') === 'true';
}

function isLocal() {
    return !isDocker();
}

// Get database configuration from environment variables or use defaults
function getDatabaseConfig() {
    if (isDocker()) {
        // Docker environment
        return [
            'host' => getenv('DB_HOST') ?: 'postgres',
            'port' => getenv('DB_PORT') ?: '5432',
            'name' => getenv('DB_NAME') ?: 'stock_management',
            'user' => getenv('DB_USER') ?: 'postgres',
            'pass' => getenv('DB_PASS') ?: 'admin123'
        ];
    } else {
        // Local environment
        return [
            'host' => getenv('DB_HOST') ?: 'localhost',
            'port' => getenv('DB_PORT') ?: '57558',
            'name' => getenv('DB_NAME') ?: 'stock_management',
            'user' => getenv('DB_USER') ?: 'postgres',
            'pass' => getenv('DB_PASS') ?: 'admin'
        ];
    }
}

// Get configuration
$db_config = getDatabaseConfig();

// Database settings
define('DB_HOST', $db_config['host']);
define('DB_PORT', $db_config['port']);
define('DB_NAME', $db_config['name']);
define('DB_USER', $db_config['user']);
define('DB_PASS', $db_config['pass']);

// PDO Connection with error handling
try {
    $pdo = new PDO(
        "pgsql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME,
        DB_USER,
        DB_PASS,
        array(
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_PERSISTENT => true
        )
    );
    
    // Set timezone
    $pdo->exec("SET timezone = 'Asia/Bangkok'");
    
    // Log successful connection
    if (isDocker()) {
        error_log("Docker: Database connected successfully to " . DB_HOST . ":" . DB_PORT);
    } else {
        error_log("Local: Database connected successfully to " . DB_HOST . ":" . DB_PORT);
    }
    
} catch(PDOException $e) {
    // Log error and return JSON response
    error_log("Database connection failed: " . $e->getMessage());
    error_log("Environment: " . (isDocker() ? 'Docker' : 'Local'));
    error_log("Config: " . json_encode($db_config));
    
    header('Content-Type: application/json');
    echo json_encode([
        'error' => 'Database connection failed',
        'message' => 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้',
        'details' => $e->getMessage(),
        'environment' => isDocker() ? 'Docker' : 'Local',
        'config' => array_merge($db_config, ['pass' => '***'])
    ]);
    exit;
}

// Helper function to get database connection
function getDB() {
    global $pdo;
    return $pdo;
}

// Helper function to log database errors
function logDBError($error, $context = '') {
    error_log("Database Error: " . $error . " Context: " . $context);
}

// Helper function to sanitize input
function sanitizeInput($input) {
    if (is_array($input)) {
        return array_map('sanitizeInput', $input);
    }
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

// Helper function to validate email
function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
}

// Helper function to generate random string
function generateRandomString($length = 10) {
    return bin2hex(random_bytes($length));
}

// Helper function to format date for database
function formatDateForDB($date) {
    if (empty($date)) return null;
    return date('Y-m-d H:i:s', strtotime($date));
}

// Helper function to format currency
function formatCurrency($amount) {
    return number_format($amount, 2);
}

// Helper function to check if user is authenticated
function isAuthenticated() {
    session_start();
    return isset($_SESSION['user_id']) && !empty($_SESSION['user_id']);
}

// Helper function to get current user ID
function getCurrentUserId() {
    session_start();
    return $_SESSION['user_id'] ?? null;
}

// Helper function to get current user role
function getCurrentUserRole() {
    session_start();
    return $_SESSION['role'] ?? null;
}

// Helper function to check user permission
function hasPermission($permission) {
    $role = getCurrentUserRole();
    
    $permissions = [
        'admin' => ['all'],
        'sales' => ['view_products', 'view_stock', 'stock_out', 'view_reports'],
        'purchase' => ['view_products', 'add_products', 'edit_products', 'stock_in', 'view_reports', 'manage_purchase'],
        'production' => ['view_products', 'view_stock', 'stock_out', 'stock_transfer', 'view_reports', 'manage_production']
    ];
    
    if ($role === 'admin') return true;
    if (!isset($permissions[$role])) return false;
    
    return in_array($permission, $permissions[$role]) || in_array('all', $permissions[$role]);
}

// Helper function to return JSON response
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Helper function to return error response
function jsonError($message, $statusCode = 400) {
    jsonResponse(['error' => true, 'message' => $message], $statusCode);
}

// Helper function to return success response
function jsonSuccess($data = null, $message = 'Success') {
    jsonResponse(['success' => true, 'message' => $message, 'data' => $data]);
}

// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Max-Age: 86400');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

?>