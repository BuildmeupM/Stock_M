<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

require_once 'config/database.php';

try {
    $results = [];
    $successCount = 0;
    $errorCount = 0;
    
    // Create function for updated_at
    try {
        $pdo->exec("
            CREATE OR REPLACE FUNCTION update_updated_at_column()
            RETURNS TRIGGER AS $$
            BEGIN
                NEW.updated_at = CURRENT_TIMESTAMP;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;
        ");
        $results[] = ['step' => 'function', 'status' => 'success', 'message' => 'Function created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'function', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Create users table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE,
                role VARCHAR(20) NOT NULL DEFAULT 'user',
                department VARCHAR(50),
                phone VARCHAR(20),
                profile_image TEXT,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP
            );
        ");
        $results[] = ['step' => 'users_table', 'status' => 'success', 'message' => 'Users table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'users_table', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Create categories table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS categories (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                description TEXT,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ");
        $results[] = ['step' => 'categories_table', 'status' => 'success', 'message' => 'Categories table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'categories_table', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Insert initial users
    try {
        $users = [
            ['admin', 'admin123', 'ผู้ดูแลระบบ', 'admin'],
            ['sales1', 'sales123', 'พนักงานขาย 1', 'sales'],
            ['purchase1', 'purchase123', 'พนักงานจัดซื้อ 1', 'purchase'],
            ['production1', 'production123', 'พนักงานผลิต 1', 'production']
        ];
        
        foreach ($users as $user) {
            $hashedPassword = password_hash($user[1], PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("
                INSERT INTO users (username, password_hash, name, role) 
                VALUES (?, ?, ?, ?) 
                ON CONFLICT (username) DO UPDATE SET 
                password_hash = EXCLUDED.password_hash,
                name = EXCLUDED.name,
                role = EXCLUDED.role
            ");
            $stmt->execute([$user[0], $hashedPassword, $user[2], $user[3]]);
        }
        
        $results[] = ['step' => 'insert_users', 'status' => 'success', 'message' => 'Users inserted'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'insert_users', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Insert categories
    try {
        $categories = [
            ['เครื่องดื่ม', 'เครื่องดื่มต่างๆ'],
            ['อาหาร', 'อาหารสำเร็จรูป'],
            ['เครื่องใช้ไฟฟ้า', 'เครื่องใช้ไฟฟ้าต่างๆ'],
            ['เสื้อผ้า', 'เสื้อผ้าและเครื่องแต่งกาย']
        ];
        
        foreach ($categories as $category) {
            $stmt = $pdo->prepare("
                INSERT INTO categories (name, description) 
                VALUES (?, ?) 
                ON CONFLICT DO NOTHING
            ");
            $stmt->execute($category);
        }
        
        $results[] = ['step' => 'insert_categories', 'status' => 'success', 'message' => 'Categories inserted'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'insert_categories', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Check final result
    $userCount = 0;
    try {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
        $userCount = $stmt->fetch()['count'];
    } catch (Exception $e) {
        $userCount = 0;
    }
    
    echo json_encode([
        'status' => 'completed',
        'message' => "Simple schema completed. Success: $successCount, Errors: $errorCount",
        'summary' => [
            'successful' => $successCount,
            'errors' => $errorCount,
            'users_created' => $userCount
        ],
        'results' => $results
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to run simple schema',
        'error' => $e->getMessage()
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
?> 