// Global Variables
let currentPage = 'dashboard';
let products = [];
let stockMovements = [];
let settings = {
    stockMethod: 'fifo',
    lowStockThreshold: 10
};

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM Content Loaded');
    
    // Check if AuthManager class is available
    if (typeof AuthManager === 'undefined') {
        console.error('AuthManager class not loaded!');
        // Redirect to login page if auth is not available
        window.location.href = 'index.html';
        return;
    }
    
    // Initialize AuthManager
    const authManager = new AuthManager();
    
    // Check authentication first
    authManager.isLoggedIn().then(isLoggedIn => {
        if (!isLoggedIn) {
            console.log('User not logged in, redirecting to login page');
            window.location.href = 'index.html';
            return;
        }
        
        console.log('User is logged in, initializing app');
        
        // Initialize after authentication
        initializeApp();
        setupEventListeners();
        loadData();
        updateDashboard();
    }).catch(error => {
        console.error('Auth check error:', error);
        window.location.href = 'index.html';
    });
});

// Initialize Application
function initializeApp() {
    console.log('Initializing StockPro Application...');
    
    // Set current date for date inputs (if they exist)
    const today = new Date().toISOString().split('T')[0];
    const stockInDate = document.getElementById('stockInDate');
    const stockOutDate = document.getElementById('stockOutDate');
    
    if (stockInDate) stockInDate.value = today;
    if (stockOutDate) stockOutDate.value = today;
    
    // Initialize Chart.js (if available)
    if (typeof Chart !== 'undefined') {
        initializeCharts();
    }
}

// Setup Event Listeners
function setupEventListeners() {
    console.log('Setting up event listeners');
    
    // Sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', toggleSidebar);
        console.log('Sidebar toggle listener added');
    }
    
    // Menu navigation - use event delegation for better performance
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.addEventListener('click', function(e) {
            console.log('Sidebar clicked:', e.target);
            
            const menuItem = e.target.closest('.menu-item');
            const submenuItem = e.target.closest('.submenu li');
            
            if (menuItem) {
                e.preventDefault();
                e.stopPropagation();
                
                const page = menuItem.getAttribute('data-page');
                console.log('Menu item clicked:', page, menuItem);
                
                if (page) {
                    // Check if this menu has submenu
                    const submenu = menuItem.nextElementSibling;
                    if (submenu && submenu.classList.contains('submenu')) {
                        // Toggle submenu
                        console.log('Toggling submenu for:', page);
                        submenu.classList.toggle('active');
                        
                        // Update arrow rotation
                        const arrow = menuItem.querySelector('.submenu-arrow');
                        if (arrow) {
                            const isActive = submenu.classList.contains('active');
                            arrow.style.transform = isActive ? 'rotate(90deg)' : 'rotate(0deg)';
                            console.log('Arrow rotated:', isActive ? '90deg' : '0deg');
                        }
                        
                        // Close other submenus
                        document.querySelectorAll('.submenu.active').forEach(otherSubmenu => {
                            if (otherSubmenu !== submenu) {
                                otherSubmenu.classList.remove('active');
                                const otherArrow = otherSubmenu.previousElementSibling?.querySelector('.submenu-arrow');
                                if (otherArrow) {
                                    otherArrow.style.transform = 'rotate(0deg)';
                                }
                            }
                        });
                        
                        console.log('Submenu toggled for:', page);
                    } else {
                        // Navigate to page
                        navigateToPage(page);
                    }
                }
            } else if (submenuItem) {
                e.preventDefault();
                e.stopPropagation();
                
                const page = submenuItem.getAttribute('data-page');
                console.log('Submenu item clicked:', page, submenuItem);
                
                if (page) {
                    navigateToPage(page);
                }
            }
        });
        
        console.log('Sidebar event delegation added');
    }
    
    // Search functionality
    const searchInput = document.querySelector('.search-box input');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const query = this.value.toLowerCase();
            searchProducts(query);
        });
        console.log('Search input listener added');
    }
    
    // File import listeners
    if (typeof setupFileImportListeners === 'function') {
        setupFileImportListeners();
    }
    
    console.log('All event listeners setup completed');
}

// Navigation Functions
function navigateToPage(page) {
    console.log('=== Navigate to Page ===');
    console.log('Page requested:', page);
    console.log('Current page:', currentPage);
    
    // Check if user has permission to access this page (if authManager is available)
    if (typeof authManager !== 'undefined' && !authManager.canViewPage(page)) {
        console.log('❌ Permission denied for page:', page);
        showNotification('คุณไม่มีสิทธิ์เข้าถึงหน้านี้', 'error');
        return;
    }
    
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    console.log('Found pages:', pages.length);
    
    if (pages.length > 0) {
        pages.forEach(p => {
            p.classList.remove('active');
            console.log('Hidden page:', p.id);
        });
    }
    
    // Show target page
    const targetPage = document.getElementById(page + 'Page');
    if (targetPage) {
        targetPage.classList.add('active');
        console.log('✅ Activated page:', page);
    } else {
        console.log('❌ Target page not found:', page + 'Page');
        // Try alternative page ID
        const altPage = document.getElementById(page);
        if (altPage) {
            altPage.classList.add('active');
            console.log('✅ Activated alternative page:', page);
        } else {
            console.log('❌ Alternative page also not found:', page);
        }
    }
    
    // Update current page
    currentPage = page;
    console.log('Current page updated to:', currentPage);
    
    // Update page header
    updatePageHeader(page);
    
    // Update active menu item
    updateActiveMenuItem(page);
    
    // Load page content
    loadPageContent(page);
    
    console.log('=== Navigation Complete ===');
}

