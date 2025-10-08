// Import/Export Management System
class ImportManager {
    constructor(inventoryManager) {
        this.inventory = inventoryManager;
    }

    // Import Products from CSV
    async importProductsFromCSV(file) {
        try {
            const text = await this.readFileAsText(file);
            const lines = text.split('\n');
            const headers = lines[0].split(',').map(h => h.trim());
            
            const products = [];
            for (let i = 1; i < lines.length; i++) {
                if (lines[i].trim()) {
                    const values = this.parseCSVLine(lines[i]);
                    const product = this.createProductFromCSV(headers, values);
                    if (product) {
                        products.push(product);
                    }
                }
            }
            
            return {
                success: true,
                count: products.length,
                products: products,
                errors: []
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Import Stock Movements from CSV
    async importStockMovementsFromCSV(file, type) {
        try {
            const text = await this.readFileAsText(file);
            const lines = text.split('\n');
            const headers = lines[0].split(',').map(h => h.trim());
            
            const movements = [];
            const errors = [];
            
            for (let i = 1; i < lines.length; i++) {
                if (lines[i].trim()) {
                    const values = this.parseCSVLine(lines[i]);
                    const movement = this.createMovementFromCSV(headers, values, type);
                    if (movement) {
                        movements.push(movement);
                    } else {
                        errors.push(`แถว ${i + 1}: ข้อมูลไม่ถูกต้อง`);
                    }
                }
            }
            
            return {
                success: true,
                count: movements.length,
                movements: movements,
                errors: errors
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Import from Excel (XLSX)
    async importFromExcel(file, type) {
        try {
            // This would require a library like SheetJS
            // For now, we'll show a placeholder
            throw new Error('การนำเข้าจาก Excel ต้องใช้ไลบรารีเพิ่มเติม');
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Export Products to CSV
    exportProductsToCSV() {
        const headers = ['code', 'name', 'category', 'price', 'quantity', 'description'];
        const csv = this.generateCSV(this.inventory.products, headers);
        return csv;
    }

    // Export Stock Movements to CSV
    exportStockMovementsToCSV(startDate, endDate) {
        const movements = this.inventory.getMovementSummary(startDate, endDate);
        const headers = ['id', 'type', 'productCode', 'quantity', 'price', 'date', 'note'];
        const csv = this.generateCSV(movements, headers);
        return csv;
    }

    // Export Full Data Backup
    exportFullBackup() {
        const data = this.inventory.exportData();
        return JSON.stringify(data, null, 2);
    }

    // Import Full Data Backup
    async importFullBackup(file) {
        try {
            const text = await this.readFileAsText(file);
            const data = JSON.parse(text);
            
            if (data.products && data.movements) {
                this.inventory.importData(data);
                return {
                    success: true,
                    message: 'นำเข้าข้อมูลสำเร็จ',
                    productsCount: data.products.length,
                    movementsCount: data.movements.length
                };
            } else {
                throw new Error('ไฟล์ไม่ถูกต้อง');
            }
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Validate Import Data
    validateImportData(data, type) {
        const errors = [];
        
        if (type === 'products') {
            data.forEach((product, index) => {
                const validationErrors = this.inventory.validateProduct(product);
                if (validationErrors.length > 0) {
                    errors.push(`แถว ${index + 1}: ${validationErrors.join(', ')}`);
                }
            });
        } else if (type === 'movements') {
            data.forEach((movement, index) => {
                const validationErrors = this.inventory.validateMovement(movement);
                if (validationErrors.length > 0) {
                    errors.push(`แถว ${index + 1}: ${validationErrors.join(', ')}`);
                }
            });
        }
        
        return errors;
    }

    // Process Import Data
    async processImportData(data, type) {
        const errors = this.validateImportData(data, type);
        
        if (errors.length > 0) {
            return {
                success: false,
                errors: errors
            };
        }
        
        try {
            if (type === 'products') {
                // Add new products or update existing ones
                data.forEach(product => {
                    const existingProduct = this.inventory.products.find(p => p.code === product.code);
                    if (existingProduct) {
                        // Update existing product
                        Object.assign(existingProduct, product);
                    } else {
                        // Add new product
                        product.id = this.inventory.generateId();
                        product.createdAt = new Date().toISOString();
                        this.inventory.products.push(product);
                    }
                });
            } else if (type === 'movements') {
                // Add new movements
                data.forEach(movement => {
                    movement.id = this.inventory.generateId();
                    movement.timestamp = new Date().toISOString();
                    this.inventory.movements.push(movement);
                });
            }
            
            return {
                success: true,
                message: `นำเข้าข้อมูล ${type} สำเร็จ`,
                count: data.length
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Utility Functions
    async readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = e => reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
            reader.readAsText(file);
        });
    }

    parseCSVLine(line) {
        const values = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                values.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        
        values.push(current.trim());
        return values;
    }

    createProductFromCSV(headers, values) {
        if (values.length < headers.length) return null;
        
        const product = {};
        headers.forEach((header, index) => {
            const value = values[index];
            switch (header.toLowerCase()) {
                case 'code':
                case 'รหัส':
                    product.code = value;
                    break;
                case 'name':
                case 'ชื่อ':
                    product.name = value;
                    break;
                case 'category':
                case 'หมวดหมู่':
                    product.category = value;
                    break;
                case 'price':
                case 'ราคา':
                    product.price = parseFloat(value) || 0;
                    break;
                case 'quantity':
                case 'จำนวน':
                    product.quantity = parseInt(value) || 0;
                    break;
                case 'description':
                case 'คำอธิบาย':
                    product.description = value;
                    break;
            }
        });
        
        return product.code && product.name ? product : null;
    }

    createMovementFromCSV(headers, values, type) {
        if (values.length < headers.length) return null;
        
        const movement = { type: type };
        headers.forEach((header, index) => {
            const value = values[index];
            switch (header.toLowerCase()) {
                case 'productcode':
                case 'รหัสสินค้า':
                    movement.productCode = value;
                    break;
                case 'quantity':
                case 'จำนวน':
                    movement.quantity = parseInt(value) || 0;
                    break;
                case 'price':
                case 'ราคา':
                    movement.price = parseFloat(value) || 0;
                    break;
                case 'date':
                case 'วันที่':
                    movement.date = value;
                    break;
                case 'note':
                case 'หมายเหตุ':
                    movement.note = value;
                    break;
            }
        });
        
        return movement.productCode && movement.quantity ? movement : null;
    }

    generateCSV(data, headers) {
        let csv = headers.join(',') + '\n';
        
        data.forEach(row => {
            const values = headers.map(header => {
                const value = row[header];
                return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
            });
            csv += values.join(',') + '\n';
        });
        
        return csv;
    }

    // Get Import Templates
    getProductTemplate() {
        const headers = ['code', 'name', 'category', 'price', 'quantity', 'description'];
        const sampleData = [
            {
                code: 'P001',
                name: 'ตัวอย่างสินค้า',
                category: 'electronics',
                price: 1000,
                quantity: 10,
                description: 'คำอธิบายสินค้า'
            }
        ];
        
        return this.generateCSV(sampleData, headers);
    }

    getStockInTemplate() {
        const headers = ['productCode', 'quantity', 'price', 'date', 'note'];
        const sampleData = [
            {
                productCode: 'P001',
                quantity: 5,
                price: 1000,
                date: new Date().toISOString().split('T')[0],
                note: 'ตัวอย่างการรับสินค้า'
            }
        ];
        
        return this.generateCSV(sampleData, headers);
    }

    getStockOutTemplate() {
        const headers = ['productCode', 'quantity', 'price', 'date', 'note'];
        const sampleData = [
            {
                productCode: 'P001',
                quantity: 2,
                price: 1200,
                date: new Date().toISOString().split('T')[0],
                note: 'ตัวอย่างการเบิกสินค้า'
            }
        ];
        
        return this.generateCSV(sampleData, headers);
    }
}

// Initialize Import Manager
const importManager = new ImportManager(inventoryManager);

// Global import functions
function importProducts() {
    const fileInput = document.getElementById('productImport');
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        handleProductImport(file);
    }
}

function importStockIn() {
    const fileInput = document.getElementById('stockInImport');
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        handleStockInImport(file);
    }
}

function importStockOut() {
    const fileInput = document.getElementById('stockOutImport');
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        handleStockOutImport(file);
    }
}

async function handleProductImport(file) {
    showLoading();
    
    try {
        const result = await importManager.importProductsFromCSV(file);
        
        if (result.success) {
            const processResult = await importManager.processImportData(result.products, 'products');
            
            if (processResult.success) {
                showNotification(`นำเข้าสินค้า ${processResult.count} รายการสำเร็จ`, 'success');
                loadProducts();
                updateDashboard();
            } else {
                showNotification(`เกิดข้อผิดพลาด: ${processResult.error}`, 'error');
            }
        } else {
            showNotification(`เกิดข้อผิดพลาด: ${result.error}`, 'error');
        }
    } catch (error) {
        showNotification(`เกิดข้อผิดพลาด: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

async function handleStockInImport(file) {
    showLoading();
    
    try {
        const result = await importManager.importStockMovementsFromCSV(file, 'in');
        
        if (result.success) {
            const processResult = await importManager.processImportData(result.movements, 'movements');
            
            if (processResult.success) {
                showNotification(`นำเข้าข้อมูลการรับสินค้า ${processResult.count} รายการสำเร็จ`, 'success');
                updateDashboard();
            } else {
                showNotification(`เกิดข้อผิดพลาด: ${processResult.error}`, 'error');
            }
        } else {
            showNotification(`เกิดข้อผิดพลาด: ${result.error}`, 'error');
        }
    } catch (error) {
        showNotification(`เกิดข้อผิดพลาด: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

async function handleStockOutImport(file) {
    showLoading();
    
    try {
        const result = await importManager.importStockMovementsFromCSV(file, 'out');
        
        if (result.success) {
            const processResult = await importManager.processImportData(result.movements, 'movements');
            
            if (processResult.success) {
                showNotification(`นำเข้าข้อมูลการเบิกสินค้า ${processResult.count} รายการสำเร็จ`, 'success');
                updateDashboard();
            } else {
                showNotification(`เกิดข้อผิดพลาด: ${processResult.error}`, 'error');
            }
        } else {
            showNotification(`เกิดข้อผิดพลาด: ${result.error}`, 'error');
        }
    } catch (error) {
        showNotification(`เกิดข้อผิดพลาด: ${error.message}`, 'error');
    } finally {
        hideLoading();
    }
}

// Download template functions
function downloadProductTemplate() {
    const csv = importManager.getProductTemplate();
    downloadFile(csv, 'product_template.csv', 'text/csv');
}

function downloadStockInTemplate() {
    const csv = importManager.getStockInTemplate();
    downloadFile(csv, 'stock_in_template.csv', 'text/csv');
}

function downloadStockOutTemplate() {
    const csv = importManager.getStockOutTemplate();
    downloadFile(csv, 'stock_out_template.csv', 'text/csv');
}

// Export functions
function exportProducts() {
    const csv = importManager.exportProductsToCSV();
    downloadFile(csv, `products_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
}

function exportStockMovements() {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const csv = importManager.exportStockMovementsToCSV(startDate, endDate);
    downloadFile(csv, `stock_movements_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
}

function exportBackup() {
    const json = importManager.exportFullBackup();
    downloadFile(json, `stockpro_backup_${new Date().toISOString().split('T')[0]}.json`, 'application/json');
}

// Setup file input listeners
function setupFileImportListeners() {
    const productImport = document.getElementById('productImport');
    const stockInImport = document.getElementById('stockInImport');
    const stockOutImport = document.getElementById('stockOutImport');
    
    if (productImport) {
        productImport.addEventListener('change', function() {
            if (this.files.length > 0) {
                handleProductImport(this.files[0]);
            }
        });
    }
    
    if (stockInImport) {
        stockInImport.addEventListener('change', function() {
            if (this.files.length > 0) {
                handleStockInImport(this.files[0]);
            }
        });
    }
    
    if (stockOutImport) {
        stockOutImport.addEventListener('change', function() {
            if (this.files.length > 0) {
                handleStockOutImport(this.files[0]);
            }
        });
    }
}

// Export for use in other modules
window.importManager = importManager; 