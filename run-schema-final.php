<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

require_once 'config/database.php';

try {
    // Read the fixed SQL file
    $sqlFile = 'database_schema_fixed.sql';
    if (!file_exists($sqlFile)) {
        throw new Exception("SQL file not found: $sqlFile");
    }
    
    $sql = file_get_contents($sqlFile);
    
    // Split SQL into individual statements
    $statements = array_filter(
        array_map('trim', explode(';', $sql)),
        function($stmt) { return !empty($stmt) && !preg_match('/^\s*--/', $stmt); }
    );
    
    $results = [];
    $successCount = 0;
    $errorCount = 0;
    
    // Execute each statement
    foreach ($statements as $index => $statement) {
        try {
            if (!empty($statement)) {
                $pdo->exec($statement);
                $results[] = [
                    'statement' => $index + 1,
                    'status' => 'success',
                    'message' => 'Executed successfully'
                ];
                $successCount++;
            }
        } catch (Exception $e) {
            $results[] = [
                'statement' => $index + 1,
                'status' => 'error',
                'message' => $e->getMessage(),
                'sql' => substr($statement, 0, 100) . '...'
            ];
            $errorCount++;
        }
    }
    
    // Check if users table was created (with error handling)
    $userCount = 0;
    try {
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM users");
        $userCount = $stmt->fetch()['count'];
    } catch (Exception $e) {
        // Table doesn't exist yet, that's okay
        $userCount = 0;
    }
    
    echo json_encode([
        'status' => 'completed',
        'message' => "Schema execution completed. Success: $successCount, Errors: $errorCount",
        'summary' => [
            'total_statements' => count($statements),
            'successful' => $successCount,
            'errors' => $errorCount,
            'users_created' => $userCount
        ],
        'results' => $results
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
} catch (Exception $e) {
    echo json_encode([
        'status' => 'error',
        'message' => 'Failed to run schema',
        'error' => $e->getMessage()
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
?> 