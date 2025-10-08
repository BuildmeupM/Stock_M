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

// Authentication API endpoints
$action = $_GET['action'] ?? '';

switch($action) {
    case 'login':
        handleLogin();
        break;
    case 'logout':
        handleLogout();
        break;
    case 'check':
        checkAuth();
        break;
    case 'register':
        handleRegister();
        break;
    case 'profile':
        handleProfile();
        break;
    case 'update_profile':
        updateProfile();
        break;
    case 'change_password':
        changePassword();
        break;
    default:
        jsonError('Invalid action');
}

function handleLogin() {
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $username = sanitizeInput($data['username'] ?? '');
    $password = $data['password'] ?? '';
    
    if (empty($username) || empty($password)) {
        jsonError('ชื่อผู้ใช้และรหัสผ่านไม่สามารถเป็นค่าว่างได้');
    }
    
    try {
        $stmt = $pdo->prepare("
            SELECT id, username, password_hash, name, email, role, department, phone, is_active, profile_image
            FROM users 
            WHERE username = ? AND is_active = true
        ");
        $stmt->execute([$username]);
        $user = $stmt->fetch();
        
        if ($user && password_verify($password, $user['password_hash'])) {
            // Start session
            session_start();
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['role'] = $user['role'];
            $_SESSION['login_time'] = time();
            
            // Update last login
            $stmt = $pdo->prepare("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?");
            $stmt->execute([$user['id']]);
            
            // Remove sensitive data
            unset($user['password_hash']);
            
            jsonResponse(['success' => true, 'message' => 'เข้าสู่ระบบสำเร็จ', 'user' => $user]);
        } else {
            jsonError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
        }
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'login');
        jsonError('เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
    }
}

function handleLogout() {
    session_start();
    session_destroy();
    jsonSuccess(null, 'ออกจากระบบสำเร็จ');
}

function checkAuth() {
    if (isAuthenticated()) {
        $userId = getCurrentUserId();
        $role = getCurrentUserRole();
        
        try {
            global $pdo;
            $stmt = $pdo->prepare("
                SELECT id, username, name, email, role, department, phone, profile_image
                FROM users 
                WHERE id = ? AND is_active = true
            ");
            $stmt->execute([$userId]);
            $user = $stmt->fetch();
            
            if ($user) {
                jsonSuccess([
                    'authenticated' => true,
                    'user' => $user
                ]);
            } else {
                jsonError('User not found');
            }
        } catch (Exception $e) {
            logDBError($e->getMessage(), 'check_auth');
            jsonError('เกิดข้อผิดพลาดในการตรวจสอบสถานะ');
        }
    } else {
        jsonResponse(['authenticated' => false]);
    }
}

function handleRegister() {
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    $username = sanitizeInput($data['username'] ?? '');
    $password = $data['password'] ?? '';
    $name = sanitizeInput($data['name'] ?? '');
    $email = sanitizeInput($data['email'] ?? '');
    $role = sanitizeInput($data['role'] ?? 'user');
    $department = sanitizeInput($data['department'] ?? '');
    $phone = sanitizeInput($data['phone'] ?? '');
    
    // Validation
    if (empty($username) || empty($password) || empty($name)) {
        jsonError('กรุณากรอกข้อมูลให้ครบถ้วน');
    }
    
    if (!validateEmail($email)) {
        jsonError('รูปแบบอีเมลไม่ถูกต้อง');
    }
    
    if (strlen($password) < 6) {
        jsonError('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
    }
    
    try {
        // Check if username already exists
        $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
        $stmt->execute([$username]);
        if ($stmt->fetch()) {
            jsonError('ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว');
        }
        
        // Check if email already exists
        $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            jsonError('อีเมลนี้มีอยู่ในระบบแล้ว');
        }
        
        // Hash password
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        
        // Insert new user
        $stmt = $pdo->prepare("
            INSERT INTO users (username, password_hash, name, email, role, department, phone)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $username,
            $passwordHash,
            $name,
            $email,
            $role,
            $department,
            $phone
        ]);
        
        jsonSuccess(null, 'สร้างบัญชีผู้ใช้สำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'register');
        jsonError('เกิดข้อผิดพลาดในการสร้างบัญชี');
    }
}

function handleProfile() {
    if (!isAuthenticated()) {
        jsonError('กรุณาเข้าสู่ระบบ', 401);
    }
    
    $userId = getCurrentUserId();
    
    try {
        global $pdo;
        $stmt = $pdo->prepare("
            SELECT id, username, name, email, role, department, phone, profile_image, created_at, last_login
            FROM users 
            WHERE id = ?
        ");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        if ($user) {
            jsonSuccess($user);
        } else {
            jsonError('ไม่พบข้อมูลผู้ใช้');
        }
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'get_profile');
        jsonError('เกิดข้อผิดพลาดในการดึงข้อมูลโปรไฟล์');
    }
}

function updateProfile() {
    if (!isAuthenticated()) {
        jsonError('กรุณาเข้าสู่ระบบ', 401);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $userId = getCurrentUserId();
    
    $name = sanitizeInput($data['name'] ?? '');
    $email = sanitizeInput($data['email'] ?? '');
    $department = sanitizeInput($data['department'] ?? '');
    $phone = sanitizeInput($data['phone'] ?? '');
    $profileImage = sanitizeInput($data['profile_image'] ?? '');
    
    if (empty($name)) {
        jsonError('ชื่อไม่สามารถเป็นค่าว่างได้');
    }
    
    if (!empty($email) && !validateEmail($email)) {
        jsonError('รูปแบบอีเมลไม่ถูกต้อง');
    }
    
    try {
        $stmt = $pdo->prepare("
            UPDATE users 
            SET name = ?, email = ?, department = ?, phone = ?, profile_image = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");
        
        $stmt->execute([
            $name,
            $email,
            $department,
            $phone,
            $profileImage,
            $userId
        ]);
        
        jsonSuccess(null, 'อัปเดตโปรไฟล์สำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'update_profile');
        jsonError('เกิดข้อผิดพลาดในการอัปเดตโปรไฟล์');
    }
}

function changePassword() {
    if (!isAuthenticated()) {
        jsonError('กรุณาเข้าสู่ระบบ', 401);
    }
    
    global $pdo;
    
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        jsonError('Method not allowed', 405);
    }
    
    $data = json_decode(file_get_contents('php://input'), true);
    $userId = getCurrentUserId();
    
    $currentPassword = $data['current_password'] ?? '';
    $newPassword = $data['new_password'] ?? '';
    $confirmPassword = $data['confirm_password'] ?? '';
    
    if (empty($currentPassword) || empty($newPassword) || empty($confirmPassword)) {
        jsonError('กรุณากรอกข้อมูลให้ครบถ้วน');
    }
    
    if ($newPassword !== $confirmPassword) {
        jsonError('รหัสผ่านใหม่ไม่ตรงกัน');
    }
    
    if (strlen($newPassword) < 6) {
        jsonError('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
    }
    
    try {
        // Verify current password
        $stmt = $pdo->prepare("SELECT password_hash FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        
        if (!$user || !password_verify($currentPassword, $user['password_hash'])) {
            jsonError('รหัสผ่านปัจจุบันไม่ถูกต้อง');
        }
        
        // Update password
        $newPasswordHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?");
        $stmt->execute([$newPasswordHash, $userId]);
        
        jsonSuccess(null, 'เปลี่ยนรหัสผ่านสำเร็จ');
    } catch (Exception $e) {
        logDBError($e->getMessage(), 'change_password');
        jsonError('เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน');
    }
}
?> 