function updatePageHeader(page) {
    const pageTitles = {
        'dashboard': { title: 'แดชบอร์ด', description: 'ภาพรวมระบบจัดการสต๊อกสินค้า' },
        'products': { title: 'จัดการสินค้า', description: 'เพิ่ม แก้ไข ลบสินค้า' },
        'product-list': { title: 'รายการสินค้า', description: 'ดูรายการสินค้าทั้งหมด' },
        'add-product': { title: 'เพิ่มสินค้า', description: 'เพิ่มสินค้าใหม่เข้าสู่ระบบ' },
        'categories': { title: 'หมวดหมู่สินค้า', description: 'จัดการหมวดหมู่สินค้า' },
        'inventory': { title: 'จัดการสต๊อก', description: 'จัดการการเคลื่อนไหวของสต๊อก' },
        'stock-in': { title: 'รับสินค้าเข้า', description: 'บันทึกการรับสินค้าเข้าสต๊อก' },
        'stock-out': { title: 'เบิกสินค้าออก', description: 'บันทึกการเบิกสินค้าออกจากสต๊อก' },
        'stock-transfer': { title: 'โอนสินค้า', description: 'โอนสินค้าระหว่างสต๊อก' },
        'stock-adjustment': { title: 'ปรับสต๊อก', description: 'ปรับปรุงข้อมูลสต๊อก' },
        'reports': { title: 'รายงาน', description: 'ดูรายงานต่างๆ ของระบบ' },
        'stock-report': { title: 'รายงานสต๊อก', description: 'รายงานสถานะสต๊อกสินค้า' },
        'movement-report': { title: 'รายงานการเคลื่อนไหว', description: 'รายงานการเคลื่อนไหวของสต๊อก' },
        'fifo-report': { title: 'รายงาน FIFO', description: 'รายงานตามหลัก FIFO' },
        'value-report': { title: 'รายงานมูลค่า', description: 'รายงานมูลค่าสต๊อกสินค้า' },
        'import': { title: 'นำเข้าข้อมูล', description: 'นำเข้าข้อมูลจากไฟล์ Excel/CSV' },
        'settings': { title: 'ตั้งค่า', description: 'ตั้งค่าระบบการทำงาน' },
        'users': { title: 'จัดการผู้ใช้งาน', description: 'เพิ่ม แก้ไข ลบผู้ใช้งานระบบ' },
        'production': { title: 'จัดการการผลิต', description: 'ติดตามการผลิตและวัตถุดิบ' },
        'purchase': { title: 'จัดการการจัดซื้อ', description: 'ติดตามการสั่งซื้อและซัพพลายเออร์' }
    };
    
    const pageInfo = pageTitles[page] || { title: 'หน้าใหม่', description: 'คำอธิบายหน้า' };
    
    // Update page title if element exists
    const pageTitleElement = document.getElementById('pageTitle');
    if (pageTitleElement) {
        pageTitleElement.textContent = pageInfo.title;
    }
    
    // Update page description if element exists
    const pageDescriptionElement = document.getElementById('pageDescription');
    if (pageDescriptionElement) {
        pageDescriptionElement.textContent = pageInfo.description;
    }
}

function updateActiveMenuItem(page) {
    // Remove active class from all menu items
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Remove active class from all submenu items
    document.querySelectorAll('.submenu li').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to current menu item or submenu item
    const activeItem = document.querySelector(`[data-page="${page}"]`);
    if (activeItem) {
        activeItem.classList.add('active');
        
        // If it's a submenu item, also highlight the parent menu
        if (activeItem.closest('.submenu')) {
            const parentMenu = activeItem.closest('.submenu').previousElementSibling;
            if (parentMenu && parentMenu.classList.contains('menu-item')) {
                parentMenu.classList.add('active');
            }
        }
    }
}

// Sidebar Functions
function toggleSidebar() {
    console.log('Toggling sidebar...');
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    
    if (sidebar && mainContent) {
        sidebar.classList.toggle('collapsed');
        mainContent.classList.toggle('expanded');
        console.log('Sidebar toggled successfully');
    } else {
        console.error('Sidebar or main content not found');
    }
}

// Dashboard Functions
function updateDashboard() {
    console.log('Updating dashboard...');
    
    // Check if we're on the dashboard page
    const dashboardPage = document.getElementById('dashboard');
    if (!dashboardPage || !dashboardPage.classList.contains('active')) {
        console.log('Dashboard page not active, skipping update');
        return;
    }
    
    updateDashboardStats();
    updateTopProducts();
    
    // Create stock movement chart
    setTimeout(() => {
        createStockMovementChart();
    }, 100);
}

function updateDashboardStats() {
    const totalProducts = products.length;
    const totalValue = calculateTotalStockValue();
    const lowStockCount = products.filter(p => p.quantity <= settings.lowStockThreshold).length;
    const todayMovements = stockMovements.filter(m => {
        const today = new Date().toISOString().split('T')[0];
        return m.date === today;
    }).length;
    
    // Check if elements exist before updating
    const totalProductsElement = document.getElementById('totalProducts');
    const totalValueElement = document.getElementById('totalValue');
    const lowStockElement = document.getElementById('lowStock');
    const todayMovementsElement = document.getElementById('todayMovements');
    
    if (totalProductsElement) {
        totalProductsElement.textContent = totalProducts;
    }
    if (totalValueElement) {
        totalValueElement.textContent = `฿${totalValue.toLocaleString()}`;
    }
    if (lowStockElement) {
        lowStockElement.textContent = lowStockCount;
    }
    if (todayMovementsElement) {
        todayMovementsElement.textContent = todayMovements;
    }
    
    console.log('Dashboard stats updated:', {
        totalProducts,
        totalValue,
        lowStockCount,
        todayMovements
    });
}

function calculateTotalStockValue() {
    return products.reduce((total, product) => {
        return total + (product.quantity * product.price);
    }, 0);
}

function updateTopProducts() {
    const topProducts = products
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
    
    const container = document.getElementById('topProducts');
    if (container) {
        container.innerHTML = topProducts.map((product, index) => `
            <div class="product-item">
                <div class="product-rank">${index + 1}</div>
                <div class="product-info">
                    <h4>${product.name}</h4>
                    <p>จำนวน: ${product.quantity} ชิ้น</p>
                </div>
            </div>
        `).join('');
    }
}

// Chart Functions
function initializeCharts() {
    const ctx = document.getElementById('stockChart');
    if (ctx) {
        // Set canvas size before creating chart
        ctx.style.height = '350px';
        ctx.style.width = '100%';
        const chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: getLast7Days(),
                datasets: [{
                    label: 'การเคลื่อนไหวสต๊อก',
                    data: generateStockMovementData(),
                    backgroundColor: [
                        'rgba(102, 126, 234, 0.9)',
                        'rgba(118, 75, 162, 0.9)',
                        'rgba(40, 167, 69, 0.9)',
                        'rgba(255, 193, 7, 0.9)',
                        'rgba(220, 53, 69, 0.9)',
                        'rgba(23, 162, 184, 0.9)',
                        'rgba(108, 117, 125, 0.9)'
                    ],
                    borderColor: [
                        '#667eea',
                        '#764ba2',
                        '#28a745',
                        '#ffc107',
                        '#dc3545',
                        '#17a2b8',
                        '#6c757d'
                    ],
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    title: {
                        display: true,
                        text: 'การเคลื่อนไหวสต๊อก 7 วันล่าสุด',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            font: {
                                size: 12
                            }
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            font: {
                                size: 12
                            }
                        }
                    }
                }
            }
        });
    }
}

function getLast7Days() {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        dates.push(date.toLocaleDateString('th-TH', { month: 'short', day: 'numeric' }));
    }
    return dates;
}

function generateStockMovementData() {
    // Mock data - replace with real data
    return [12, 19, 15, 25, 22, 30, 28];
}

// Chart Utility Functions
function destroyChart(chartInstance) {
    if (chartInstance && typeof chartInstance.destroy === 'function') {
        try {
            chartInstance.destroy();
            return true;
        } catch (error) {
            console.error('Error destroying chart:', error);
            return false;
        }
    }
    return false;
}

function destroyChartOnCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        return false;
    }
    
    // Check for existing chart using Chart.js API
    const existingChart = Chart.getChart(canvas);
    if (existingChart) {
        return destroyChart(existingChart);
    }
    
    return false;
}

