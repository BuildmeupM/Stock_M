<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

require_once 'config/database.php';

try {
    // Check if users table exists
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
    $userCount = $stmt->fetch()['count'];
    
    // Get sample users
    $stmt = $pdo->query("SELECT username, name, role, is_active FROM users LIMIT 5");
    $users = $stmt->fetchAll();
    
    // Check if admin user exists
    $stmt = $pdo->prepare("SELECT username, name, role, is_active FROM users WHERE username = ?");
    $stmt->execute(['admin']);
    $adminUser = $stmt->fetch();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Database check completed',
        'data' => [
            'total_users' => $userCount,
            'sample_users' => $users,
            'admin_user' => $adminUser,
            'database_connected' => true
        ]
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Database check failed',
        'error' => $e->getMessage(),
        'database_connected' => false
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
?> 