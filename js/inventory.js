// Inventory Management System
class InventoryManager {
    constructor() {
        this.apiBase = '/สต๊อกสินค้า_final/api';
        this.products = [];
        this.movements = [];
        this.settings = {
            stockMethod: 'fifo',
            lowStockThreshold: 10
        };
    }

    // API Helper Methods
    async apiCall(endpoint, options = {}) {
        try {
            const response = await fetch(`${this.apiBase}/${endpoint}`, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Load products from API
    async loadProducts() {
        try {
            const response = await this.apiCall('products.php?action=list');
            this.products = response.products || [];
            return this.products;
        } catch (error) {
            console.error('Error loading products:', error);
            return [];
        }
    }

    // Load stock movements from API
    async loadMovements() {
        try {
            const response = await this.apiCall('products.php?action=movements');
            this.movements = response.movements || [];
            return this.movements;
        } catch (error) {
            console.error('Error loading movements:', error);
            return [];
        }
    }

    // Stock In Process
    async processStockIn(productCode, quantity, price, date, note = '') {
        try {
            const response = await this.apiCall('products.php?action=stock_in', {
                method: 'POST',
                body: JSON.stringify({
                    product_code: productCode,
            quantity: quantity,
            price: price,
            date: date,
                    note: note
                })
            });

            if (response.success) {
                // Refresh local data
                await this.loadProducts();
                await this.loadMovements();
                return response.movement;
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            throw new Error('เกิดข้อผิดพลาดในการรับสินค้า: ' + error.message);
        }
    }

    // Stock Out Process
    async processStockOut(productCode, quantity, price, date, note = '') {
        try {
            const response = await this.apiCall('products.php?action=stock_out', {
                method: 'POST',
                body: JSON.stringify({
                    product_code: productCode,
                    quantity: quantity,
                    price: price,
                    date: date,
                    note: note
                })
            });

            if (response.success) {
                // Refresh local data
                await this.loadProducts();
                await this.loadMovements();
                return response.movement;
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            throw new Error('เกิดข้อผิดพลาดในการจ่ายสินค้า: ' + error.message);
        }
    }

    // Stock Transfer Process
    async processStockTransfer(fromProduct, toProduct, quantity, date, note = '') {
        try {
            const response = await this.apiCall('products.php?action=stock_transfer', {
                method: 'POST',
                body: JSON.stringify({
                    from_product: fromProduct,
                    to_product: toProduct,
                    quantity: quantity,
                    date: date,
                    note: note
                })
            });

            if (response.success) {
                // Refresh local data
                await this.loadProducts();
                await this.loadMovements();
                return response.movements;
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            throw new Error('เกิดข้อผิดพลาดในการโอนสินค้า: ' + error.message);
        }
    }

    // Stock Adjustment Process
    async processStockAdjustment(productCode, newQuantity, reason, date) {
        try {
            const response = await this.apiCall('products.php?action=stock_adjustment', {
                method: 'POST',
                body: JSON.stringify({
                    product_code: productCode,
                    new_quantity: newQuantity,
                    reason: reason,
                    date: date
                })
            });

            if (response.success) {
                // Refresh local data
                await this.loadProducts();
                await this.loadMovements();
                return response.movement;
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            throw new Error('เกิดข้อผิดพลาดในการปรับปรุงสต๊อก: ' + error.message);
        }
    }

    // Get low stock products
    async getLowStockProducts() {
        try {
            const response = await this.apiCall('products.php?action=low_stock');
            return response.products || [];
        } catch (error) {
            console.error('Error getting low stock products:', error);
            return [];
        }
    }

    // Get stock value
    async getStockValue() {
        try {
            const response = await this.apiCall('products.php?action=stock_value');
            return response.value || 0;
        } catch (error) {
            console.error('Error getting stock value:', error);
            return 0;
        }
    }

    // Get product history
    async getProductHistory(productCode) {
        try {
            const response = await this.apiCall(`products.php?action=history&product_code=${productCode}`);
            return response.movements || [];
        } catch (error) {
            console.error('Error getting product history:', error);
            return [];
        }
    }

    // Get movement summary
    async getMovementSummary(startDate, endDate) {
        try {
            const response = await this.apiCall(`products.php?action=movement_summary&start_date=${startDate}&end_date=${endDate}`);
            return response.summary || {};
        } catch (error) {
            console.error('Error getting movement summary:', error);
            return {};
        }
    }

    // Generate stock report
    async generateStockReport() {
        try {
            const response = await this.apiCall('products.php?action=stock_report');
            return response.report || {};
        } catch (error) {
            console.error('Error generating stock report:', error);
            return {};
        }
    }

    // Generate FIFO report
    async generateFIFOReport() {
        try {
            const response = await this.apiCall('products.php?action=fifo_report');
            return response.report || {};
        } catch (error) {
            console.error('Error generating FIFO report:', error);
            return {};
        }
    }

    // Generate value report
    async generateValueReport() {
        try {
            const response = await this.apiCall('products.php?action=value_report');
            return response.report || {};
        } catch (error) {
            console.error('Error generating value report:', error);
            return {};
        }
    }

    // Get stock value by category
    async getStockValueByCategory() {
        try {
            const response = await this.apiCall('products.php?action=stock_value_by_category');
            return response.categories || [];
        } catch (error) {
            console.error('Error getting stock value by category:', error);
            return [];
        }
    }

    // Search products
    async searchProducts(query) {
        try {
            const response = await this.apiCall(`products.php?action=search&q=${encodeURIComponent(query)}`);
            return response.products || [];
        } catch (error) {
            console.error('Error searching products:', error);
            return [];
        }
    }

    // Get categories
    async getCategories() {
        try {
            const response = await this.apiCall('products.php?action=categories');
            return response.categories || [];
        } catch (error) {
            console.error('Error getting categories:', error);
            return [];
        }
    }

    // Utility methods
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    validateProduct(product) {
        const errors = [];

        if (!product.name || product.name.trim() === '') {
            errors.push('กรุณากรอกชื่อสินค้า');
        }

        if (!product.code || product.code.trim() === '') {
            errors.push('กรุณากรอกรหัสสินค้า');
        }

        if (product.price < 0) {
            errors.push('ราคาต้องไม่ติดลบ');
        }

        if (product.quantity < 0) {
            errors.push('จำนวนต้องไม่ติดลบ');
        }

        return errors;
    }

    validateMovement(movement) {
        const errors = [];

        if (!movement.productCode || movement.productCode.trim() === '') {
            errors.push('กรุณาเลือกสินค้า');
        }

        if (!movement.quantity || movement.quantity <= 0) {
            errors.push('จำนวนต้องมากกว่า 0');
        }

        if (!movement.date) {
            errors.push('กรุณาเลือกวันที่');
        }

        return errors;
    }
}

// Global inventory manager instance
let inventoryManager;

// Initialize inventory manager
function initializeInventory() {
    inventoryManager = new InventoryManager();
    return inventoryManager;
}

// Export for use in other modules
window.InventoryManager = InventoryManager;
window.inventoryManager = inventoryManager; 
window.initializeInventory = initializeInventory; 