function safeDestroyChart(canvasId, globalReference = null) {
    console.log(`Safely destroying chart on canvas: ${canvasId}`);
    
    // First, try to destroy chart from canvas
    const destroyedFromCanvas = destroyChartOnCanvas(canvasId);
    
    // Then, try to destroy from global reference if provided
    let destroyedFromGlobal = false;
    if (globalReference && typeof globalReference.destroy === 'function') {
        try {
            globalReference.destroy();
            destroyedFromGlobal = true;
            console.log('Chart destroyed from global reference');
        } catch (error) {
            console.error('Error destroying chart from global reference:', error);
        }
    }
    
    // Clear global reference
    if (globalReference) {
        globalReference = null;
    }
    
    return destroyedFromCanvas || destroyedFromGlobal;
}

function createStockMovementChart() {
    const ctx = document.getElementById('stockMovementChart');
    if (!ctx) {
        console.log('Stock movement chart canvas not found - skipping chart creation');
        return;
    }
    
    console.log('Creating stock movement chart...');
    
    // Safely destroy any existing chart
    safeDestroyChart('stockMovementChart', window.stockMovementChart);
    
    // Generate data for last 7 days
    const labels = [];
    const stockInData = [];
    const stockOutData = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('th-TH', { month: 'short', day: 'numeric' }));
        
        // Generate sample data (in real app, this would come from actual stock movements)
        stockInData.push(Math.floor(Math.random() * 50) + 10);
        stockOutData.push(Math.floor(Math.random() * 30) + 5);
    }
    
    try {
        window.stockMovementChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'รับสินค้าเข้า',
                        data: stockInData,
                        backgroundColor: 'rgba(40, 167, 69, 0.9)',
                        borderColor: '#28a745',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false
                    },
                    {
                        label: 'เบิกสินค้าออก',
                        data: stockOutData,
                        backgroundColor: 'rgba(220, 53, 69, 0.9)',
                        borderColor: '#dc3545',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'จำนวนสินค้า'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'วันที่'
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'การเคลื่อนไหวสต๊อก 7 วันล่าสุด',
                        font: {
                            size: 16
                        }
                    },
                    legend: {
                        display: true,
                        position: 'top'
                    }
                }
            }
        });
        
        console.log('Stock movement chart created successfully');
    } catch (error) {
        console.error('Error creating stock movement chart:', error);
    }
}

// Product Management Functions
function loadPageContent(page) {
    console.log('=== Load Page Content ===');
    console.log('Loading content for page:', page);
    
    try {
        switch (page) {
            case 'dashboard':
                console.log('Loading dashboard...');
                updateDashboard();
                break;
            case 'products':
            case 'product-list':
                console.log('Loading products...');
                loadProducts();
                break;
            case 'add-product':
                console.log('Showing add product modal...');
                showAddProductModal();
                break;
            case 'categories':
                console.log('Loading categories...');
                loadCategories();
                break;
            case 'inventory':
            case 'stock-in':
                console.log('Loading stock in form...');
                loadStockInForm();
                break;
            case 'stock-out':
                console.log('Loading stock out form...');
                loadStockOutForm();
                break;
            case 'stock-transfer':
                console.log('Loading stock transfer...');
                loadStockTransfer();
                break;
            case 'stock-adjustment':
                console.log('Loading stock adjustment...');
                loadStockAdjustment();
                break;
            case 'reports':
            case 'stock-report':
            case 'movement-report':
            case 'fifo-report':
            case 'value-report':
                console.log('Loading reports...');
                loadReports();
                break;
            case 'import':
                console.log('Loading import page...');
                loadImportPage();
                break;
            case 'bundle-sales':
                console.log('Loading bundle sales...');
                if (typeof initializeBundleSales === 'function') {
                    initializeBundleSales();
                }
                break;
            case 'settings':
                console.log('Loading settings...');
                loadSettings();
                break;
            case 'users':
                console.log('Loading users...');
                loadUsers();
                break;
            case 'production':
                console.log('Loading production dashboard...');
                loadProductionDashboard();
                break;
            case 'purchase':
                console.log('Loading purchase dashboard...');
                loadPurchaseDashboard();
                break;
            default:
                console.log('Unknown page:', page);
                // Try to load dashboard as fallback
                if (page !== 'dashboard') {
                    console.log('Falling back to dashboard...');
                    updateDashboard();
                }
                break;
        }
        
        console.log('✅ Page content loaded successfully for:', page);
    } catch (error) {
        console.error('❌ Error loading page content for:', page, error);
        showNotification('เกิดข้อผิดพลาดในการโหลดหน้า: ' + page, 'error');
    }
    
    console.log('=== Load Page Content Complete ===');
}

function loadProducts() {
    console.log('Loading products...');
    
    const productsContainer = document.getElementById('products');
    if (!productsContainer) {
        console.error('Products container not found');
        return;
    }
    
    // Load products from localStorage
    const savedProducts = localStorage.getItem('stockPro_products');
    if (savedProducts) {
        products = JSON.parse(savedProducts);
    }
    
    // If no products, load sample data
    if (products.length === 0) {
        loadSampleData();
    }
    
    // Display products
    let productsHTML = `
        <div class="page-header">
            <h2>รายการสินค้า</h2>
            <div class="header-actions">
                <button class="btn btn-primary" onclick="showAddProductModal()">
                    <i class="fas fa-plus"></i> เพิ่มสินค้า
                </button>
            </div>
        </div>
        <div class="products-grid">
    `;
    
    if (products.length === 0) {
        productsHTML += `
            <div class="no-data">
                <i class="fas fa-box-open"></i>
                <h3>ไม่มีสินค้า</h3>
                <p>เริ่มต้นโดยการเพิ่มสินค้าใหม่</p>
                <button class="btn btn-primary" onclick="showAddProductModal()">
                    <i class="fas fa-plus"></i> เพิ่มสินค้าแรก
                </button>
            </div>
        `;
    } else {
        products.forEach(product => {
            productsHTML += `
                <div class="product-card">
                    <div class="product-header">
                        <span class="product-code">${product.code}</span>
                        <span class="product-category">${product.category}</span>
                    </div>
                    <h3 class="product-name">${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <div class="product-stats">
                        <div class="stat-item">
                            <h4>คงเหลือ</h4>
                            <p>${product.quantity}</p>
                        </div>
                        <div class="stat-item">
                            <h4>ราคา</h4>
                            <p>฿${product.price}</p>
                        </div>
                    </div>
                    <div class="product-actions">
                        <button class="btn btn-secondary" onclick="editProduct('${product.code}')">
                            <i class="fas fa-edit"></i> แก้ไข
                        </button>
                        <button class="btn btn-secondary" onclick="viewProductDetails('${product.code}')">
                            <i class="fas fa-eye"></i> ดูรายละเอียด
                        </button>
                    </div>
                </div>
            `;
        });
    }
    
    productsHTML += '</div>';
    productsContainer.innerHTML = productsHTML;
    
    console.log(`Loaded ${products.length} products`);
}

