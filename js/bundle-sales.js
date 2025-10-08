// ===== BUNDLE SALES SYSTEM =====

// Global variables
let bundles = [];
let bundleSales = [];
let selectedBundleProducts = [];
let apiBase = '/stockpro/api';

// API Helper Methods
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${apiBase}/${endpoint}`, {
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

// Initialize Bundle Sales System
async function initializeBundleSales() {
    console.log('Initializing Bundle Sales System...');
    
    try {
        // Load data from API
        await loadBundles();
        await loadBundleSales();
        
        // Update stats
        updateBundleStats();
        
        // Render bundles
        renderBundles();
        renderBundleSalesHistory();
        
        // Populate selectors
        await populateProductSelector();
        populateBundleSelector();
        
    } catch (error) {
        console.error('Error initializing bundle sales:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล Bundle', 'error');
    }
}

// Load bundles from API
async function loadBundles() {
    try {
        const response = await apiCall('bundles.php?action=list');
        bundles = response.bundles || [];
        return bundles;
    } catch (error) {
        console.error('Error loading bundles:', error);
        bundles = [];
        return [];
    }
}

// Load bundle sales from API
async function loadBundleSales() {
    try {
        const response = await apiCall('bundles.php?action=sales_history');
        bundleSales = response.sales || [];
        return bundleSales;
    } catch (error) {
        console.error('Error loading bundle sales:', error);
        bundleSales = [];
        return [];
    }
}

// Update bundle statistics
function updateBundleStats() {
    const totalBundles = bundles.length;
    const totalSales = bundleSales.length;
    const totalRevenue = bundleSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const avgSaleValue = totalSales > 0 ? totalRevenue / totalSales : 0;

    // Update stats display
    const statsContainer = document.getElementById('bundleStats');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-box"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-value">${totalBundles}</div>
                    <div class="stat-label">จำนวน Bundle</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-shopping-cart"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-value">${totalSales}</div>
                    <div class="stat-label">ยอดขาย</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-money-bill-wave"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-value">฿${totalRevenue.toLocaleString()}</div>
                    <div class="stat-label">รายได้รวม</div>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-chart-line"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-value">฿${avgSaleValue.toLocaleString()}</div>
                    <div class="stat-label">ยอดขายเฉลี่ย</div>
                </div>
            </div>
        `;
    }
}

