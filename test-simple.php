<?php
// Simple Test File
// ไฟล์ทดสอบง่ายๆ

header('Content-Type: text/html; charset=utf-8');

echo "<h1>✅ PHP Server ทำงานปกติ!</h1>";
echo "<p>เวลาปัจจุบัน: " . date('Y-m-d H:i:s') . "</p>";
echo "<p>PHP Version: " . phpversion() . "</p>";
echo "<p>โฟลเดอร์ปัจจุบัน: " . __DIR__ . "</p>";

echo "<h2>ไฟล์ในโฟลเดอร์:</h2>";
$files = scandir(__DIR__);
echo "<ul>";
foreach ($files as $file) {
    if ($file != '.' && $file != '..') {
        $type = is_dir($file) ? '📁' : '📄';
        echo "<li>$type $file</li>";
    }
}
echo "</ul>";

echo "<h2>ลิงก์ทดสอบ:</h2>";
echo "<ul>";
echo "<li><a href='test-db-connection.php'>ทดสอบการเชื่อมต่อฐานข้อมูล</a></li>";
echo "<li><a href='run-schema.php'>สร้างตารางฐานข้อมูล</a></li>";
echo "<li><a href='add-sample-data.php'>เพิ่มข้อมูลตัวอย่าง</a></li>";
echo "<li><a href='index.html'>หน้า Login</a></li>";
echo "</ul>";
?> 