// Stock Management Functions
function processStockIn() {
    if (!authManager.hasPermission('inventory', 'stockIn')) {
        showNotification('คุณไม่มีสิทธิ์รับสินค้าเข้า', 'error');
        return;
    }
    
    const productCode = document.getElementById('stockInProductCode').value;
    const quantity = parseInt(document.getElementById('stockInQuantity').value);
    const price = parseFloat(document.getElementById('stockInPrice').value);
    const date = document.getElementById('stockInDate').value;
    const note = document.getElementById('stockInNote').value;
    
    if (!productCode || !quantity || !price) {
        showNotification('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
        return;
    }
    
    const product = products.find(p => p.code === productCode);
    if (!product) {
        showNotification('ไม่พบสินค้าที่ระบุ', 'error');
        return;
    }
    
    // Add stock movement
    const movement = {
        id: generateId(),
        type: 'in',
        productCode: productCode,
        quantity: quantity,
        price: price,
        date: date,
        note: note,
        timestamp: new Date().toISOString()
    };
    
    stockMovements.push(movement);
    
    // Update product quantity
    product.quantity += quantity;
    
    // Update average price if using average cost method
    if (settings.stockMethod === 'average') {
        const totalValue = (product.quantity * product.price) + (quantity * price);
        product.price = totalValue / (product.quantity + quantity);
    }
    
    saveData();
    updateDashboard();
    clearStockInForm();
    
    showNotification('บันทึกการรับสินค้าเรียบร้อยแล้ว', 'success');
    
    // Log activity
    authManager.logActivity(`รับสินค้าเข้า: ${product.name} (${quantity} ชิ้น)`);
}

function processStockOut() {
    if (!authManager.hasPermission('inventory', 'stockOut')) {
        showNotification('คุณไม่มีสิทธิ์เบิกสินค้าออก', 'error');
        return;
    }
    
    const productCode = document.getElementById('stockOutProductCode').value;
    const quantity = parseInt(document.getElementById('stockOutQuantity').value);
    const price = parseFloat(document.getElementById('stockOutPrice').value);
    const date = document.getElementById('stockOutDate').value;
    const note = document.getElementById('stockOutNote').value;
    
    if (!productCode || !quantity || !price) {
        showNotification('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
        return;
    }
    
    const product = products.find(p => p.code === productCode);
    if (!product) {
        showNotification('ไม่พบสินค้าที่ระบุ', 'error');
        return;
    }
    
    if (product.quantity < quantity) {
        showNotification('จำนวนสินค้าไม่เพียงพอ', 'error');
        return;
    }
    
    // Add stock movement
    const movement = {
        id: generateId(),
        type: 'out',
        productCode: productCode,
        quantity: quantity,
        price: price,
        date: date,
        note: note,
        timestamp: new Date().toISOString()
    };
    
    stockMovements.push(movement);
    
    // Update product quantity
    product.quantity -= quantity;
    
    saveData();
    updateDashboard();
    clearStockOutForm();
    
    showNotification('บันทึกการเบิกสินค้าเรียบร้อยแล้ว', 'success');
    
    // Log activity
    authManager.logActivity(`เบิกสินค้าออก: ${product.name} (${quantity} ชิ้น)`);
}

// Modal Functions
function showAddProductModal() {
    if (!authManager.hasPermission('products', 'add')) {
        showNotification('คุณไม่มีสิทธิ์เพิ่มสินค้า', 'error');
        return;
    }
    document.getElementById('addProductModal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function addProduct() {
    if (!authManager.hasPermission('products', 'add')) {
        showNotification('คุณไม่มีสิทธิ์เพิ่มสินค้า', 'error');
        return;
    }
    
    const code = document.getElementById('newProductCode').value;
    const name = document.getElementById('newProductName').value;
    const category = document.getElementById('newProductCategory').value;
    const price = parseFloat(document.getElementById('newProductPrice').value);
    const quantity = parseInt(document.getElementById('newProductQuantity').value);
    const description = document.getElementById('newProductDescription').value;
    
    if (!code || !name || !category || !price || quantity < 0) {
        showNotification('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
        return;
    }
    
    if (products.find(p => p.code === code)) {
        showNotification('รหัสสินค้านี้มีอยู่แล้ว', 'error');
        return;
    }
    
    const product = {
        id: generateId(),
        code: code,
        name: name,
        category: category,
        price: price,
        quantity: quantity,
        description: description,
        createdAt: new Date().toISOString()
    };
    
    products.push(product);
    saveData();
    loadProducts();
    updateDashboard();
    closeModal('addProductModal');
    clearAddProductForm();
    
    showNotification('เพิ่มสินค้าเรียบร้อยแล้ว', 'success');
    
    // Log activity
    authManager.logActivity(`เพิ่มสินค้า: ${name} (${code})`);
}

// Utility Functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    // Auto hide after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

function showLoading() {
    document.getElementById('loadingOverlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('active');
}

// Data Management
function saveData() {
    localStorage.setItem('stockPro_products', JSON.stringify(products));
    localStorage.setItem('stockPro_movements', JSON.stringify(stockMovements));
    localStorage.setItem('stockPro_settings', JSON.stringify(settings));
}

function loadData() {
    const savedProducts = localStorage.getItem('stockPro_products');
    const savedMovements = localStorage.getItem('stockPro_movements');
    const savedSettings = localStorage.getItem('stockPro_settings');
    
    if (savedProducts) {
        products = JSON.parse(savedProducts);
    }
    
    if (savedMovements) {
        stockMovements = JSON.parse(savedMovements);
    }
    
    if (savedSettings) {
        settings = JSON.parse(savedSettings);
    }
    
    // Load sample data if empty
    if (products.length === 0) {
        loadSampleData();
    }
    
    // Update UI after loading data
    if (currentPage === 'dashboard') {
        updateDashboard();
    } else if (currentPage === 'products') {
        loadProducts();
    }
}

function loadSampleData() {
    products = [
        {
            id: '1',
            code: 'P001',
            name: 'iPhone 15 Pro',
            category: 'electronics',
            price: 45000,
            quantity: 25,
            description: 'สมาร์ทโฟนรุ่นใหม่จาก Apple'
        },
        {
            id: '2',
            code: 'P002',
            name: 'MacBook Air M2',
            category: 'electronics',
            price: 35000,
            quantity: 15,
            description: 'แล็ปท็อปประสิทธิภาพสูง'
        },
        {
            id: '3',
            code: 'P003',
            name: 'เสื้อยืดคอกลม',
            category: 'clothing',
            price: 299,
            quantity: 100,
            description: 'เสื้อยืดผ้าฝ้ายคุณภาพดี'
        },
        {
            id: '4',
            code: 'P004',
            name: 'กางเกงยีนส์',
            category: 'clothing',
            price: 899,
            quantity: 50,
            description: 'กางเกงยีนส์สไตล์สตรีท'
        }
    ];
    
    saveData();
}

// Form Clear Functions
function clearAddProductForm() {
    document.getElementById('newProductCode').value = '';
    document.getElementById('newProductName').value = '';
    document.getElementById('newProductCategory').value = '';
    document.getElementById('newProductPrice').value = '';
    document.getElementById('newProductQuantity').value = '';
    document.getElementById('newProductDescription').value = '';
}

function clearStockInForm() {
    document.getElementById('stockInProductCode').value = '';
    document.getElementById('stockInQuantity').value = '';
    document.getElementById('stockInPrice').value = '';
    document.getElementById('stockInNote').value = '';
}

function clearStockOutForm() {
    document.getElementById('stockOutProductCode').value = '';
    document.getElementById('stockOutQuantity').value = '';
    document.getElementById('stockOutPrice').value = '';
    document.getElementById('stockOutNote').value = '';
}

// Search Functions
function searchProducts(query) {
    if (!query) {
        loadProducts();
        return;
    }
    
    const filteredProducts = products.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.code.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
    );
    
    const container = document.getElementById('productsGrid');
    if (container) {
        container.innerHTML = filteredProducts.map(product => `
            <div class="product-card">
                <div class="product-header">
                    <span class="product-code">${product.code}</span>
                    <span class="product-category">${product.category}</span>
                </div>
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-stats">
                    <div class="stat-item">
                        <h4>${product.quantity}</h4>
                        <p>จำนวนคงเหลือ</p>
                    </div>
                    <div class="stat-item">
                        <h4>฿${product.price}</h4>
                        <p>ราคาต่อหน่วย</p>
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-secondary" onclick="editProduct('${product.code}')">
                        <i class="fas fa-edit"></i> แก้ไข
                    </button>
                    <button class="btn btn-primary" onclick="viewProductDetails('${product.code}')">
                        <i class="fas fa-eye"></i> ดูรายละเอียด
                    </button>
                </div>
            </div>
        `).join('');
    }
}

// User Management Functions
function showAddUserModal() {
    if (!authManager.hasPermission('users', 'add')) {
        showNotification('ไม่มีสิทธิ์ในการเพิ่มผู้ใช้', 'error');
        return;
    }
    document.getElementById('addUserModal').classList.add('active');
}

function addUser() {
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value.trim();
    const name = document.getElementById('newUserName').value.trim();
    const email = document.getElementById('newUserEmail').value.trim();
    const role = document.getElementById('newUserRole').value;
    const department = document.getElementById('newUserDepartment').value.trim();
    const phone = document.getElementById('newUserPhone').value.trim();
    const note = document.getElementById('newUserNote').value.trim();

    if (!username || !password || !name || !email || !role) {
        showNotification('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');
        return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('รูปแบบอีเมลไม่ถูกต้อง', 'error');
        return;
    }

    try {
        const newUser = authManager.addUser({
            username,
            password,
            name,
            email,
            role,
            department,
            phone,
            note
        });

        showNotification('เพิ่มผู้ใช้เรียบร้อยแล้ว', 'success');
        closeModal('addUserModal');
        loadUsers();
        clearAddUserForm();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function loadUsers() {
    if (!authManager.hasPermission('users', 'view')) {
        return;
    }

    const users = authManager.getAllUsers();
    const container = document.getElementById('usersGrid');
    
    // Update user stats
    updateUserStats(users);
    
    if (container) {
        if (users.length === 0) {
            container.innerHTML = `
                <div class="no-data">
                    <i class="fas fa-users"></i>
                    <h3>ไม่มีข้อมูลผู้ใช้</h3>
                    <p>ยังไม่มีผู้ใช้ในระบบ</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = users.map(user => {
            const roleDisplayName = getRoleDisplayName(user.role);
            const lastLogin = user.lastLogin ? new Date(user.lastLogin).toLocaleString('th-TH') : 'ไม่เคย';
            const isActive = user.isActive !== false; // Default to active if not specified
            
            return `
                <div class="user-card" data-role="${user.role}" data-search="${user.name.toLowerCase()} ${user.username.toLowerCase()} ${user.email.toLowerCase()}">
                    <div class="user-status ${isActive ? 'active' : 'inactive'}">
                        ${isActive ? 'ใช้งาน' : 'ไม่ใช้งาน'}
                    </div>
                    <div class="user-header">
                        <div class="user-avatar">
                            ${user.profileImage ? `<img src="${user.profileImage}" alt="${user.name}">` : `<span>${user.name.charAt(0).toUpperCase()}</span>`}
                        </div>
                        <div class="user-info">
                            <div class="user-name">${user.name}</div>
                            <div class="user-role">${roleDisplayName}</div>
                            <div class="user-department">${user.department || 'ไม่ระบุ'}</div>
                        </div>
                    </div>
                    <div class="user-details">
                        <div class="user-detail-item">
                            <i class="fas fa-user"></i>
                            <span class="user-detail-label">ชื่อผู้ใช้:</span>
                            <span class="user-detail-value">${user.username}</span>
                        </div>
                        <div class="user-detail-item">
                            <i class="fas fa-envelope"></i>
                            <span class="user-detail-label">อีเมล:</span>
                            <span class="user-detail-value">${user.email || 'ไม่ระบุ'}</span>
                        </div>
                        <div class="user-detail-item">
                            <i class="fas fa-phone"></i>
                            <span class="user-detail-label">เบอร์โทร:</span>
                            <span class="user-detail-value">${user.phone || 'ไม่ระบุ'}</span>
                        </div>
                        <div class="user-detail-item">
                            <i class="fas fa-clock"></i>
                            <span class="user-detail-label">เข้าล่าสุด:</span>
                            <span class="user-detail-value">${lastLogin}</span>
                        </div>
                    </div>
                    <div class="user-actions">
                        ${authManager.hasPermission('users', 'edit') ? `
                            <button class="btn btn-edit" onclick="editUser('${user.id}')" title="แก้ไขผู้ใช้">
                                <i class="fas fa-edit"></i> แก้ไข
                            </button>
                        ` : ''}
                        ${authManager.hasPermission('users', 'delete') && user.id !== authManager.getCurrentUser().id ? `
                            <button class="btn btn-delete" onclick="deleteUser('${user.id}')" title="ลบผู้ใช้">
                                <i class="fas fa-trash"></i> ลบ
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }
}

function updateUserStats(users) {
    const totalUsers = users.length;
    const activeUsers = users.filter(user => user.isActive !== false).length;
    const onlineUsers = users.filter(user => {
        if (!user.lastLogin) return false;
        const lastLogin = new Date(user.lastLogin);
        const now = new Date();
        const diffMinutes = (now - lastLogin) / (1000 * 60);
        return diffMinutes < 30; // Consider online if logged in within 30 minutes
    }).length;
    const adminUsers = users.filter(user => user.role === 'admin').length;
    
    const totalUsersEl = document.getElementById('totalUsers');
    const activeUsersEl = document.getElementById('activeUsers');
    const onlineUsersEl = document.getElementById('onlineUsers');
    const adminUsersEl = document.getElementById('adminUsers');
    
    if (totalUsersEl) totalUsersEl.textContent = totalUsers;
    if (activeUsersEl) activeUsersEl.textContent = activeUsers;
    if (onlineUsersEl) onlineUsersEl.textContent = onlineUsers;
    if (adminUsersEl) adminUsersEl.textContent = adminUsers;
}

function searchUsers(query) {
    const userCards = document.querySelectorAll('.user-card');
    const searchTerm = query.toLowerCase();
    
    userCards.forEach(card => {
        const searchData = card.getAttribute('data-search');
        if (searchData.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

function filterUsersByRole() {
    const roleFilter = document.getElementById('roleFilter').value;
    const userCards = document.querySelectorAll('.user-card');
    
    userCards.forEach(card => {
        const userRole = card.getAttribute('data-role');
        if (!roleFilter || userRole === roleFilter) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

function clearAddUserForm() {
    document.getElementById('newUsername').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('newUserName').value = '';
    document.getElementById('newUserEmail').value = '';
    document.getElementById('newUserRole').value = '';
    document.getElementById('newUserDepartment').value = '';
    document.getElementById('newUserPhone').value = '';
    document.getElementById('newUserNote').value = '';
}

// Production Management Functions
function loadProductionDashboard() {
    // Load production statistics
    const activeProduction = 5; // Mock data
    const completedProduction = 12; // Mock data
    const lowMaterials = 3; // Mock data
    const productionEfficiency = 85; // Mock data

    document.getElementById('activeProduction').textContent = activeProduction;
    document.getElementById('completedProduction').textContent = completedProduction;
    document.getElementById('lowMaterials').textContent = lowMaterials;
    document.getElementById('productionEfficiency').textContent = productionEfficiency + '%';

    // Load production orders
    loadProductionOrders();
    
    // Load materials status
    loadMaterialsStatus();
}

function searchProduction(query) {
    const orderItems = document.querySelectorAll('.order-item');
    const searchTerm = query.toLowerCase();
    
    orderItems.forEach(item => {
        const searchData = item.getAttribute('data-search') || '';
        if (searchData.includes(searchTerm)) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function filterProductionByStatus() {
    const statusFilter = document.getElementById('productionStatusFilter').value;
    const orderItems = document.querySelectorAll('.order-item');
    
    orderItems.forEach(item => {
        const orderStatus = item.getAttribute('data-status');
        if (!statusFilter || orderStatus === statusFilter) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function refreshProductionOrders() {
    loadProductionOrders();
    showNotification('รีเฟรชคำสั่งผลิตเรียบร้อยแล้ว', 'success');
}

function refreshMaterials() {
    loadMaterialsStatus();
    showNotification('รีเฟรชสถานะวัตถุดิบเรียบร้อยแล้ว', 'success');
}

function loadProductionOrders() {
    const orders = [
        {
            id: '1',
            productName: 'สินค้า A',
            quantity: 100,
            status: 'processing',
            startDate: '2024-01-15',
            expectedDate: '2024-01-20'
        },
        {
            id: '2',
            productName: 'สินค้า B',
            quantity: 50,
            status: 'pending',
            startDate: '2024-01-18',
            expectedDate: '2024-01-25'
        }
    ];

    const container = document.getElementById('productionOrdersList');
    if (container) {
        container.innerHTML = orders.map(order => `
            <div class="order-item">
                <h4>${order.productName}</h4>
                <p>จำนวน: ${order.quantity} ชิ้น</p>
                <p>วันที่เริ่ม: ${order.startDate}</p>
                <p>วันที่คาดว่าจะเสร็จ: ${order.expectedDate}</p>
                <span class="order-status ${order.status}">
                    ${order.status === 'pending' ? 'รอดำเนินการ' : 
                      order.status === 'processing' ? 'กำลังดำเนินการ' : 'เสร็จสิ้น'}
                </span>
            </div>
        `).join('');
    }
}

function loadMaterialsStatus() {
    const materials = [
        { name: 'วัตถุดิบ A', quantity: 150, unit: 'kg', status: 'ปกติ' },
        { name: 'วัตถุดิบ B', quantity: 25, unit: 'kg', status: 'ใกล้หมด' },
        { name: 'วัตถุดิบ C', quantity: 80, unit: 'ชิ้น', status: 'ปกติ' }
    ];

    const container = document.getElementById('materialsList');
    if (container) {
        container.innerHTML = materials.map(material => `
            <div class="material-item">
                <div class="material-info">
                    <h4>${material.name}</h4>
                    <p>หน่วย: ${material.unit}</p>
                </div>
                <div class="material-quantity">
                    <div class="quantity">${material.quantity}</div>
                    <div class="status">${material.status}</div>
                </div>
            </div>
        `).join('');
    }
}

// Purchase Management Functions
function loadPurchaseDashboard() {
    // Load purchase statistics
    const pendingOrders = 8; // Mock data
    const inTransit = 3; // Mock data
    const monthlyPurchase = 250000; // Mock data
    const activeSuppliers = 12; // Mock data

    document.getElementById('pendingOrders').textContent = pendingOrders;
    document.getElementById('inTransit').textContent = inTransit;
    document.getElementById('monthlyPurchase').textContent = `฿${monthlyPurchase.toLocaleString()}`;
    document.getElementById('activeSuppliers').textContent = activeSuppliers;

    // Load purchase orders
    loadPurchaseOrders();
    
    // Load suppliers
    loadSuppliers();
}

function searchPurchase(query) {
    const orderItems = document.querySelectorAll('.order-item');
    const searchTerm = query.toLowerCase();
    
    orderItems.forEach(item => {
        const searchData = item.getAttribute('data-search') || '';
        if (searchData.includes(searchTerm)) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function filterPurchaseByStatus() {
    const statusFilter = document.getElementById('purchaseStatusFilter').value;
    const orderItems = document.querySelectorAll('.order-item');
    
    orderItems.forEach(item => {
        const orderStatus = item.getAttribute('data-status');
        if (!statusFilter || orderStatus === statusFilter) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function refreshPurchaseOrders() {
    loadPurchaseOrders();
    showNotification('รีเฟรชคำสั่งซื้อเรียบร้อยแล้ว', 'success');
}

function refreshSuppliers() {
    loadSuppliers();
    showNotification('รีเฟรชซัพพลายเออร์เรียบร้อยแล้ว', 'success');
}

function loadPurchaseOrders() {
    const orders = [
        {
            id: '1',
            supplierName: 'บริษัท A',
            totalAmount: 50000,
            status: 'pending',
            orderDate: '2024-01-15',
            expectedDate: '2024-01-25'
        },
        {
            id: '2',
            supplierName: 'บริษัท B',
            totalAmount: 75000,
            status: 'processing',
            orderDate: '2024-01-10',
            expectedDate: '2024-01-20'
        }
    ];

    const container = document.getElementById('purchaseOrdersList');
    if (container) {
        container.innerHTML = orders.map(order => `
            <div class="order-item">
                <h4>${order.supplierName}</h4>
                <p>มูลค่า: ฿${order.totalAmount.toLocaleString()}</p>
                <p>วันที่สั่งซื้อ: ${order.orderDate}</p>
                <p>วันที่คาดว่าจะได้รับ: ${order.expectedDate}</p>
                <span class="order-status ${order.status}">
                    ${order.status === 'pending' ? 'รอดำเนินการ' : 
                      order.status === 'processing' ? 'กำลังดำเนินการ' : 'เสร็จสิ้น'}
                </span>
            </div>
        `).join('');
    }
}

function loadSuppliers() {
    const suppliers = [
        { name: 'บริษัท A', contact: '081-234-5678', rating: 'ดี' },
        { name: 'บริษัท B', contact: '082-345-6789', rating: 'ดีมาก' },
        { name: 'บริษัท C', contact: '083-456-7890', rating: 'ดี' }
    ];

    const container = document.getElementById('suppliersGrid');
    if (container) {
        container.innerHTML = suppliers.map(supplier => `
            <div class="supplier-card">
                <h4>${supplier.name}</h4>
                <p>ติดต่อ: ${supplier.contact}</p>
                <p>คะแนน: ${supplier.rating}</p>
            </div>
        `).join('');
    }
}

// Placeholder functions for other modules
function loadCategories() {
    // Load categories page content
    console.log('Loading categories...');
    showNotification('ฟีเจอร์จัดการหมวดหมู่จะเปิดใช้งานเร็วๆ นี้', 'info');
}

function loadStockTransfer() {
    // Load stock transfer page content
    console.log('Loading stock transfer...');
    showNotification('ฟีเจอร์โอนสินค้าจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function loadStockAdjustment() {
    // Load stock adjustment page content
    console.log('Loading stock adjustment...');
    showNotification('ฟีเจอร์ปรับสต๊อกจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function loadStockInForm() {
    // Load stock in form content
    console.log('Loading stock in form...');
}

function loadStockOutForm() {
    // Load stock out form content
    console.log('Loading stock out form...');
}

function loadReports() {
    console.log('Loading reports...');
    
    const reportsContainer = document.getElementById('reports');
    if (!reportsContainer) {
        console.error('Reports container not found');
        return;
    }
    
    // Load data from localStorage
    const savedProducts = localStorage.getItem('stockPro_products');
    const savedStockMovements = localStorage.getItem('stockPro_stockMovements');
    
    if (savedProducts) {
        products = JSON.parse(savedProducts);
    }
    if (savedStockMovements) {
        stockMovements = JSON.parse(savedStockMovements);
    }
    
    // Display reports
    let reportsHTML = `
        <div class="page-header">
            <h2>รายงาน</h2>
            <div class="header-actions">
                <button class="btn btn-primary" onclick="exportReport()">
                    <i class="fas fa-download"></i> ส่งออกรายงาน
                </button>
            </div>
        </div>
        <div class="reports-grid">
            <div class="report-card" onclick="showStockReport()">
                <i class="fas fa-boxes"></i>
                <h3>รายงานสต๊อก</h3>
                <p>ดูสถานะสต๊อกสินค้าทั้งหมด</p>
            </div>
            <div class="report-card" onclick="showMovementReport()">
                <i class="fas fa-exchange-alt"></i>
                <h3>รายงานการเคลื่อนไหว</h3>
                <p>ติดตามการเคลื่อนไหวของสต๊อก</p>
            </div>
            <div class="report-card" onclick="showFifoReport()">
                <i class="fas fa-sort-amount-down"></i>
                <h3>รายงาน FIFO</h3>
                <p>รายงานตามหลัก FIFO</p>
            </div>
            <div class="report-card" onclick="showValueReport()">
                <i class="fas fa-dollar-sign"></i>
                <h3>รายงานมูลค่า</h3>
                <p>มูลค่าสต๊อกสินค้า</p>
            </div>
        </div>
        
        <div class="dashboard-charts">
            <div class="chart-container">
                <h3>การเคลื่อนไหวสต๊อก 7 วันล่าสุด</h3>
                <canvas id="stockMovementChart"></canvas>
            </div>
        </div>
    `;
    
    reportsContainer.innerHTML = reportsHTML;
    
    // Create chart with proper sizing
    setTimeout(() => {
        const canvas = document.getElementById('stockMovementChart');
        if (canvas) {
            canvas.style.height = '350px';
            canvas.style.width = '100%';
            canvas.style.maxHeight = '350px';
        }
        createStockMovementChart();
    }, 100);
    
    console.log('Reports loaded successfully');
}

function createStockMovementChart() {
    const ctx = document.getElementById('stockMovementChart');
    if (!ctx) {
        console.log('Stock movement chart canvas not found - skipping chart creation');
        return;
    }
    
    console.log('Creating stock movement chart...');
    
    // Safely destroy any existing chart
    safeDestroyChart('stockMovementChart', window.stockMovementChart);
    
    // Generate data for last 7 days
    const labels = [];
    const stockInData = [];
    const stockOutData = [];
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('th-TH', { month: 'short', day: 'numeric' }));
        
        // Generate sample data (in real app, this would come from actual stock movements)
        stockInData.push(Math.floor(Math.random() * 50) + 10);
        stockOutData.push(Math.floor(Math.random() * 30) + 5);
    }
    
    try {
        window.stockMovementChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'รับสินค้าเข้า',
                        data: stockInData,
                        backgroundColor: 'rgba(40, 167, 69, 0.9)',
                        borderColor: '#28a745',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false
                    },
                    {
                        label: 'เบิกสินค้าออก',
                        data: stockOutData,
                        backgroundColor: 'rgba(220, 53, 69, 0.9)',
                        borderColor: '#dc3545',
                        borderWidth: 2,
                        borderRadius: 6,
                        borderSkipped: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'จำนวนสินค้า'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'วันที่'
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'การเคลื่อนไหวสต๊อก 7 วันล่าสุด',
                        font: {
                            size: 16
                        }
                    },
                    legend: {
                        display: true,
                        position: 'top'
                    }
                }
            }
        });
        
        console.log('Stock movement chart created successfully');
    } catch (error) {
        console.error('Error creating stock movement chart:', error);
    }
}

function loadImportPage() {
    // Load import statistics
    const totalImports = 25; // Mock data
    const successfulImports = 22; // Mock data
    const failedImports = 3; // Mock data
    const lastImport = '2 ชั่วโมงที่แล้ว'; // Mock data

    document.getElementById('totalImports').textContent = totalImports;
    document.getElementById('successfulImports').textContent = successfulImports;
    document.getElementById('failedImports').textContent = failedImports;
    document.getElementById('lastImport').textContent = lastImport;
}

function handleProductImport(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        showImportProgress('productImport', file.name);
        simulateImportProcess('productImport', () => {
            showNotification('นำเข้าสินค้าสำเร็จแล้ว', 'success');
        });
    }
}

function handleStockInImport(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        showImportProgress('stockInImport', file.name);
        simulateImportProcess('stockInImport', () => {
            showNotification('นำเข้าการรับสินค้าสำเร็จแล้ว', 'success');
        });
    }
}

function handleStockOutImport(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        showImportProgress('stockOutImport', file.name);
        simulateImportProcess('stockOutImport', () => {
            showNotification('นำเข้าการเบิกสินค้าสำเร็จแล้ว', 'success');
        });
    }
}

function handleUserImport(input) {
    if (input.files && input.files[0]) {
        const file = input.files[0];
        showImportProgress('userImport', file.name);
        simulateImportProcess('userImport', () => {
            showNotification('นำเข้าผู้ใช้สำเร็จแล้ว', 'success');
        });
    }
}

function showImportProgress(type, fileName) {
    const progressContainer = document.getElementById(type + 'Progress');
    const progressFill = document.getElementById(type + 'ProgressFill');
    const progressText = document.getElementById(type + 'ProgressText');
    
    progressContainer.style.display = 'block';
    progressText.textContent = `กำลังประมวลผล: ${fileName}`;
}

function simulateImportProcess(type, callback) {
    const progressFill = document.getElementById(type + 'ProgressFill');
    const progressText = document.getElementById(type + 'ProgressText');
    
    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 20;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                document.getElementById(type + 'Progress').style.display = 'none';
                progressFill.style.width = '0%';
                callback();
            }, 500);
        }
        progressFill.style.width = progress + '%';
        progressText.textContent = Math.round(progress) + '%';
    }, 200);
}

function previewProductImport() {
    showNotification('ฟีเจอร์ดูตัวอย่างจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function previewStockInImport() {
    showNotification('ฟีเจอร์ดูตัวอย่างจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function previewStockOutImport() {
    showNotification('ฟีเจอร์ดูตัวอย่างจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function previewUserImport() {
    showNotification('ฟีเจอร์ดูตัวอย่างจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function downloadTemplate() {
    showNotification('ดาวน์โหลดเทมเพลตเรียบร้อยแล้ว', 'success');
}

function showImportHistory() {
    showNotification('ฟีเจอร์ประวัติการนำเข้าจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function loadSettings() {
    // Load settings page content
    console.log('Loading settings...');
}

function setupFileImportListeners() {
    // Setup file import event listeners
    console.log('Setting up file import listeners...');
}

function editProduct(code) {
    // Edit product functionality
    console.log('Editing product:', code);
    showNotification('ฟีเจอร์แก้ไขสินค้าจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function viewProductDetails(code) {
    // View product details
    console.log('Viewing product details:', code);
    showNotification('ฟีเจอร์ดูรายละเอียดสินค้าจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function importStockIn() {
    // Import stock in data
    console.log('Importing stock in data...');
    showNotification('ฟีเจอร์นำเข้าข้อมูลจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function importStockOut() {
    // Import stock out data
    console.log('Importing stock out data...');
    showNotification('ฟีเจอร์นำเข้าข้อมูลจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function exportReport() {
    // Export report
    console.log('Exporting report...');
    showNotification('ฟีเจอร์ส่งออกรายงานจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showStockReport() {
    // Show stock report
    console.log('Showing stock report...');
    showNotification('ฟีเจอร์รายงานสต๊อกจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showMovementReport() {
    // Show movement report
    console.log('Showing movement report...');
    showNotification('ฟีเจอร์รายงานการเคลื่อนไหวจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showFifoReport() {
    // Show FIFO report
    console.log('Showing FIFO report...');
    showNotification('ฟีเจอร์รายงาน FIFO จะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showValueReport() {
    // Show value report
    console.log('Showing value report...');
    showNotification('ฟีเจอร์รายงานมูลค่าจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function saveSettings() {
    // Save settings
    console.log('Saving settings...');
    showNotification('บันทึกการตั้งค่าเรียบร้อยแล้ว', 'success');
}

function showStockInModal() {
    // Show stock in modal
    console.log('Showing stock in modal...');
    showNotification('ฟีเจอร์รับสินค้าเข้าจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showStockOutModal() {
    // Show stock out modal
    console.log('Showing stock out modal...');
    showNotification('ฟีเจอร์เบิกสินค้าออกจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showProductionPlanModal() {
    // Show production plan modal
    console.log('Showing production plan modal...');
    showNotification('ฟีเจอร์แผนการผลิตจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showProductionOrderModal() {
    // Show production order modal
    console.log('Showing production order modal...');
    showNotification('ฟีเจอร์สั่งผลิตจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showPurchaseOrderModal() {
    // Show purchase order modal
    console.log('Showing purchase order modal...');
    showNotification('ฟีเจอร์สั่งซื้อจะเปิดใช้งานเร็วๆ นี้', 'info');
}

function showSupplierModal() {
    // Show supplier modal
    console.log('Showing supplier modal...');
    showNotification('ฟีเจอร์จัดการซัพพลายเออร์จะเปิดใช้งานเร็วๆ นี้', 'info');
}

function editUser(userId) {
    // Edit user functionality
    console.log('Editing user:', userId);
    showNotification('ฟีเจอร์แก้ไขผู้ใช้จะเปิดใช้งานเร็วๆ นี้', 'info');
}

function deleteUser(userId) {
    // Delete user functionality
    console.log('Deleting user:', userId);
    showNotification('ฟีเจอร์ลบผู้ใช้จะเปิดใช้งานเร็วๆ นี้', 'info');
}

// Export functions for other modules
window.StockPro = {
    products,
    stockMovements,
    settings,
    saveData,
    showNotification,
    showLoading,
    hideLoading
};

// Export individual functions
window.navigateToPage = navigateToPage;
window.updateDashboard = updateDashboard;
window.loadProducts = loadProducts;
window.addProduct = addProduct;
window.processStockIn = processStockIn;
window.processStockOut = processStockOut;
window.showAddProductModal = showAddProductModal;
window.closeModal = closeModal;
window.showNotification = showNotification;
window.searchProducts = searchProducts;
window.loadUsers = loadUsers;
window.addUser = addUser;
window.loadProductionDashboard = loadProductionDashboard;
window.loadPurchaseDashboard = loadPurchaseDashboard;
window.setupEventListeners = setupEventListeners;
window.updatePageHeader = updatePageHeader;
window.updateActiveMenuItem = updateActiveMenuItem;
window.loadPageContent = loadPageContent;
window.loadReports = loadReports;
window.createStockMovementChart = createStockMovementChart;
window.destroyChart = destroyChart;
window.destroyChartOnCanvas = destroyChartOnCanvas;
window.safeDestroyChart = safeDestroyChart;

// Profile Image Upload Functions
function triggerImageUpload() {
    document.getElementById('imageUpload').click();
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
        showNotification('กรุณาเลือกไฟล์รูปภาพเท่านั้น', 'error');
        return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        showNotification('ขนาดไฟล์ต้องไม่เกิน 5MB', 'error');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const imageData = e.target.result;
        
        // Update current user
        if (currentUser) {
            currentUser.profileImage = imageData;
            
            // Save to localStorage
            authManager.updateOwnProfile({
                profileImage: imageData
            });
            
            // Update avatar display
            updateAvatar();
            
            // Show success message
            showNotification('อัปโหลดรูปภาพเรียบร้อยแล้ว', 'success');
        }
    };
    
    reader.readAsDataURL(file);
}

function updateAvatar() {
    const profileImage = document.getElementById('profileImage');
    const profileInitial = document.getElementById('profileInitial');
    
    if (currentUser && currentUser.profileImage) {
        if (profileImage) {
            profileImage.src = currentUser.profileImage;
            profileImage.style.display = 'block';
        }
        if (profileInitial) {
            profileInitial.style.display = 'none';
        }
    } else {
        if (profileImage) {
            profileImage.style.display = 'none';
        }
        if (profileInitial) {
            profileInitial.style.display = 'block';
            profileInitial.textContent = currentUser ? currentUser.name.charAt(0).toUpperCase() : 'U';
        }
    }
}