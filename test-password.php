<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

require_once 'config/database.php';

try {
    // Test password hashing
    $testPassword = 'admin123';
    $hashedPassword = password_hash($testPassword, PASSWORD_DEFAULT);
    
    // Get admin user from database
    $stmt = $pdo->prepare("SELECT username, password_hash FROM users WHERE username = ?");
    $stmt->execute(['admin']);
    $user = $stmt->fetch();
    
    if ($user) {
        // Test password verification
        $isValid = password_verify($testPassword, $user['password_hash']);
        
        echo json_encode([
            'status' => 'success',
            'data' => [
                'username' => $user['username'],
                'stored_hash' => $user['password_hash'],
                'test_password' => $testPassword,
                'new_hash' => $hashedPassword,
                'password_valid' => $isValid,
                'hash_info' => password_get_info($user['password_hash'])
            ]
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    } else {
        echo json_encode([
            'status' => 'error',
            'message' => 'Admin user not found'
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Password test failed',
        'error' => $e->getMessage()
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
?> 