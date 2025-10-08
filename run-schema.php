<?php
// Run Database Schema
// รันโครงสร้างฐานข้อมูล

header('Content-Type: text/html; charset=utf-8');

echo "<h2>สร้างโครงสร้างฐานข้อมูล StockPro</h2>";

try {
    // Database settings
    $host = 'localhost';
    $port = '57558';
    $dbname = 'stock_management';
    $user = 'postgres';
    $pass = 'admin'; // เปลี่ยนเป็นรหัสผ่านของคุณ
    
    echo "<h3>1. เชื่อมต่อฐานข้อมูล</h3>";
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
    
    // Read the SQL file
    echo "<h3>2. อ่านไฟล์โครงสร้างฐานข้อมูล</h3>";
    $sqlFile = 'database_schema_fixed.sql';
    if (!file_exists($sqlFile)) {
        throw new Exception("ไม่พบไฟล์: $sqlFile");
    }
    
    $sql = file_get_contents($sqlFile);
    echo "✅ อ่านไฟล์ $sqlFile สำเร็จ<br>";
    echo "ขนาดไฟล์: " . number_format(strlen($sql)) . " ตัวอักษร<br>";
    
    // Split SQL into individual statements
    echo "<h3>3. แยกคำสั่ง SQL</h3>";
    $statements = array_filter(
        array_map('trim', explode(';', $sql)),
        function($stmt) { 
            return !empty($stmt) && !preg_match('/^\s*--/', $stmt) && !preg_match('/^\s*$/', $stmt);
        }
    );
    
    echo "พบคำสั่ง SQL " . count($statements) . " คำสั่ง<br>";
    
    $results = [];
    $successCount = 0;
    $errorCount = 0;
    
    echo "<h3>4. รันคำสั่ง SQL</h3>";
    echo "<div style='max-height: 400px; overflow-y: auto; border: 1px solid #ccc; padding: 10px; background: #f9f9f9;'>";
    
    // Execute each statement
    foreach ($statements as $index => $statement) {
        try {
            if (!empty($statement)) {
                $pdo->exec($statement);
                $results[] = [
                    'statement' => $index + 1,
                    'status' => 'success',
                    'message' => 'สำเร็จ',
                    'sql' => substr($statement, 0, 100) . '...'
                ];
                $successCount++;
                echo "✅ คำสั่งที่ " . ($index + 1) . ": สำเร็จ<br>";
            }
        } catch (Exception $e) {
            $results[] = [
                'statement' => $index + 1,
                'status' => 'error',
                'message' => $e->getMessage(),
                'sql' => substr($statement, 0, 100) . '...'
            ];
            $errorCount++;
            echo "❌ คำสั่งที่ " . ($index + 1) . ": " . $e->getMessage() . "<br>";
        }
    }
    
    echo "</div>";
    
    // Check if tables were created
    echo "<h3>5. ตรวจสอบตารางที่สร้าง</h3>";
    try {
        $stmt = $pdo->query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name");
        $tables = $stmt->fetchAll();
        
        if (count($tables) > 0) {
            echo "✅ สร้างตารางสำเร็จ " . count($tables) . " ตาราง:<br>";
            echo "<ul>";
            foreach ($tables as $table) {
                echo "<li>" . $table['table_name'] . "</li>";
            }
            echo "</ul>";
        } else {
            echo "⚠️ ไม่พบตารางในฐานข้อมูล<br>";
        }
    } catch (Exception $e) {
        echo "❌ ไม่สามารถตรวจสอบตารางได้: " . $e->getMessage() . "<br>";
    }
    
    // Check if users were created
    echo "<h3>6. ตรวจสอบข้อมูลผู้ใช้</h3>";
    try {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
        $userCount = $stmt->fetch()['count'];
        echo "จำนวนผู้ใช้ในระบบ: $userCount คน<br>";
        
        if ($userCount > 0) {
            $stmt = $pdo->query("SELECT username, name, role FROM users");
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
    
    echo "<h3>7. สรุปผลการทำงาน</h3>";
    echo "<table border='1' style='border-collapse: collapse; width: 100%;'>";
    echo "<tr><th>รายการ</th><th>จำนวน</th></tr>";
    echo "<tr><td>คำสั่ง SQL ทั้งหมด</td><td>" . count($statements) . "</td></tr>";
    echo "<tr><td>สำเร็จ</td><td style='color: green;'>$successCount</td></tr>";
    echo "<tr><td>ผิดพลาด</td><td style='color: red;'>$errorCount</td></tr>";
    echo "<tr><td>ตารางที่สร้าง</td><td>" . count($tables) . "</td></tr>";
    echo "<tr><td>ผู้ใช้ในระบบ</td><td>$userCount</td></tr>";
    echo "</table>";
    
    if ($errorCount == 0) {
        echo "<h3 style='color: green;'>✅ สร้างโครงสร้างฐานข้อมูลสำเร็จ!</h3>";
        echo "<p>ตอนนี้คุณสามารถ:</p>";
        echo "<ul>";
        echo "<li><a href='add-sample-data.php'>เพิ่มข้อมูลตัวอย่าง</a></li>";
        echo "<li><a href='index.html'>เปิดระบบสต๊อกสินค้า</a></li>";
        echo "<li><a href='test-db-connection.php'>ทดสอบการเชื่อมต่อ</a></li>";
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
    echo "4. สร้างฐานข้อมูลด้วยคำสั่ง: CREATE DATABASE stock_management;<br>";
}

echo "<hr>";
echo "<p><a href='test-db-connection.php'>← กลับไปทดสอบการเชื่อมต่อ</a> | ";
echo "<a href='index.html'>ไปหน้า Login →</a></p>";
?> 