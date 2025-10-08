<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

// Bundles API endpoints
$action = $_GET['action'] ?? '';

switch($action) {
    case 'list':
        getBundles();
        break;
    case 'add':
        addBundle();
        break;
    case 'update':
        updateBundle();
        break;
    case 'delete':
        deleteBundle();
        break;
    case 'get':
        getBundle();
        break;
    case 'sell':
        sellBundle();
        break;
    case 'sales_history':
        getBundleSalesHistory();
        break;
    case 'stats':
        getBundleStats();
        break;
    default:
        jsonError('Invalid action');
}

function getBundles() {
    global $pdo;
    
    try {
        $page = (int)($_GET['page'] ?? 1);
        $limit = (int)($_GET['limit'] ?? 50);
        $offset = ($page - 1) * $limit;
        
        $category = $_GET['category'] ?? '';
        $search = $_GET['search'] ?? '';
        
        $whereConditions = ['b.is_active = true'];
        $params = [];
        
        if ($category) {
            $whereConditions[] = 'b.category = ?';
            $params[] = $category;
        }
        
        if ($search) {
            $whereConditions[] = 'b.name ILIKE ?';
            $params[] = "%$search%";
        }
        
        $whereClause = implode(' AND ', $whereConditions);
        
        // Get total count
        $countStmt = $pdo->prepare("
            SELECT COUNT(*) as total 
            FROM bundles b 
            WHERE $whereClause
        ");
        $countStmt->execute($params);
        $total = $countStmt->fetch()['total'];
        
        // Get bundles
        $stmt = $pdo->prepare("
            SELECT b.*, 
                   COUNT(bp.id) as product_count,
                   SUM(bp.quantity) as total_items
            FROM bundles b
            LEFT JOIN bundle_products bp ON b.id = bp.bundle_id
            WHERE $whereClause
            GROUP BY b.id
            ORDER BY b.name
            LIMIT ? OFFSET ?
        ");
        
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $bundles = $stmt->fetchAll();
        
        // Get products for each bundle
        foreach ($bundles as &$bundle) {
            $stmt = $pdo->prepare("
                SELECT bp.*, p.name as product_name, p.code as product_code
                FROM bundle_products bp
                JOIN products p ON bp.product_id = p.id
                WHERE bp.bundle_id = ?
            ");
            $stmt->execute([$bundle['id']]);
            $bundle['products'] = $stmt->fetchAll();
        }
        
        jsonSuccess([
            'bundles' => $bundles,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => ceil($total / $limit)
            ]
        ]);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_bundles');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลชุดสินค้า');
    }
}

function addBundle() {
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $name = sanitizeInput($data['name'] ?? '');
    $category = sanitizeInput($data['category'] ?? '');
    $description = sanitizeInput($data['description'] ?? '');
    $price = (float)($data['price'] ?? 0);
    $discountPercent = (float)($data['discount_percent'] ?? 0);
    $products = $data['products'] ?? [];
    
    if (empty($name) || $price <= 0) {
        jsonError('ชื่อชุดสินค้าและราคาไม่สามารถเป็นค่าว่างได้');
    }
    
    if (empty($products)) {
        jsonError('กรุณาเพิ่มสินค้าในชุดอย่างน้อย 1 รายการ');
    }
    
    $pdo->beginTransaction();
    
    try {
        // Add bundle
        $stmt = $pdo->prepare("
            INSERT INTO bundles (name, category, description, price, discount_percent)
            VALUES (?, ?, ?, ?, ?)
            RETURNING id
        ");
        
        $stmt->execute([
            $name,
            $category,
            $description,
            $price,
            $discountPercent
        ]);
        
        $bundleId = $pdo->lastInsertId();
        
        // Add bundle products
        $stmt = $pdo->prepare("
            INSERT INTO bundle_products (bundle_id, product_id, quantity, price)
            VALUES (?, ?, ?, ?)
        ");
        
        foreach ($products as $product) {
            $stmt->execute([
                $bundleId,
                $product['product_id'],
                $product['quantity'],
                $product['price']
            ]);
        }
        
        $pdo->commit();
        jsonSuccess(['id' => $bundleId], 'สร้างชุดสินค้าสำเร็จ');
    } catch (Exception $e) {
        $pdo->rollBack();
        logDBError($e->getMessage(), 'add_bundle');
        jsonError('เกิดข้อผิดพลาดในการสร้างชุดสินค้า');
    }
}

function updateBundle() {
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $bundleId = (int)($data['id'] ?? 0);
    
    if (!$bundleId) {
        jsonError('ไม่พบรหัสชุดสินค้า');
    }
    
    $name = sanitizeInput($data['name'] ?? '');
    $category = sanitizeInput($data['category'] ?? '');
    $description = sanitizeInput($data['description'] ?? '');
    $price = (float)($data['price'] ?? 0);
    $discountPercent = (float)($data['discount_percent'] ?? 0);
    $products = $data['products'] ?? [];
    
    if (empty($name) || $price <= 0) {
        jsonError('ชื่อชุดสินค้าและราคาไม่สามารถเป็นค่าว่างได้');
    }
    
    $pdo->beginTransaction();
    
    try {
        // Update bundle
        $stmt = $pdo->prepare("
            UPDATE bundles 
            SET name = ?, category = ?, description = ?, price = ?, discount_percent = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");
        
        $stmt->execute([
            $name,
            $category,
            $description,
            $price,
            $discountPercent,
            $bundleId
        ]);
        
        // Delete existing bundle products
        $stmt = $pdo->prepare("DELETE FROM bundle_products WHERE bundle_id = ?");
        $stmt->execute([$bundleId]);
        
        // Add new bundle products
        if (!empty($products)) {
            $stmt = $pdo->prepare("
                INSERT INTO bundle_products (bundle_id, product_id, quantity, price)
                VALUES (?, ?, ?, ?)
            ");
            
            foreach ($products as $product) {
                $stmt->execute([
                    $bundleId,
                    $product['product_id'],
                    $product['quantity'],
                    $product['price']
                ]);
            }
        }
        
        $pdo->commit();
        jsonSuccess(null, 'อัปเดตชุดสินค้าสำเร็จ');
    } catch (Exception $e) {
        $pdo->rollBack();
        logDBError($e->getMessage(), 'update_bundle');
        jsonError('เกิดข้อผิดพลาดในการอัปเดตชุดสินค้า');
    }
}

function deleteBundle() {
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $bundleId = (int)($data['id'] ?? 0);
    
    if (!$bundleId) {
        jsonError('ไม่พบรหัสชุดสินค้า');
    }
    
    try {
        // Soft delete
        $stmt = $pdo->prepare("UPDATE bundles SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = ?");
        $stmt->execute([$bundleId]);
        
        jsonSuccess(null, 'ลบชุดสินค้าสำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'delete_bundle');
        jsonError('เกิดข้อผิดพลาดในการลบชุดสินค้า');
    }
}

function getBundle() {
    global $pdo;
    
    $bundleId = (int)($_GET['id'] ?? 0);
    
    if (!$bundleId) {
        jsonError('ไม่พบรหัสชุดสินค้า');
    }
    
    try {
        // Get bundle details
        $stmt = $pdo->prepare("
            SELECT b.*, 
                   COUNT(bp.id) as product_count,
                   SUM(bp.quantity) as total_items
            FROM bundles b
            LEFT JOIN bundle_products bp ON b.id = bp.bundle_id
            WHERE b.id = ? AND b.is_active = true
            GROUP BY b.id
        ");
        $stmt->execute([$bundleId]);
        $bundle = $stmt->fetch();
        
        if (!$bundle) {
            jsonError('ไม่พบชุดสินค้า');
        }
        
        // Get bundle products
        $stmt = $pdo->prepare("
            SELECT bp.*, p.name as product_name, p.code as product_code, p.quantity as current_stock
            FROM bundle_products bp
            JOIN products p ON bp.product_id = p.id
            WHERE bp.bundle_id = ?
        ");
        $stmt->execute([$bundleId]);
        $bundle['products'] = $stmt->fetchAll();
        
        jsonSuccess($bundle);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_bundle');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลชุดสินค้า');
    }
}

function sellBundle() {
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $bundleId = (int)($data['bundle_id'] ?? 0);
    $quantity = (int)($data['quantity'] ?? 0);
    $customerName = sanitizeInput($data['customer_name'] ?? '');
    $customerPhone = sanitizeInput($data['customer_phone'] ?? '');
    $note = sanitizeInput($data['note'] ?? '');
    
    if (!$bundleId || $quantity <= 0) {
        jsonError('ข้อมูลไม่ถูกต้อง');
    }
    
    $pdo->beginTransaction();
    
    try {
        // Get bundle details
        $stmt = $pdo->prepare("
            SELECT b.*, bp.product_id, bp.quantity as bundle_quantity
            FROM bundles b
            JOIN bundle_products bp ON b.id = bp.bundle_id
            WHERE b.id = ? AND b.is_active = true
        ");
        $stmt->execute([$bundleId]);
        $bundleProducts = $stmt->fetchAll();
        
        if (empty($bundleProducts)) {
            $pdo->rollBack();
            jsonError('ไม่พบชุดสินค้า');
        }
        
        $bundle = [
            'id' => $bundleProducts[0]['id'],
            'name' => $bundleProducts[0]['name'],
            'price' => $bundleProducts[0]['price'],
            'discount_percent' => $bundleProducts[0]['discount_percent']
        ];
        
        // Check stock availability for each product
        foreach ($bundleProducts as $bundleProduct) {
            $stmt = $pdo->prepare("SELECT quantity FROM products WHERE id = ?");
            $stmt->execute([$bundleProduct['product_id']]);
            $product = $stmt->fetch();
            
            $requiredQuantity = $bundleProduct['bundle_quantity'] * $quantity;
            
            if (!$product || $product['quantity'] < $requiredQuantity) {
                $pdo->rollBack();
                jsonError('สินค้าในสต๊อกไม่เพียงพอสำหรับการขายชุด');
            }
        }
        
        // Calculate total amount
        $totalAmount = $bundle['price'] * $quantity;
        $discountAmount = ($totalAmount * $bundle['discount_percent']) / 100;
        $finalAmount = $totalAmount - $discountAmount;
        
        // Create bundle sale record
        $stmt = $pdo->prepare("
            INSERT INTO bundle_sales (bundle_id, quantity, unit_price, total_amount, discount_amount, final_amount, customer_name, customer_phone, note, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            RETURNING id
        ");
        
        $stmt->execute([
            $bundleId,
            $quantity,
            $bundle['price'],
            $totalAmount,
            $discountAmount,
            $finalAmount,
            $customerName,
            $customerPhone,
            $note,
            getCurrentUserId()
        ]);
        
        $saleId = $pdo->lastInsertId();
        
        // Deduct stock for each product
        foreach ($bundleProducts as $bundleProduct) {
            $deductQuantity = $bundleProduct['bundle_quantity'] * $quantity;
            
            // Update product quantity
            $stmt = $pdo->prepare("UPDATE products SET quantity = quantity - ? WHERE id = ?");
            $stmt->execute([$deductQuantity, $bundleProduct['product_id']]);
            
            // Create stock movement for each product
            $stmt = $pdo->prepare("
                INSERT INTO stock_movements (product_id, movement_type, quantity, unit_price, total_amount, reference_no, note, user_id)
                VALUES (?, 'out', ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $bundleProduct['product_id'],
                $deductQuantity,
                0, // No unit price for bundle sales
                0, // No total amount for bundle sales
                'BUNDLE-' . $saleId,
                'Bundle sale: ' . $bundle['name'],
                getCurrentUserId()
            ]);
        }
        
        $pdo->commit();
        jsonSuccess(['sale_id' => $saleId], 'ขายชุดสินค้าสำเร็จ');
    } catch (Exception $e) {
        $pdo->rollBack();
        logDBError($e->getMessage(), 'sell_bundle');
        jsonError('เกิดข้อผิดพลาดในการขายชุดสินค้า');
    }
}

function getBundleSalesHistory() {
    global $pdo;
    
    try {
        $page = (int)($_GET['page'] ?? 1);
        $limit = (int)($_GET['limit'] ?? 50);
        $offset = ($page - 1) * $limit;
        
        $bundleId = (int)($_GET['bundle_id'] ?? 0);
        
        $whereConditions = ['1=1'];
        $params = [];
        
        if ($bundleId) {
            $whereConditions[] = 'bs.bundle_id = ?';
            $params[] = $bundleId;
        }
        
        $whereClause = implode(' AND ', $whereConditions);
        
        // Get total count
        $countStmt = $pdo->prepare("
            SELECT COUNT(*) as total 
            FROM bundle_sales bs
            WHERE $whereClause
        ");
        $countStmt->execute($params);
        $total = $countStmt->fetch()['total'];
        
        // Get sales history
        $stmt = $pdo->prepare("
            SELECT bs.*, b.name as bundle_name, u.name as user_name
            FROM bundle_sales bs
            JOIN bundles b ON bs.bundle_id = b.id
            LEFT JOIN users u ON bs.user_id = u.id
            WHERE $whereClause
            ORDER BY bs.sale_date DESC
            LIMIT ? OFFSET ?
        ");
        
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $sales = $stmt->fetchAll();
        
        jsonSuccess([
            'sales' => $sales,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => ceil($total / $limit)
            ]
        ]);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_bundle_sales_history');
        jsonError('เกิดข้อผิดพลาดในการดึงประวัติการขายชุดสินค้า');
    }
}

function getBundleStats() {
    global $pdo;
    
    try {
        // Total bundles
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM bundles WHERE is_active = true");
        $totalBundles = $stmt->fetch()['total'];
        
        // Today's sales
        $stmt = $pdo->prepare("
            SELECT COUNT(*) as count, COALESCE(SUM(final_amount), 0) as revenue
            FROM bundle_sales 
            WHERE DATE(sale_date) = CURRENT_DATE
        ");
        $stmt->execute();
        $todaySales = $stmt->fetch();
        
        // Monthly revenue
        $stmt = $pdo->prepare("
            SELECT COALESCE(SUM(final_amount), 0) as revenue
            FROM bundle_sales 
            WHERE DATE_TRUNC('month', sale_date) = DATE_TRUNC('month', CURRENT_DATE)
        ");
        $stmt->execute();
        $monthlyRevenue = $stmt->fetch()['revenue'];
        
        // Popular bundles
        $stmt = $pdo->prepare("
            SELECT b.name, COUNT(bs.id) as sales_count, SUM(bs.quantity) as total_quantity
            FROM bundles b
            LEFT JOIN bundle_sales bs ON b.id = bs.bundle_id
            WHERE b.is_active = true
            GROUP BY b.id, b.name
            ORDER BY sales_count DESC
            LIMIT 5
        ");
        $stmt->execute();
        $popularBundles = $stmt->fetchAll();
        
        jsonSuccess([
            'total_bundles' => $totalBundles,
            'today_sales' => [
                'count' => $todaySales['count'],
                'revenue' => $todaySales['revenue']
            ],
            'monthly_revenue' => $monthlyRevenue,
            'popular_bundles' => $popularBundles
        ]);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_bundle_stats');
        jsonError('เกิดข้อผิดพลาดในการดึงสถิติชุดสินค้า');
    }
}
?> 