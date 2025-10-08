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
    
    // Create products table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS products (
                id SERIAL PRIMARY KEY,
                name VARCHAR(200) NOT NULL,
                code VARCHAR(50) UNIQUE NOT NULL,
                category_id INTEGER REFERENCES categories(id),
                description TEXT,
                price DECIMAL(10,2) NOT NULL DEFAULT 0,
                cost_price DECIMAL(10,2) NOT NULL DEFAULT 0,
                quantity INTEGER NOT NULL DEFAULT 0,
                min_quantity INTEGER NOT NULL DEFAULT 0,
                unit VARCHAR(20) DEFAULT 'ชิ้น',
                barcode VARCHAR(50),
                image_url TEXT,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ");
        $results[] = ['step' => 'products_table', 'status' => 'success', 'message' => 'Products table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'products_table', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Create stock_movements table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS stock_movements (
                id SERIAL PRIMARY KEY,
                product_id INTEGER REFERENCES products(id),
                movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('in', 'out', 'transfer', 'adjustment')),
                quantity INTEGER NOT NULL,
                unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
                total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
                reference_no VARCHAR(50),
                note TEXT,
                user_id INTEGER REFERENCES users(id),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ");
        $results[] = ['step' => 'stock_movements_table', 'status' => 'success', 'message' => 'Stock movements table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'stock_movements_table', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Create bundles table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS bundles (
                id SERIAL PRIMARY KEY,
                name VARCHAR(200) NOT NULL,
                code VARCHAR(50) UNIQUE NOT NULL,
                description TEXT,
                price DECIMAL(10,2) NOT NULL DEFAULT 0,
                discount_percent DECIMAL(5,2) DEFAULT 0,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ");
        $results[] = ['step' => 'bundles_table', 'status' => 'success', 'message' => 'Bundles table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'bundles_table', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Create bundle_products table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS bundle_products (
                id SERIAL PRIMARY KEY,
                bundle_id INTEGER REFERENCES bundles(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id),
                quantity INTEGER NOT NULL DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ");
        $results[] = ['step' => 'bundle_products_table', 'status' => 'success', 'message' => 'Bundle products table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'bundle_products_table', 'status' => 'error', 'message' => $e->getMessage()];
        $errorCount++;
    }
    
    // Create bundle_sales table
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS bundle_sales (
                id SERIAL PRIMARY KEY,
                bundle_id INTEGER REFERENCES bundles(id),
                quantity INTEGER NOT NULL DEFAULT 1,
                unit_price DECIMAL(10,2) NOT NULL,
                total_amount DECIMAL(10,2) NOT NULL,
                discount_amount DECIMAL(10,2) DEFAULT 0,
                user_id INTEGER REFERENCES users(id),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        ");
        $results[] = ['step' => 'bundle_sales_table', 'status' => 'success', 'message' => 'Bundle sales table created'];
        $successCount++;
    } catch (Exception $e) {
        $results[] = ['step' => 'bundle_sales_table', 'status' => 'error', 'message' => $e->getMessage()];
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
            ['เสื้อผ้า', 'เสื้อผ้าและเครื่องแต่งกาย'],
            ['เครื่องใช้ไฟฟ้า', 'เครื่องใช้ไฟฟ้าต่างๆ'],
            ['อาหาร', 'อาหารสำเร็จรูป'],
            ['เครื่องดื่ม', 'เครื่องดื่มต่างๆ']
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
    $categoryCount = 0;
    try {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
        $userCount = $stmt->fetch()['count'];
        
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM categories");
        $categoryCount = $stmt->fetch()['count'];
    } catch (Exception $e) {
        $userCount = 0;
        $categoryCount = 0;
    }
    
    echo json_encode([
        'status' => 'completed',
        'message' => "Complete schema completed. Success: $successCount, Errors: $errorCount",
        'summary' => [
            'successful' => $successCount,
            'errors' => $errorCount,
            'users_created' => $userCount,
            'categories_created' => $categoryCount
        ],
        'results' => $results
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to run complete schema',
        'error' => $e->getMessage()
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
?> 