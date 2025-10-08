<?php
// Add Sample Data
// เพิ่มข้อมูลตัวอย่าง

header('Content-Type: text/html; charset=utf-8');

echo "<h2>เพิ่มข้อมูลตัวอย่าง StockPro</h2>";

try {
    // Database settings
    $host = 'localhost';
    $port = '57558';
    $dbname = 'stock_management';
    $user = 'postgres';
    $pass = 'admin'; // เปลี่ยนเป็นรหัสผ่านของคุณ
    
    echo "<h3>1. เชื่อมต่อฐานข้อมูล</h3>";
    
    $pdo = new PDO(
        "pgsql:host=$host;port=$port;dbname=$dbname",
        $user,
        $pass,
        array(
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        )
    );
    
    echo "✅ <strong>เชื่อมต่อฐานข้อมูลสำเร็จ!</strong><br>";
    
    // Check if tables exist
    echo "<h3>2. ตรวจสอบตาราง</h3>";
    $stmt = $pdo->query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name");
    $tables = $stmt->fetchAll();
    
    if (count($tables) == 0) {
        throw new Exception("ไม่พบตารางในฐานข้อมูล กรุณารัน run-schema.php ก่อน");
    }
    
    echo "✅ พบตาราง " . count($tables) . " ตาราง<br>";
    
    // Sample data arrays
    $sampleData = [
        'categories' => [
            ['name' => 'เครื่องดื่ม', 'description' => 'เครื่องดื่มต่างๆ'],
            ['name' => 'อาหาร', 'description' => 'อาหารสำเร็จรูป'],
            ['name' => 'เครื่องใช้ไฟฟ้า', 'description' => 'เครื่องใช้ไฟฟ้าต่างๆ'],
            ['name' => 'เสื้อผ้า', 'description' => 'เสื้อผ้าและเครื่องแต่งกาย'],
            ['name' => 'เครื่องสำอาง', 'description' => 'เครื่องสำอางและความงาม'],
            ['name' => 'หนังสือ', 'description' => 'หนังสือและสื่อการเรียนรู้']
        ],
        'products' => [
            ['code' => 'P001', 'name' => 'น้ำอัดลมโค้ก', 'category_id' => 1, 'description' => 'น้ำอัดลมโค้ก 330ml', 'price' => 15.00, 'cost_price' => 10.00, 'quantity' => 100, 'min_quantity' => 10, 'unit' => 'ขวด'],
            ['code' => 'P002', 'name' => 'น้ำอัดลมเป๊ปซี่', 'category_id' => 1, 'description' => 'น้ำอัดลมเป๊ปซี่ 330ml', 'price' => 15.00, 'cost_price' => 10.00, 'quantity' => 80, 'min_quantity' => 10, 'unit' => 'ขวด'],
            ['code' => 'P003', 'name' => 'ขนมปัง', 'category_id' => 2, 'description' => 'ขนมปังขาว 1 แพ็ค', 'price' => 25.00, 'cost_price' => 18.00, 'quantity' => 50, 'min_quantity' => 5, 'unit' => 'แพ็ค'],
            ['code' => 'P004', 'name' => 'นมสด', 'category_id' => 2, 'description' => 'นมสด 1 ลิตร', 'price' => 45.00, 'cost_price' => 35.00, 'quantity' => 30, 'min_quantity' => 5, 'unit' => 'ขวด'],
            ['code' => 'P005', 'name' => 'พัดลมตั้งพื้น', 'category_id' => 3, 'description' => 'พัดลมตั้งพื้น 16 นิ้ว', 'price' => 1200.00, 'cost_price' => 900.00, 'quantity' => 15, 'min_quantity' => 3, 'unit' => 'เครื่อง'],
            ['code' => 'P006', 'name' => 'เสื้อยืด', 'category_id' => 4, 'description' => 'เสื้อยืดคอกลม ขนาด L', 'price' => 199.00, 'cost_price' => 120.00, 'quantity' => 25, 'min_quantity' => 5, 'unit' => 'ตัว'],
            ['code' => 'P007', 'name' => 'ครีมบำรุงผิว', 'category_id' => 5, 'description' => 'ครีมบำรุงผิวหน้า 50ml', 'price' => 350.00, 'cost_price' => 250.00, 'quantity' => 20, 'min_quantity' => 3, 'unit' => 'ขวด'],
            ['code' => 'P008', 'name' => 'หนังสือการเงินส่วนบุคคล', 'category_id' => 6, 'description' => 'หนังสือสอนการจัดการการเงิน', 'price' => 299.00, 'cost_price' => 200.00, 'quantity' => 10, 'min_quantity' => 2, 'unit' => 'เล่ม']
        ],
        'suppliers' => [
            ['name' => 'บริษัท เครื่องดื่มไทย จำกัด', 'contact_person' => 'คุณสมชาย', 'phone' => '02-123-4567', 'email' => 'contact@beverage.co.th', 'address' => 'กรุงเทพมหานคร'],
            ['name' => 'บริษัท อาหารสด จำกัด', 'contact_person' => 'คุณสมหญิง', 'phone' => '02-234-5678', 'email' => 'info@freshfood.co.th', 'address' => 'นนทบุรี'],
            ['name' => 'บริษัท เครื่องใช้ไฟฟ้า จำกัด', 'contact_person' => 'คุณสมศักดิ์', 'phone' => '02-345-6789', 'email' => 'sales@electronics.co.th', 'address' => 'ปทุมธานี'],
            ['name' => 'บริษัท เสื้อผ้าแฟชั่น จำกัด', 'contact_person' => 'คุณสมศรี', 'phone' => '02-456-7890', 'email' => 'fashion@clothing.co.th', 'address' => 'กรุงเทพมหานคร']
        ],
        'bundles' => [
            ['name' => 'ชุดเครื่องดื่ม', 'category' => 'เครื่องดื่ม', 'description' => 'โค้ก + เป๊ปซี่ อย่างละ 1 ขวด', 'price' => 25.00, 'discount_percent' => 10.00],
            ['name' => 'ชุดอาหารเช้า', 'category' => 'อาหาร', 'description' => 'ขนมปัง + นมสด', 'price' => 60.00, 'discount_percent' => 15.00],
            ['name' => 'ชุดเครื่องสำอาง', 'category' => 'เครื่องสำอาง', 'description' => 'ครีมบำรุงผิว + โลชั่น', 'price' => 500.00, 'discount_percent' => 20.00]
        ]
    ];
    
    $insertCount = 0;
    $errorCount = 0;
    
    echo "<h3>3. เพิ่มข้อมูลตัวอย่าง</h3>";
    echo "<div style='max-height: 400px; overflow-y: auto; border: 1px solid #ccc; padding: 10px; background: #f9f9f9;'>";
    
    // Insert categories
    echo "<h4>เพิ่มหมวดหมู่สินค้า:</h4>";
    foreach ($sampleData['categories'] as $category) {
        try {
            $stmt = $pdo->prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
            $stmt->execute([$category['name'], $category['description']]);
            echo "✅ เพิ่มหมวดหมู่: " . $category['name'] . "<br>";
            $insertCount++;
        } catch (Exception $e) {
            if (strpos($e->getMessage(), 'duplicate key') !== false) {
                echo "⚠️ หมวดหมู่ " . $category['name'] . " มีอยู่แล้ว<br>";
            } else {
                echo "❌ ผิดพลาด: " . $e->getMessage() . "<br>";
                $errorCount++;
            }
        }
    }
    
    // Insert products
    echo "<h4>เพิ่มสินค้า:</h4>";
    foreach ($sampleData['products'] as $product) {
        try {
            $stmt = $pdo->prepare("INSERT INTO products (code, name, category_id, description, price, cost_price, quantity, min_quantity, unit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $product['code'], $product['name'], $product['category_id'], 
                $product['description'], $product['price'], $product['cost_price'], 
                $product['quantity'], $product['min_quantity'], $product['unit']
            ]);
            echo "✅ เพิ่มสินค้า: " . $product['name'] . " (รหัส: " . $product['code'] . ")<br>";
            $insertCount++;
        } catch (Exception $e) {
            if (strpos($e->getMessage(), 'duplicate key') !== false) {
                echo "⚠️ สินค้า " . $product['name'] . " มีอยู่แล้ว<br>";
            } else {
                echo "❌ ผิดพลาด: " . $e->getMessage() . "<br>";
                $errorCount++;
            }
        }
    }
    
    // Insert suppliers
    echo "<h4>เพิ่มผู้จัดจำหน่าย:</h4>";
    foreach ($sampleData['suppliers'] as $supplier) {
        try {
            $stmt = $pdo->prepare("INSERT INTO suppliers (name, contact_person, phone, email, address) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$supplier['name'], $supplier['contact_person'], $supplier['phone'], $supplier['email'], $supplier['address']]);
            echo "✅ เพิ่มผู้จัดจำหน่าย: " . $supplier['name'] . "<br>";
            $insertCount++;
        } catch (Exception $e) {
            if (strpos($e->getMessage(), 'duplicate key') !== false) {
                echo "⚠️ ผู้จัดจำหน่าย " . $supplier['name'] . " มีอยู่แล้ว<br>";
            } else {
                echo "❌ ผิดพลาด: " . $e->getMessage() . "<br>";
                $errorCount++;
            }
        }
    }
    
    // Insert bundles
    echo "<h4>เพิ่มชุดสินค้า:</h4>";
    foreach ($sampleData['bundles'] as $bundle) {
        try {
            $stmt = $pdo->prepare("INSERT INTO bundles (name, category, description, price, discount_percent) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$bundle['name'], $bundle['category'], $bundle['description'], $bundle['price'], $bundle['discount_percent']]);
            echo "✅ เพิ่มชุดสินค้า: " . $bundle['name'] . "<br>";
            $insertCount++;
        } catch (Exception $e) {
            if (strpos($e->getMessage(), 'duplicate key') !== false) {
                echo "⚠️ ชุดสินค้า " . $bundle['name'] . " มีอยู่แล้ว<br>";
            } else {
                echo "❌ ผิดพลาด: " . $e->getMessage() . "<br>";
                $errorCount++;
            }
        }
    }
    
    echo "</div>";
    
    // Summary
    echo "<h3>4. สรุปผลการทำงาน</h3>";
    echo "<table border='1' style='border-collapse: collapse; width: 100%;'>";
    echo "<tr><th>รายการ</th><th>จำนวน</th></tr>";
    echo "<tr><td>เพิ่มข้อมูลสำเร็จ</td><td style='color: green;'>$insertCount</td></tr>";
    echo "<tr><td>ข้อผิดพลาด</td><td style='color: red;'>$errorCount</td></tr>";
    echo "</table>";
    
    if ($errorCount == 0) {
        echo "<h3 style='color: green;'>✅ เพิ่มข้อมูลตัวอย่างสำเร็จ!</h3>";
        echo "<p>ตอนนี้คุณสามารถ:</p>";
        echo "<ul>";
        echo "<li><a href='index.html'>เปิดระบบสต๊อกสินค้า</a></li>";
        echo "<li><a href='test-db-connection.php'>ทดสอบการเชื่อมต่อ</a></li>";
        echo "<li><a href='dashboard.html'>ดูหน้า Dashboard</a></li>";
        echo "</ul>";
    } else {
        echo "<h3 style='color: orange;'>⚠️ มีข้อผิดพลาดบางส่วน</h3>";
        echo "<p>ตรวจสอบข้อผิดพลาดด้านบน</p>";
    }
    
} catch (Exception $e) {
    echo "<h3 style='color: red;'>❌ เกิดข้อผิดพลาด</h3>";
    echo "Error: " . $e->getMessage() . "<br>";
    echo "<br><strong>วิธีแก้ไข:</strong><br>";
    echo "1. ตรวจสอบว่า PostgreSQL กำลังทำงานอยู่<br>";
    echo "2. ตรวจสอบรหัสผ่านในไฟล์นี้<br>";
    echo "3. ตรวจสอบว่าฐานข้อมูล 'stock_management' มีอยู่<br>";
    echo "4. รันไฟล์ run-schema.php ก่อน<br>";
}

echo "<hr>";
echo "<p><a href='test-db-connection.php'>← กลับไปทดสอบการเชื่อมต่อ</a> | ";
echo "<a href='run-schema.php'>สร้างตาราง</a> | ";
echo "<a href='index.html'>ไปหน้า Login →</a></p>";
?> 