// Render bundles list
function renderBundles() {
    const bundlesContainer = document.getElementById('bundlesList');
    if (!bundlesContainer) return;

    if (bundles.length === 0) {
        bundlesContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <h3>ยังไม่มี Bundle</h3>
                <p>สร้าง Bundle ใหม่เพื่อเริ่มต้นการขาย</p>
                <button class="btn btn-primary" onclick="showBundleBuilderModal()">
                    <i class="fas fa-plus"></i> สร้าง Bundle ใหม่
                </button>
            </div>
        `;
        return;
    }

    bundlesContainer.innerHTML = bundles.map(bundle => `
        <div class="bundle-card" data-bundle-id="${bundle.id}">
            <div class="bundle-header">
                <h3>${bundle.name}</h3>
                <div class="bundle-category">${getCategoryName(bundle.category)}</div>
            </div>
            <div class="bundle-description">${bundle.description}</div>
            <div class="bundle-price">
                <span class="original-price">฿${bundle.price.toLocaleString()}</span>
                <span class="discount-price">฿${(bundle.price * (1 - bundle.discount / 100)).toLocaleString()}</span>
                <span class="discount-badge">-${bundle.discount}%</span>
            </div>
            <div class="bundle-products">
                <strong>สินค้าใน Bundle:</strong>
                <ul>
                    ${bundle.products.map(product => `
                        <li>${product.name} x${product.quantity}</li>
                    `).join('')}
                </ul>
            </div>
            <div class="bundle-stats">
                <span><i class="fas fa-shopping-cart"></i> ${bundle.salesCount} ครั้ง</span>
                <span><i class="fas fa-calendar"></i> ${formatDate(bundle.createdAt)}</span>
            </div>
            <div class="bundle-actions">
                <button class="btn btn-primary" onclick="sellBundle('${bundle.id}')">
                    <i class="fas fa-shopping-cart"></i> ขาย
                </button>
                <button class="btn btn-secondary" onclick="editBundle('${bundle.id}')">
                    <i class="fas fa-edit"></i> แก้ไข
                </button>
                <button class="btn btn-danger" onclick="deleteBundle('${bundle.id}')">
                    <i class="fas fa-trash"></i> ลบ
                </button>
            </div>
        </div>
    `).join('');
}

// Render bundle sales history
function renderBundleSalesHistory() {
    const salesContainer = document.getElementById('bundleSalesHistory');
    if (!salesContainer) return;

    if (bundleSales.length === 0) {
        salesContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-receipt"></i>
                <h3>ยังไม่มีประวัติการขาย</h3>
                <p>เริ่มขาย Bundle เพื่อดูประวัติการขาย</p>
            </div>
        `;
        return;
    }

    salesContainer.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>วันที่</th>
                    <th>Bundle</th>
                    <th>ลูกค้า</th>
                    <th>จำนวน</th>
                    <th>ยอดรวม</th>
                    <th>หมายเหตุ</th>
                </tr>
            </thead>
            <tbody>
                ${bundleSales.map(sale => `
                    <tr>
                        <td>${formatDate(sale.saleDate)}</td>
                        <td>${sale.bundleName}</td>
                        <td>${sale.customerName}</td>
                        <td>${sale.quantity}</td>
                        <td>฿${sale.totalAmount.toLocaleString()}</td>
                        <td>${sale.note || '-'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Populate product selector
async function populateProductSelector() {
    try {
        const response = await apiCall('products.php?action=list');
        const products = response.products || [];
        
        const productSelect = document.getElementById('productSelector');
        if (productSelect) {
            productSelect.innerHTML = `
                <option value="">เลือกสินค้า</option>
                ${products.map(product => `
                    <option value="${product.id}" data-price="${product.price}">
                        ${product.name} (฿${product.price.toLocaleString()})
                    </option>
                `).join('')}
            `;
        }
    } catch (error) {
        console.error('Error populating product selector:', error);
    }
}

// Populate bundle selector
function populateBundleSelector() {
    const bundleSelect = document.getElementById('bundleSelector');
    if (bundleSelect) {
        bundleSelect.innerHTML = `
            <option value="">เลือก Bundle</option>
            ${bundles.map(bundle => `
                <option value="${bundle.id}">${bundle.name}</option>
            `).join('')}
        `;
    }
}

// Show bundle builder modal
function showBundleBuilderModal() {
    selectedBundleProducts = [];
    document.getElementById('bundleBuilderModal').style.display = 'block';
    renderBundleProductsList();
}

// Show bundle sale modal
function showBundleSaleModal() {
    document.getElementById('bundleSaleModal').style.display = 'block';
}

// Add product to bundle
function addProductToBundle() {
    const productSelect = document.getElementById('productSelector');
    const quantityInput = document.getElementById('productQuantity');
    
    const productId = productSelect.value;
    const quantity = parseInt(quantityInput.value) || 1;
    
    if (!productId) {
        showNotification('กรุณาเลือกสินค้า', 'error');
        return;
    }
    
    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const productName = selectedOption.text.split(' (')[0];
    const productPrice = parseFloat(selectedOption.dataset.price);
    
    // Check if product already exists in bundle
    const existingIndex = selectedBundleProducts.findIndex(p => p.productId === productId);
    if (existingIndex >= 0) {
        selectedBundleProducts[existingIndex].quantity += quantity;
    } else {
        selectedBundleProducts.push({
            productId: productId,
            name: productName,
            quantity: quantity,
            price: productPrice
        });
    }
    
    // Reset inputs
    productSelect.value = '';
    quantityInput.value = '1';
    
    // Update display
    renderBundleProductsList();
    calculateBundleTotal();
}

// Render bundle products list
function renderBundleProductsList() {
    const productsList = document.getElementById('bundleProductsList');
    if (!productsList) return;
    
    productsList.innerHTML = selectedBundleProducts.map((product, index) => `
        <div class="bundle-product-item">
            <div class="product-info">
                <span class="product-name">${product.name}</span>
                <span class="product-price">฿${product.price.toLocaleString()}</span>
            </div>
            <div class="product-quantity">
                <span>จำนวน: ${product.quantity}</span>
                <button class="btn btn-sm btn-danger" onclick="removeProductFromBundle(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Remove product from bundle
function removeProductFromBundle(index) {
    selectedBundleProducts.splice(index, 1);
    renderBundleProductsList();
    calculateBundleTotal();
}

// Save bundle
async function saveBundle() {
    const bundleName = document.getElementById('bundleName').value.trim();
    const bundleDescription = document.getElementById('bundleDescription').value.trim();
    const bundleCategory = document.getElementById('bundleCategory').value;
    const bundlePrice = parseFloat(document.getElementById('bundlePrice').value) || 0;
    const bundleDiscount = parseFloat(document.getElementById('bundleDiscount').value) || 0;
    
    // Validation
    if (!bundleName) {
        showNotification('กรุณากรอกชื่อ Bundle', 'error');
        return;
    }
    
    if (selectedBundleProducts.length === 0) {
        showNotification('กรุณาเพิ่มสินค้าใน Bundle', 'error');
        return;
    }
    
    if (bundlePrice <= 0) {
        showNotification('กรุณากรอกราคา Bundle', 'error');
        return;
    }
    
    try {
        const bundleData = {
            name: bundleName,
            description: bundleDescription,
            category: bundleCategory,
            price: bundlePrice,
            discount: bundleDiscount,
            products: selectedBundleProducts
        };
        
        const response = await apiCall('bundles.php?action=add', {
            method: 'POST',
            body: JSON.stringify(bundleData)
        });
        
        if (response.success) {
            showNotification('สร้าง Bundle สำเร็จ', 'success');
            closeModal('bundleBuilderModal');
            
            // Refresh data
            await loadBundles();
            renderBundles();
            updateBundleStats();
            populateBundleSelector();
            
            // Reset form
            document.getElementById('bundleName').value = '';
            document.getElementById('bundleDescription').value = '';
            document.getElementById('bundleCategory').value = '';
            document.getElementById('bundlePrice').value = '';
            document.getElementById('bundleDiscount').value = '';
            selectedBundleProducts = [];
        } else {
            showNotification(response.message || 'เกิดข้อผิดพลาดในการสร้าง Bundle', 'error');
        }
    } catch (error) {
        showNotification('เกิดข้อผิดพลาดในการสร้าง Bundle: ' + error.message, 'error');
    }
}

// Load bundle details for editing
async function loadBundleDetails(bundleId) {
    try {
        const response = await apiCall(`bundles.php?action=get&id=${bundleId}`);
        const bundle = response.bundle;
        
        if (bundle) {
            document.getElementById('bundleName').value = bundle.name;
            document.getElementById('bundleDescription').value = bundle.description;
            document.getElementById('bundleCategory').value = bundle.category;
            document.getElementById('bundlePrice').value = bundle.price;
            document.getElementById('bundleDiscount').value = bundle.discount;
            selectedBundleProducts = bundle.products || [];
            
            renderBundleProductsList();
            calculateBundleTotal();
        }
    } catch (error) {
        console.error('Error loading bundle details:', error);
        showNotification('เกิดข้อผิดพลาดในการโหลดข้อมูล Bundle', 'error');
    }
}

// Calculate bundle total
function calculateBundleTotal() {
    const total = selectedBundleProducts.reduce((sum, product) => {
        return sum + (product.price * product.quantity);
    }, 0);
    
    const totalElement = document.getElementById('bundleTotal');
    if (totalElement) {
        totalElement.textContent = `฿${total.toLocaleString()}`;
    }
}

// Process bundle sale
async function processBundleSale() {
    const bundleId = document.getElementById('bundleSelector').value;
    const quantity = parseInt(document.getElementById('saleQuantity').value) || 1;
    const customerName = document.getElementById('customerName').value.trim();
    const customerPhone = document.getElementById('customerPhone').value.trim();
    const saleNote = document.getElementById('saleNote').value.trim();
    
    // Validation
    if (!bundleId) {
        showNotification('กรุณาเลือก Bundle', 'error');
        return;
    }
    
    if (!customerName) {
        showNotification('กรุณากรอกชื่อลูกค้า', 'error');
        return;
    }
    
    try {
        const saleData = {
            bundle_id: bundleId,
            quantity: quantity,
            customer_name: customerName,
            customer_phone: customerPhone,
            note: saleNote
        };
        
        const response = await apiCall('bundles.php?action=sell', {
            method: 'POST',
            body: JSON.stringify(saleData)
        });
        
        if (response.success) {
            showNotification('ขาย Bundle สำเร็จ', 'success');
            closeModal('bundleSaleModal');
            
            // Refresh data
            await loadBundleSales();
            await loadBundles();
            renderBundleSalesHistory();
            renderBundles();
            updateBundleStats();
            
            // Reset form
            document.getElementById('bundleSelector').value = '';
            document.getElementById('saleQuantity').value = '1';
            document.getElementById('customerName').value = '';
            document.getElementById('customerPhone').value = '';
            document.getElementById('saleNote').value = '';
        } else {
            showNotification(response.message || 'เกิดข้อผิดพลาดในการขาย Bundle', 'error');
        }
    } catch (error) {
        showNotification('เกิดข้อผิดพลาดในการขาย Bundle: ' + error.message, 'error');
    }
}

// Get product stock
async function getProductStock(productId) {
    try {
        const response = await apiCall(`products.php?action=get&id=${productId}`);
        return response.product ? response.product.quantity : 0;
    } catch (error) {
        console.error('Error getting product stock:', error);
        return 0;
    }
}

// Search bundles
function searchBundles(query) {
    const filteredBundles = bundles.filter(bundle => 
        bundle.name.toLowerCase().includes(query.toLowerCase()) ||
        bundle.description.toLowerCase().includes(query.toLowerCase())
    );
    renderFilteredBundles(filteredBundles);
}

// Filter bundles by category
function filterBundlesByCategory() {
    const category = document.getElementById('categoryFilter').value;
    const filteredBundles = category ? bundles.filter(bundle => bundle.category === category) : bundles;
    renderFilteredBundles(filteredBundles);
}

// Render filtered bundles
function renderFilteredBundles(filteredBundles) {
    const bundlesContainer = document.getElementById('bundlesList');
    if (!bundlesContainer) return;

    if (filteredBundles.length === 0) {
        bundlesContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-search"></i>
                <h3>ไม่พบ Bundle</h3>
                <p>ลองเปลี่ยนคำค้นหาหรือตัวกรอง</p>
            </div>
        `;
        return;
    }

    bundlesContainer.innerHTML = filteredBundles.map(bundle => `
        <div class="bundle-card" data-bundle-id="${bundle.id}">
            <div class="bundle-header">
                <h3>${bundle.name}</h3>
                <div class="bundle-category">${getCategoryName(bundle.category)}</div>
            </div>
            <div class="bundle-description">${bundle.description}</div>
            <div class="bundle-price">
                <span class="original-price">฿${bundle.price.toLocaleString()}</span>
                <span class="discount-price">฿${(bundle.price * (1 - bundle.discount / 100)).toLocaleString()}</span>
                <span class="discount-badge">-${bundle.discount}%</span>
            </div>
            <div class="bundle-products">
                <strong>สินค้าใน Bundle:</strong>
                <ul>
                    ${bundle.products.map(product => `
                        <li>${product.name} x${product.quantity}</li>
                    `).join('')}
                </ul>
            </div>
            <div class="bundle-stats">
                <span><i class="fas fa-shopping-cart"></i> ${bundle.salesCount} ครั้ง</span>
                <span><i class="fas fa-calendar"></i> ${formatDate(bundle.createdAt)}</span>
            </div>
            <div class="bundle-actions">
                <button class="btn btn-primary" onclick="sellBundle('${bundle.id}')">
                    <i class="fas fa-shopping-cart"></i> ขาย
                </button>
                <button class="btn btn-secondary" onclick="editBundle('${bundle.id}')">
                    <i class="fas fa-edit"></i> แก้ไข
                </button>
                <button class="btn btn-danger" onclick="deleteBundle('${bundle.id}')">
                    <i class="fas fa-trash"></i> ลบ
                </button>
            </div>
        </div>
    `).join('');
}

// Edit bundle
async function editBundle(bundleId) {
    await loadBundleDetails(bundleId);
    showBundleBuilderModal();
}

// Sell bundle
function sellBundle(bundleId) {
    document.getElementById('bundleSelector').value = bundleId;
    showBundleSaleModal();
}

// Delete bundle
async function deleteBundle(bundleId) {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบ Bundle นี้?')) {
        return;
    }
    
    try {
        const response = await apiCall(`bundles.php?action=delete&id=${bundleId}`, {
            method: 'DELETE'
        });
        
        if (response.success) {
            showNotification('ลบ Bundle สำเร็จ', 'success');
            await loadBundles();
            renderBundles();
            updateBundleStats();
            populateBundleSelector();
        } else {
            showNotification(response.message || 'เกิดข้อผิดพลาดในการลบ Bundle', 'error');
        }
    } catch (error) {
        showNotification('เกิดข้อผิดพลาดในการลบ Bundle: ' + error.message, 'error');
    }
}

// Refresh bundles
async function refreshBundles() {
    await loadBundles();
    renderBundles();
    updateBundleStats();
}

// Refresh bundle sales
async function refreshBundleSales() {
    await loadBundleSales();
    renderBundleSalesHistory();
}

// Utility functions
function getCategoryName(category) {
    const categories = {
        'electronics': 'อิเล็กทรอนิกส์',
        'beauty': 'ความงาม',
        'food': 'อาหาร',
        'clothing': 'เสื้อผ้า',
        'home': 'บ้านและสวน',
        'sports': 'กีฬา',
        'books': 'หนังสือ',
        'other': 'อื่นๆ'
    };
    return categories[category] || category;
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('th-TH');
}

// Export functions for use in other modules
window.initializeBundleSales = initializeBundleSales;
window.showBundleBuilderModal = showBundleBuilderModal;
window.showBundleSaleModal = showBundleSaleModal;
window.addProductToBundle = addProductToBundle;
window.removeProductFromBundle = removeProductFromBundle;
window.saveBundle = saveBundle;
window.processBundleSale = processBundleSale;
window.searchBundles = searchBundles;
window.filterBundlesByCategory = filterBundlesByCategory;
window.editBundle = editBundle;
window.sellBundle = sellBundle;
window.deleteBundle = deleteBundle;
window.refreshBundles = refreshBundles;
window.refreshBundleSales = refreshBundleSales; 