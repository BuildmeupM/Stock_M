-- Database Schema for StockPro System
-- ระบบจัดการสต๊อกสินค้า - โครงสร้างฐานข้อมูล

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    department VARCHAR(50),
    phone VARCHAR(20),
    profile_image TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- Categories table
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category_id INTEGER REFERENCES categories(id),
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost_price DECIMAL(10,2),
    quantity INTEGER DEFAULT 0,
    min_quantity INTEGER DEFAULT 0,
    unit VARCHAR(20) DEFAULT 'ชิ้น',
    barcode VARCHAR(50),
    image_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Stock movements table
CREATE TABLE stock_movements (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    movement_type VARCHAR(20) NOT NULL, -- 'in', 'out', 'adjustment', 'transfer'
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2),
    total_amount DECIMAL(10,2),
    reference_no VARCHAR(50),
    note TEXT,
    user_id INTEGER REFERENCES users(id),
    movement_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bundles table
CREATE TABLE bundles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(100),
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    discount_percent DECIMAL(5,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bundle products table
CREATE TABLE bundle_products (
    id SERIAL PRIMARY KEY,
    bundle_id INTEGER NOT NULL REFERENCES bundles(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    price DECIMAL(10,2)
);

-- Bundle sales table
CREATE TABLE bundle_sales (
    id SERIAL PRIMARY KEY,
    bundle_id INTEGER NOT NULL REFERENCES bundles(id),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    final_amount DECIMAL(10,2) NOT NULL,
    customer_name VARCHAR(100),
    customer_phone VARCHAR(20),
    note TEXT,
    user_id INTEGER REFERENCES users(id),
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Suppliers table
CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(100),
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Purchase orders table
CREATE TABLE purchase_orders (
    id SERIAL PRIMARY KEY,
    po_number VARCHAR(50) UNIQUE NOT NULL,
    supplier_id INTEGER REFERENCES suppliers(id),
    order_date DATE NOT NULL,
    expected_delivery DATE,
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'approved', 'received', 'cancelled'
    total_amount DECIMAL(10,2) DEFAULT 0,
    note TEXT,
    user_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Purchase order items table
CREATE TABLE purchase_order_items (
    id SERIAL PRIMARY KEY,
    purchase_order_id INTEGER NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL
);

-- Production orders table
CREATE TABLE production_orders (
    id SERIAL PRIMARY KEY,
    po_number VARCHAR(50) UNIQUE NOT NULL,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL,
    start_date DATE,
    expected_completion DATE,
    status VARCHAR(20) DEFAULT 'planned', -- 'planned', 'in_progress', 'completed', 'cancelled'
    note TEXT,
    user_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Production materials table
CREATE TABLE production_materials (
    id SERIAL PRIMARY KEY,
    production_order_id INTEGER NOT NULL REFERENCES production_orders(id) ON DELETE CASCADE,
    material_id INTEGER NOT NULL REFERENCES products(id),
    quantity_required INTEGER NOT NULL,
    quantity_used INTEGER DEFAULT 0
);

-- Import history table
CREATE TABLE import_history (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(200) NOT NULL,
    import_type VARCHAR(50) NOT NULL, -- 'products', 'categories', 'suppliers'
    records_imported INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    user_id INTEGER REFERENCES users(id),
    import_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- System settings table
CREATE TABLE system_settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_code ON products(code);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_active ON products(is_active);

CREATE INDEX idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX idx_stock_movements_date ON stock_movements(movement_date);
CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type);

CREATE INDEX idx_bundle_products_bundle ON bundle_products(bundle_id);
CREATE INDEX idx_bundle_products_product ON bundle_products(product_id);

CREATE INDEX idx_bundle_sales_bundle ON bundle_sales(bundle_id);
CREATE INDEX idx_bundle_sales_date ON bundle_sales(sale_date);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active);

CREATE INDEX idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_purchase_orders_status ON purchase_orders(status);

CREATE INDEX idx_production_orders_product ON production_orders(product_id);
CREATE INDEX idx_production_orders_status ON production_orders(status);

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bundles_updated_at BEFORE UPDATE ON bundles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_suppliers_updated_at BEFORE UPDATE ON suppliers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_orders_updated_at BEFORE UPDATE ON purchase_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_production_orders_updated_at BEFORE UPDATE ON production_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert initial data

-- Insert default users
INSERT INTO users (username, password_hash, name, email, role, department, phone) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ผู้ดูแลระบบ', 'admin@stockpro.com', 'admin', 'IT', '081-234-5678'),
('sales1', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'สมชาย ขายดี', 'sales@stockpro.com', 'sales', 'ฝ่ายขาย', '082-345-6789'),
('purchase1', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'สมหญิง จัดซื้อ', 'purchase@stockpro.com', 'purchase', 'ฝ่ายจัดซื้อ', '083-456-7890'),
('production1', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'สมศักดิ์ ผลิต', 'production@stockpro.com', 'production', 'ฝ่ายผลิต', '084-567-8901');

-- Insert default categories
INSERT INTO categories (name, description) VALUES
('อิเล็กทรอนิกส์', 'สินค้าอิเล็กทรอนิกส์และอุปกรณ์'),
('เสื้อผ้า', 'เสื้อผ้าและเครื่องแต่งกาย'),
('อาหาร', 'อาหารและเครื่องดื่ม'),
('เครื่องสำอาง', 'เครื่องสำอางและความงาม'),
('ของเล่น', 'ของเล่นและเกม'),
('หนังสือ', 'หนังสือและสื่อการเรียนรู้'),
('กีฬา', 'อุปกรณ์กีฬาและออกกำลังกาย'),
('บ้านและสวน', 'เฟอร์นิเจอร์และของใช้ในบ้าน');

-- Insert system settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('stock_method', 'fifo', 'วิธีการจัดการสต๊อก (fifo, lifo, average)'),
('low_stock_threshold', '10', 'ระดับสินค้าใกล้หมด (จำนวน)'),
('currency', 'THB', 'สกุลเงินที่ใช้'),
('company_name', 'StockPro', 'ชื่อบริษัท'),
('company_address', '', 'ที่อยู่บริษัท'),
('company_phone', '', 'เบอร์โทรบริษัท'),
('company_email', '', 'อีเมลบริษัท');

-- Create views for reports

-- Stock report view
CREATE VIEW stock_report AS
SELECT 
    p.id,
    p.code,
    p.name,
    c.name as category_name,
    p.quantity,
    p.min_quantity,
    p.price,
    p.cost_price,
    (p.quantity * p.price) as total_value,
    CASE 
        WHEN p.quantity <= p.min_quantity THEN 'Low Stock'
        WHEN p.quantity = 0 THEN 'Out of Stock'
        ELSE 'In Stock'
    END as stock_status
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
WHERE p.is_active = true;

-- Stock movement report view
CREATE VIEW stock_movement_report AS
SELECT 
    sm.id,
    sm.movement_date,
    p.code as product_code,
    p.name as product_name,
    c.name as category_name,
    sm.movement_type,
    sm.quantity,
    sm.unit_price,
    sm.total_amount,
    sm.reference_no,
    sm.note,
    u.name as user_name
FROM stock_movements sm
JOIN products p ON sm.product_id = p.id
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN users u ON sm.user_id = u.id
ORDER BY sm.movement_date DESC;

-- Bundle sales report view
CREATE VIEW bundle_sales_report AS
SELECT 
    bs.id,
    bs.sale_date,
    b.name as bundle_name,
    bs.quantity,
    bs.unit_price,
    bs.total_amount,
    bs.discount_amount,
    bs.final_amount,
    bs.customer_name,
    bs.customer_phone,
    u.name as user_name
FROM bundle_sales bs
JOIN bundles b ON bs.bundle_id = b.id
LEFT JOIN users u ON bs.user_id = u.id
ORDER BY bs.sale_date DESC;

-- Grant permissions (if needed)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_user; 