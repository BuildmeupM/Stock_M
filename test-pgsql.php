<?php
echo "<h2>PostgreSQL Extension Test</h2>";
echo "<p><strong>pdo_pgsql loaded:</strong> " . (extension_loaded('pdo_pgsql') ? 'YES' : 'NO') . "</p>";
echo "<p><strong>pgsql loaded:</strong> " . (extension_loaded('pgsql') ? 'YES' : 'NO') . "</p>";

echo "<h3>Available PDO drivers:</h3>";
echo "<ul>";
$drivers = PDO::getAvailableDrivers();
if (empty($drivers)) {
    echo "<li>No PDO drivers available</li>";
} else {
    foreach ($drivers as $driver) {
        echo "<li>$driver</li>";
    }
}
echo "</ul>";

echo "<h3>PHP Info for PostgreSQL:</h3>";
echo "<p>PHP Version: " . phpversion() . "</p>";
echo "<p>Extensions directory: " . ini_get('extension_dir') . "</p>";

// Test database connection
echo "<h3>Database Connection Test:</h3>";
try {
    require_once 'config/database.php';
    echo "<p style='color: green;'>✅ Database connection successful!</p>";
    echo "<p>Connected to: " . DB_HOST . ":" . DB_PORT . "/" . DB_NAME . "</p>";
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Database connection failed: " . $e->getMessage() . "</p>";
}
?> 