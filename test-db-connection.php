<?php
// Test Database Connection
// ทดสอบการเชื่อมต่อฐานข้อมูล

echo "<h2>ทดสอบการเชื่อมต่อฐานข้อมูล StockPro</h2>";

// Test 1: Check if PHP is working
echo "<h3>1. ตรวจสอบ PHP</h3>";
echo "PHP Version: " . phpversion() . "<br>";
echo "PHP Extensions: <br>";
echo "- PDO: " . (extension_loaded('pdo') ? '✅ ติดตั้งแล้ว' : '❌ ไม่ได้ติดตั้ง') . "<br>";
echo "- PDO_PGSQL: " . (extension_loaded('pdo_pgsql') ? '✅ ติดตั้งแล้ว' : '❌ ไม่ได้ติดตั้ง') . "<br>";
echo "- PostgreSQL: " . (extension_loaded('pgsql') ? '✅ ติดตั้งแล้ว' : '❌ ไม่ได้ติดตั้ง') . "<br>";

// Test 2: Try to connect to database
echo "<h3>2. ทดสอบการเชื่อมต่อฐานข้อมูล</h3>";

try {
    // Database settings
    $host = 'localhost';
    $port = '57558';
    $dbname = 'stock_management';
    $user = 'postgres';
    $pass = 'admin'; // เปลี่ยนเป็นรหัสผ่านของคุณ
    
    echo "กำลังเชื่อมต่อ...<br>";
    echo "Host: $host<br>";
    echo "Port: $port<br>";
    echo "Database: $dbname<br>";
    echo "User: $user<br>";
    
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
    
    // Test 3: Check if database exists and has tables
    echo "<h3>3. ตรวจสอบตารางในฐานข้อมูล</h3>";
    
    $stmt = $pdo->query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name");
    $tables = $stmt->fetchAll();
    
    if (count($tables) > 0) {
        echo "✅ พบตารางในฐานข้อมูล " . count($tables) . " ตาราง:<br>";
        echo "<ul>";
        foreach ($tables as $table) {
            echo "<li>" . $table['table_name'] . "</li>";
        }
        echo "</ul>";
        
        // Check for specific tables from schema
        $expectedTables = ['users', 'categories', 'products', 'stock_movements', 'bundles', 'bundle_products', 'bundle_sales', 'suppliers', 'purchase_orders', 'purchase_order_items', 'production_orders', 'production_materials', 'import_history', 'system_settings'];
        
        echo "<h4>ตรวจสอบตารางที่จำเป็น:</h4>";
        foreach ($expectedTables as $expectedTable) {
            $found = false;
            foreach ($tables as $table) {
                if ($table['table_name'] === $expectedTable) {
                    $found = true;
                    break;
                }
            }
            echo "- $expectedTable: " . ($found ? '✅ พบ' : '❌ ไม่พบ') . "<br>";
        }
        
    } else {
        echo "⚠️ ไม่พบตารางในฐานข้อมูล (อาจต้องรัน schema)<br>";
    }
    
    // Test 4: Check if users table has data
    echo "<h3>4. ตรวจสอบข้อมูลผู้ใช้</h3>";
    try {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
        $userCount = $stmt->fetch()['count'];
        echo "จำนวนผู้ใช้ในระบบ: $userCount คน<br>";
        
        if ($userCount > 0) {
            $stmt = $pdo->query("SELECT username, name, role FROM users LIMIT 5");
            $users = $stmt->fetchAll();
            echo "<h4>รายชื่อผู้ใช้:</h4>";
            echo "<ul>";
            foreach ($users as $user) {
                echo "<li>" . $user['name'] . " (" . $user['username'] . ") - " . $user['role'] . "</li>";
            }
            echo "</ul>";
        }
    } catch (Exception $e) {
        echo "❌ ไม่สามารถตรวจสอบข้อมูลผู้ใช้ได้: " . $e->getMessage() . "<br>";
    }
    
} catch (PDOException $e) {
    echo "❌ <strong>ไม่สามารถเชื่อมต่อฐานข้อมูลได้</strong><br>";
    echo "Error: " . $e->getMessage() . "<br>";
    echo "<br><strong>วิธีแก้ไข:</strong><br>";
    echo "1. ตรวจสอบว่า PostgreSQL กำลังทำงานอยู่<br>";
    echo "2. ตรวจสอบรหัสผ่านในไฟล์ config/database.php<br>";
    echo "3. ตรวจสอบพอร์ตที่ใช้ (ปัจจุบัน: $port)<br>";
    echo "4. ตรวจสอบชื่อฐานข้อมูล (ปัจจุบัน: $dbname)<br>";
    echo "5. สร้างฐานข้อมูลด้วยคำสั่ง: CREATE DATABASE stock_management;<br>";
}

echo "<h3>5. ขั้นตอนต่อไป</h3>";
echo "หากการเชื่อมต่อสำเร็จ ให้ทำตามขั้นตอนนี้:<br>";
echo "1. <a href='run-schema.php'>รันไฟล์ run-schema.php</a> เพื่อสร้างตาราง<br>";
echo "2. <a href='add-sample-data.php'>รันไฟล์ add-sample-data.php</a> เพื่อเพิ่มข้อมูลตัวอย่าง<br>";
echo "3. <a href='index.html'>เปิดไฟล์ index.html</a> ในเบราว์เซอร์<br>";

echo "<h3>6. ลิงก์สำคัญ</h3>";
echo "<ul>";
echo "<li><a href='index.html'>หน้า Login</a></li>";
echo "<li><a href='dashboard.html'>หน้า Dashboard</a></li>";
echo "<li><a href='profile.html'>หน้า Profile</a></li>";
echo "<li><a href='run-schema.php'>สร้างตาราง</a></li>";
echo "<li><a href='add-sample-data.php'>เพิ่มข้อมูลตัวอย่าง</a></li>";
echo "</ul>";
?> 