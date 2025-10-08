# คู่มือการติดตั้งระบบสต๊อกสินค้า StockPro

## 📋 ข้อกำหนดระบบ

### 1. ซอฟต์แวร์ที่จำเป็น
- **PHP 7.4+** พร้อม Extensions:
  - PDO
  - PDO_PGSQL
  - PostgreSQL
- **PostgreSQL 12+**
- **Web Server** (Apache/Nginx) หรือ PHP Built-in Server

### 2. ระบบปฏิบัติการ
- Windows 10/11
- macOS
- Linux

## 🚀 ขั้นตอนการติดตั้ง

### ขั้นตอนที่ 1: ติดตั้ง XAMPP (แนะนำ)

1. **ดาวน์โหลด XAMPP**
   - ไปที่ https://www.apachefriends.org/
   - ดาวน์โหลด XAMPP สำหรับ Windows

2. **ติดตั้ง XAMPP**
   - รันไฟล์ติดตั้ง
   - เลือก Apache และ PostgreSQL
   - ติดตั้งในโฟลเดอร์ `C:\xampp`

3. **เริ่มต้นใช้งาน**
   - เปิด XAMPP Control Panel
   - Start Apache และ PostgreSQL
   - ตรวจสอบว่า Apache ทำงานที่พอร์ต 80 และ PostgreSQL ที่พอร์ต 5432

### ขั้นตอนที่ 2: ตั้งค่าฐานข้อมูล

1. **สร้างฐานข้อมูล**
   - เปิด pgAdmin หรือ phpPgAdmin
   - สร้างฐานข้อมูลชื่อ `stock_management`
   - หรือใช้คำสั่ง SQL: `CREATE DATABASE stock_management;`

2. **แก้ไขการตั้งค่าฐานข้อมูล**
   - เปิดไฟล์ `config/database.php`
   - แก้ไขข้อมูลการเชื่อมต่อ:
     ```php
     define('DB_HOST', 'localhost');
     define('DB_PORT', '5432'); // หรือพอร์ตที่คุณใช้
     define('DB_NAME', 'stock_management');
     define('DB_USER', 'postgres');
     define('DB_PASS', 'your_password'); // รหัสผ่าน PostgreSQL ของคุณ
     ```

### ขั้นตอนที่ 3: คัดลอกไฟล์โปรเจค

1. **คัดลอกโฟลเดอร์โปรเจค**
   - คัดลอกโฟลเดอร์ `สต๊อกสินค้า (2)` ไปที่ `C:\xampp\htdocs\`
   - หรือใช้โฟลเดอร์อื่นที่ Apache สามารถเข้าถึงได้

2. **ตรวจสอบสิทธิ์ไฟล์**
   - ตรวจสอบว่าไฟล์สามารถอ่าน/เขียนได้

### ขั้นตอนที่ 4: สร้างโครงสร้างฐานข้อมูล

1. **ทดสอบการเชื่อมต่อ**
   - เปิดเบราว์เซอร์
   - ไปที่ `http://localhost/สต๊อกสินค้า (2)/test-db-connection.php`
   - ตรวจสอบว่าการเชื่อมต่อสำเร็จ

2. **สร้างตาราง**
   - ไปที่ `http://localhost/สต๊อกสินค้า (2)/run-schema.php`
   - ตรวจสอบว่าสร้างตารางสำเร็จ

3. **เพิ่มข้อมูลตัวอย่าง**
   - ไปที่ `http://localhost/สต๊อกสินค้า (2)/add-sample-data.php`
   - ตรวจสอบว่าเพิ่มข้อมูลสำเร็จ

### ขั้นตอนที่ 5: ทดสอบระบบ

1. **เปิดหน้า Login**
   - ไปที่ `http://localhost/สต๊อกสินค้า (2)/index.html`

2. **ทดสอบการเข้าสู่ระบบ**
   - ใช้บัญชีทดสอบ:
     - **Admin**: `admin` / `admin123`
     - **Sales**: `sales1` / `sales123`
     - **Purchase**: `purchase1` / `purchase123`
     - **Production**: `production1` / `production123`

## 🔧 การแก้ไขปัญหา

### ปัญหาที่พบบ่อย

1. **ไม่สามารถเชื่อมต่อฐานข้อมูลได้**
   - ตรวจสอบว่า PostgreSQL กำลังทำงาน
   - ตรวจสอบรหัสผ่านในไฟล์ config
   - ตรวจสอบพอร์ตที่ใช้

2. **PHP ไม่รองรับ PostgreSQL**
   - ตรวจสอบว่า extension `pdo_pgsql` เปิดใช้งาน
   - เปิดไฟล์ `php.ini` และ uncomment บรรทัด `extension=pdo_pgsql`

3. **ไม่พบไฟล์**
   - ตรวจสอบว่าไฟล์อยู่ในโฟลเดอร์ที่ถูกต้อง
   - ตรวจสอบสิทธิ์การเข้าถึงไฟล์

4. **Error 500**
   - ตรวจสอบ error log ของ Apache
   - ตรวจสอบการตั้งค่า PHP

### การตรวจสอบ Log

1. **Apache Error Log**
   - ไฟล์: `C:\xampp\apache\logs\error.log`

2. **PHP Error Log**
   - ไฟล์: `C:\xampp\php\logs\php_error_log`

## 📁 โครงสร้างไฟล์

```
สต๊อกสินค้า (2)/
├── index.html              # หน้า Login
├── dashboard.html          # หน้าหลักระบบ
├── profile.html            # หน้าโปรไฟล์
├── config/
│   └── database.php        # การตั้งค่าฐานข้อมูล
├── api/
│   ├── auth.php            # API การยืนยันตัวตน
│   ├── products.php        # API จัดการสินค้า
│   └── bundles.php         # API จัดการชุดสินค้า
├── css/                    # ไฟล์ CSS
├── js/                     # ไฟล์ JavaScript
├── database_schema.sql     # โครงสร้างฐานข้อมูล
├── run-schema.php          # สร้างตาราง
├── add-sample-data.php     # เพิ่มข้อมูลตัวอย่าง
├── test-db-connection.php  # ทดสอบการเชื่อมต่อ
└── SETUP_GUIDE.md          # คู่มือนี้
```

## 🎯 ฟีเจอร์หลัก

- **ระบบการยืนยันตัวตน** - 4 ระดับผู้ใช้
- **จัดการสินค้า** - เพิ่ม/แก้ไข/ลบสินค้า
- **จัดการสต๊อก** - รับเข้า/เบิกออก/โอน/ปรับ
- **ระบบรายงาน** - รายงานสต๊อกและการเคลื่อนไหว
- **นำเข้า/ส่งออกข้อมูล** - รองรับ CSV

## 📞 การสนับสนุน

หากพบปัญหา:
1. ตรวจสอบคู่มือนี้
2. ตรวจสอบ error log
3. ทดสอบการเชื่อมต่อฐานข้อมูล
4. ตรวจสอบการตั้งค่า PHP และ PostgreSQL

## 🔄 การอัปเดต

เมื่อมีการอัปเดตระบบ:
1. สำรองฐานข้อมูล
2. อัปเดตไฟล์โปรแกรม
3. รัน migration script (ถ้ามี)
4. ทดสอบระบบ 