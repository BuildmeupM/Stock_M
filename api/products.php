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

// Products API endpoints
$action = $_GET['action'] ?? '';

switch($action) {
    case 'list':
        getProducts();
        break;
    case 'add':
        addProduct();
        break;
    case 'update':
        updateProduct();
        break;
    case 'delete':
        deleteProduct();
        break;
    case 'get':
        getProduct();
        break;
    case 'search':
        searchProducts();
        break;
    case 'categories':
        getCategories();
        break;
    case 'stock_in':
        stockIn();
        break;
    case 'stock_out':
        stockOut();
        break;
    case 'stock_movements':
        getStockMovements();
        break;
    case 'low_stock':
        getLowStockProducts();
        break;
    default:
        jsonError('Invalid action');
}

function getProducts() {
    global $pdo;
    
    try {
        $page = (int)($_GET['page'] ?? 1);
        $limit = (int)($_GET['limit'] ?? 50);
        $offset = ($page - 1) * $limit;
        
        $categoryId = $_GET['category_id'] ?? null;
        $search = $_GET['search'] ?? '';
        
        $whereConditions = ['p.is_active = true'];
        $params = [];
        
        if ($categoryId) {
            $whereConditions[] = 'p.category_id = ?';
            $params[] = $categoryId;
        }
        
        if ($search) {
            $whereConditions[] = '(p.name ILIKE ? OR p.code ILIKE ?)';
            $params[] = "%$search%";
            $params[] = "%$search%";
        }
        
        $whereClause = implode(' AND ', $whereConditions);
        
        // Get total count
        $countStmt = $pdo->prepare("
            SELECT COUNT(*) as total 
            FROM products p 
            WHERE $whereClause
        ");
        $countStmt->execute($params);
        $total = $countStmt->fetch()['total'];
        
        // Get products
        $stmt = $pdo->prepare("
            SELECT p.*, c.name as category_name,
                   (p.quantity * p.price) as total_value,
                   CASE 
                       WHEN p.quantity <= p.min_quantity THEN 'Low Stock'
                       WHEN p.quantity = 0 THEN 'Out of Stock'
                       ELSE 'In Stock'
                   END as stock_status
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE $whereClause
            ORDER BY p.name
            LIMIT ? OFFSET ?
        ");
        
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $products = $stmt->fetchAll();
        
        jsonSuccess([
            'products' => $products,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => ceil($total / $limit)
            ]
        ]);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_products');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลสินค้า');
    }
}

