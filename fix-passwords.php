<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

require_once 'config/database.php';

try {
    // Define users with correct passwords
    $users = [
        ['username' => 'admin', 'password' => 'admin123', 'name' => 'ผู้ดูแลระบบ', 'role' => 'admin'],
        ['username' => 'sales1', 'password' => 'sales123', 'name' => 'พนักงานขาย 1', 'role' => 'sales'],
        ['username' => 'purchase1', 'password' => 'purchase123', 'name' => 'พนักงานจัดซื้อ 1', 'role' => 'purchase'],
        ['username' => 'production1', 'password' => 'production123', 'name' => 'พนักงานผลิต 1', 'role' => 'production']
    ];
    
    $results = [];
    
    foreach ($users as $userData) {
        try {
            // Hash the password
            $hashedPassword = password_hash($userData['password'], PASSWORD_DEFAULT);
            
            // Update user password
            $stmt = $pdo->prepare("
                UPDATE users 
                SET password_hash = ?, name = ?, role = ?
                WHERE username = ?
            ");
            $stmt->execute([
                $hashedPassword,
                $userData['name'],
                $userData['role'],
                $userData['username']
            ]);
            
            // Verify the password works
            $verifyStmt = $pdo->prepare("SELECT password_hash FROM users WHERE username = ?");
            $verifyStmt->execute([$userData['username']]);
            $user = $verifyStmt->fetch();
            
            $isValid = password_verify($userData['password'], $user['password_hash']);
            
            $results[] = [
                'username' => $userData['username'],
                'status' => 'success',
                'password_valid' => $isValid,
                'message' => 'Password updated successfully'
            ];
            
        } catch (Exception $e) {
            $results[] = [
                'username' => $userData['username'],
                'status' => 'error',
                'message' => $e->getMessage()
            ];
        }
    }
    
    echo json_encode([
        'status' => 'completed',
        'message' => 'Password fix completed',
        'results' => $results
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to fix passwords',
        'error' => $e->getMessage()
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
?> 