function addProduct() {
    if (!hasPermission('add_products')) {
        jsonError('ไม่มีสิทธิ์ในการเพิ่มสินค้า', 403);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $code = sanitizeInput($data['code'] ?? '');
    $name = sanitizeInput($data['name'] ?? '');
    $categoryId = (int)($data['category_id'] ?? 0);
    $description = sanitizeInput($data['description'] ?? '');
    $price = (float)($data['price'] ?? 0);
    $costPrice = (float)($data['cost_price'] ?? 0);
    $quantity = (int)($data['quantity'] ?? 0);
    $minQuantity = (int)($data['min_quantity'] ?? 0);
    $unit = sanitizeInput($data['unit'] ?? 'ชิ้น');
    $barcode = sanitizeInput($data['barcode'] ?? '');
    
    // Validation
    if (empty($code) || empty($name)) {
        jsonError('รหัสสินค้าและชื่อสินค้าไม่สามารถเป็นค่าว่างได้');
    }
    
    if ($price <= 0) {
        jsonError('ราคาต้องมากกว่า 0');
    }
    
    try {
        // Check if product code already exists
        $stmt = $pdo->prepare("SELECT id FROM products WHERE code = ?");
        $stmt->execute([$code]);
        if ($stmt->fetch()) {
            jsonError('รหัสสินค้านี้มีอยู่ในระบบแล้ว');
        }
        
        // Insert product
        $stmt = $pdo->prepare("
            INSERT INTO products (code, name, category_id, description, price, cost_price, quantity, min_quantity, unit, barcode)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $code,
            $name,
            $categoryId ?: null,
            $description,
            $price,
            $costPrice ?: null,
            $quantity,
            $minQuantity,
            $unit,
            $barcode
        ]);
        
        $productId = $pdo->lastInsertId();
        
        // If initial quantity > 0, create stock movement
        if ($quantity > 0) {
            $stmt = $pdo->prepare("
                INSERT INTO stock_movements (product_id, movement_type, quantity, unit_price, total_amount, reference_no, note, user_id)
                VALUES (?, 'in', ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $productId,
                $quantity,
                $costPrice ?: $price,
                $quantity * ($costPrice ?: $price),
                'INITIAL',
                'Initial stock',
                getCurrentUserId()
            ]);
        }
        
        jsonSuccess(['id' => $productId], 'เพิ่มสินค้าสำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'add_product');
        jsonError('เกิดข้อผิดพลาดในการเพิ่มสินค้า');
    }
}

function updateProduct() {
    if (!hasPermission('edit_products')) {
        jsonError('ไม่มีสิทธิ์ในการแก้ไขสินค้า', 403);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $productId = (int)($data['id'] ?? 0);
    
    if (!$productId) {
        jsonError('ไม่พบรหัสสินค้า');
    }
    
    $name = sanitizeInput($data['name'] ?? '');
    $categoryId = (int)($data['category_id'] ?? 0);
    $description = sanitizeInput($data['description'] ?? '');
    $price = (float)($data['price'] ?? 0);
    $costPrice = (float)($data['cost_price'] ?? 0);
    $minQuantity = (int)($data['min_quantity'] ?? 0);
    $unit = sanitizeInput($data['unit'] ?? 'ชิ้น');
    $barcode = sanitizeInput($data['barcode'] ?? '');
    
    if (empty($name)) {
        jsonError('ชื่อสินค้าไม่สามารถเป็นค่าว่างได้');
    }
    
    if ($price <= 0) {
        jsonError('ราคาต้องมากกว่า 0');
    }
    
    try {
        $stmt = $pdo->prepare("
            UPDATE products 
            SET name = ?, category_id = ?, description = ?, price = ?, cost_price = ?, 
                min_quantity = ?, unit = ?, barcode = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");
        
        $stmt->execute([
            $name,
            $categoryId ?: null,
            $description,
            $price,
            $costPrice ?: null,
            $minQuantity,
            $unit,
            $barcode,
            $productId
        ]);
        
        jsonSuccess(null, 'อัปเดตสินค้าสำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'update_product');
        jsonError('เกิดข้อผิดพลาดในการอัปเดตสินค้า');
    }
}

function deleteProduct() {
    if (!hasPermission('delete_products')) {
        jsonError('ไม่มีสิทธิ์ในการลบสินค้า', 403);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $productId = (int)($data['id'] ?? 0);
    
    if (!$productId) {
        jsonError('ไม่พบรหัสสินค้า');
    }
    
    try {
        // Soft delete - set is_active to false
        $stmt = $pdo->prepare("UPDATE products SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = ?");
        $stmt->execute([$productId]);
        
        jsonSuccess(null, 'ลบสินค้าสำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'delete_product');
        jsonError('เกิดข้อผิดพลาดในการลบสินค้า');
    }
}

function getProduct() {
    global $pdo;
    
    $productId = (int)($_GET['id'] ?? 0);
    
    if (!$productId) {
        jsonError('ไม่พบรหัสสินค้า');
    }
    
    try {
        $stmt = $pdo->prepare("
            SELECT p.*, c.name as category_name,
                   (p.quantity * p.price) as total_value
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.id = ? AND p.is_active = true
        ");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        if ($product) {
            jsonSuccess($product);
        } else {
            jsonError('ไม่พบสินค้า');
        }
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_product');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลสินค้า');
    }
}

function searchProducts() {
    global $pdo;
    
    $search = sanitizeInput($_GET['q'] ?? '');
    
    if (empty($search)) {
        jsonError('กรุณาระบุคำค้นหา');
    }
    
    try {
        $stmt = $pdo->prepare("
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = true 
            AND (p.name ILIKE ? OR p.code ILIKE ? OR p.barcode ILIKE ?)
            ORDER BY p.name
            LIMIT 20
        ");
        
        $searchTerm = "%$search%";
        $stmt->execute([$searchTerm, $searchTerm, $searchTerm]);
        $products = $stmt->fetchAll();
        
        jsonSuccess($products);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'search_products');
        jsonError('เกิดข้อผิดพลาดในการค้นหาสินค้า');
    }
}

function getCategories() {
    global $pdo;
    
    try {
        $stmt = $pdo->query("SELECT * FROM categories ORDER BY name");
        $categories = $stmt->fetchAll();
        
        jsonSuccess($categories);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_categories');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลหมวดหมู่');
    }
}

function stockIn() {
    if (!hasPermission('stock_in')) {
        jsonError('ไม่มีสิทธิ์ในการรับสินค้า', 403);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $productId = (int)($data['product_id'] ?? 0);
    $quantity = (int)($data['quantity'] ?? 0);
    $unitPrice = (float)($data['unit_price'] ?? 0);
    $referenceNo = sanitizeInput($data['reference_no'] ?? '');
    $note = sanitizeInput($data['note'] ?? '');
    
    if (!$productId || $quantity <= 0 || $unitPrice <= 0) {
        jsonError('ข้อมูลไม่ถูกต้อง');
    }
    
    $pdo->beginTransaction();
    
    try {
        // Add stock movement
        $stmt = $pdo->prepare("
            INSERT INTO stock_movements (product_id, movement_type, quantity, unit_price, total_amount, reference_no, note, user_id)
            VALUES (?, 'in', ?, ?, ?, ?, ?, ?)
        ");
        
        $totalAmount = $quantity * $unitPrice;
        $stmt->execute([
            $productId,
            $quantity,
            $unitPrice,
            $totalAmount,
            $referenceNo,
            $note,
            getCurrentUserId()
        ]);
        
        // Update product quantity
        $stmt = $pdo->prepare("UPDATE products SET quantity = quantity + ? WHERE id = ?");
        $stmt->execute([$quantity, $productId]);
        
        $pdo->commit();
        jsonSuccess(null, 'รับสินค้าเข้าสำเร็จ');
    } catch (Exception $e) {
        $pdo->rollBack();
        logDBError($e->getMessage(), 'stock_in');
        jsonError('เกิดข้อผิดพลาดในการรับสินค้า');
    }
}

function stockOut() {
    if (!hasPermission('stock_out')) {
        jsonError('ไม่มีสิทธิ์ในการเบิกสินค้า', 403);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $productId = (int)($data['product_id'] ?? 0);
    $quantity = (int)($data['quantity'] ?? 0);
    $unitPrice = (float)($data['unit_price'] ?? 0);
    $referenceNo = sanitizeInput($data['reference_no'] ?? '');
    $note = sanitizeInput($data['note'] ?? '');
    
    if (!$productId || $quantity <= 0 || $unitPrice <= 0) {
        jsonError('ข้อมูลไม่ถูกต้อง');
    }
    
    $pdo->beginTransaction();
    
    try {
        // Check stock availability
        $stmt = $pdo->prepare("SELECT quantity FROM products WHERE id = ?");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        if (!$product || $product['quantity'] < $quantity) {
            $pdo->rollBack();
            jsonError('สินค้าในสต๊อกไม่เพียงพอ');
        }
        
        // Add stock movement
        $stmt = $pdo->prepare("
            INSERT INTO stock_movements (product_id, movement_type, quantity, unit_price, total_amount, reference_no, note, user_id)
            VALUES (?, 'out', ?, ?, ?, ?, ?, ?)
        ");
        
        $totalAmount = $quantity * $unitPrice;
        $stmt->execute([
            $productId,
            $quantity,
            $unitPrice,
            $totalAmount,
            $referenceNo,
            $note,
            getCurrentUserId()
        ]);
        
        // Update product quantity
        $stmt = $pdo->prepare("UPDATE products SET quantity = quantity - ? WHERE id = ?");
        $stmt->execute([$quantity, $productId]);
        
        $pdo->commit();
        jsonSuccess(null, 'เบิกสินค้าสำเร็จ');
    } catch (Exception $e) {
        $pdo->rollBack();
        logDBError($e->getMessage(), 'stock_out');
        jsonError('เกิดข้อผิดพลาดในการเบิกสินค้า');
    }
}

function getStockMovements() {
    global $pdo;
    
    $productId = (int)($_GET['product_id'] ?? 0);
    $page = (int)($_GET['page'] ?? 1);
    $limit = (int)($_GET['limit'] ?? 50);
    $offset = ($page - 1) * $limit;
    
    try {
        $whereConditions = ['1=1'];
        $params = [];
        
        if ($productId) {
            $whereConditions[] = 'sm.product_id = ?';
            $params[] = $productId;
        }
        
        $whereClause = implode(' AND ', $whereConditions);
        
        // Get total count
        $countStmt = $pdo->prepare("
            SELECT COUNT(*) as total 
            FROM stock_movements sm
            WHERE $whereClause
        ");
        $countStmt->execute($params);
        $total = $countStmt->fetch()['total'];
        
        // Get movements
        $stmt = $pdo->prepare("
            SELECT sm.*, p.name as product_name, p.code as product_code, u.name as user_name
            FROM stock_movements sm
            JOIN products p ON sm.product_id = p.id
            LEFT JOIN users u ON sm.user_id = u.id
            WHERE $whereClause
            ORDER BY sm.movement_date DESC
            LIMIT ? OFFSET ?
        ");
        
        $params[] = $limit;
        $params[] = $offset;
        $stmt->execute($params);
        $movements = $stmt->fetchAll();
        
        jsonSuccess([
            'movements' => $movements,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => ceil($total / $limit)
            ]
        ]);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_stock_movements');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลการเคลื่อนไหวสต๊อก');
    }
}

function getLowStockProducts() {
    global $pdo;
    
    try {
        $stmt = $pdo->prepare("
            SELECT p.*, c.name as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = true AND p.quantity <= p.min_quantity
            ORDER BY p.quantity ASC
        ");
        $stmt->execute();
        $products = $stmt->fetchAll();
        
        jsonSuccess($products);
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_low_stock_products');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลสินค้าใกล้หมด');
    }
}
?> 