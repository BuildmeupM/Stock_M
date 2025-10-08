// Reports Management System
class ReportsManager {
    constructor(inventoryManager) {
        this.inventory = inventoryManager;
    }

    // Generate Stock Report
    generateStockReport() {
        const report = this.inventory.generateStockReport();
        
        return {
            title: 'รายงานสต๊อกสินค้า',
            generatedAt: new Date().toISOString(),
            summary: {
                totalProducts: report.length,
                totalValue: report.reduce((sum, item) => sum + item.totalValue, 0),
                lowStockCount: report.filter(item => item.isLowStock).length,
                outOfStockCount: report.filter(item => item.quantity === 0).length
            },
            data: report
        };
    }

    // Generate Movement Report
    generateMovementReport(startDate, endDate) {
        const movements = this.inventory.getMovementSummary(startDate, endDate);
        
        const summary = {
            totalMovements: movements.length,
            totalIn: movements.filter(m => m.type === 'in').reduce((sum, m) => sum + m.quantity, 0),
            totalOut: movements.filter(m => m.type === 'out').reduce((sum, m) => sum + m.quantity, 0),
            totalAdjustments: movements.filter(m => m.type === 'adjustment').length,
            totalValue: movements.reduce((sum, m) => sum + (m.quantity * (m.price || 0)), 0)
        };

        return {
            title: 'รายงานการเคลื่อนไหวสต๊อก',
            period: { startDate, endDate },
            generatedAt: new Date().toISOString(),
            summary: summary,
            data: movements
        };
    }

    // Generate FIFO Report
    generateFIFOReport() {
        const report = this.inventory.generateFIFOReport();
        
        return {
            title: 'รายงาน FIFO (First In, First Out)',
            generatedAt: new Date().toISOString(),
            summary: {
                totalProducts: report.length,
                totalValue: report.reduce((sum, item) => sum + item.totalValue, 0),
                averageLayers: report.reduce((sum, item) => sum + item.fifoLayers.length, 0) / report.length
            },
            data: report
        };
    }

    // Generate Value Report
    generateValueReport() {
        const report = this.inventory.generateValueReport();
        
        return {
            title: 'รายงานมูลค่าสต๊อก',
            generatedAt: new Date().toISOString(),
            data: report
        };
    }

    // Generate Low Stock Alert Report
    generateLowStockReport() {
        const lowStockProducts = this.inventory.getLowStockProducts();
        
        return {
            title: 'รายงานสินค้าใกล้หมด',
            generatedAt: new Date().toISOString(),
            summary: {
                totalLowStock: lowStockProducts.length,
                totalValue: lowStockProducts.reduce((sum, product) => sum + (product.quantity * product.price), 0),
                threshold: this.inventory.settings.lowStockThreshold
            },
            data: lowStockProducts.map(product => ({
                code: product.code,
                name: product.name,
                category: product.category,
                quantity: product.quantity,
                price: product.price,
                value: product.quantity * product.price,
                daysUntilEmpty: this.calculateDaysUntilEmpty(product.code)
            }))
        };
    }

    // Generate Category Report
    generateCategoryReport() {
        const categories = this.inventory.getStockValueByCategory();
        
        return {
            title: 'รายงานตามหมวดหมู่',
            generatedAt: new Date().toISOString(),
            summary: {
                totalCategories: Object.keys(categories).length,
                totalValue: Object.values(categories).reduce((sum, cat) => sum + cat.value, 0)
            },
            data: Object.entries(categories).map(([category, data]) => ({
                category: category,
                productCount: data.count,
                totalQuantity: data.quantity,
                totalValue: data.value,
                averageValue: data.value / data.count
            }))
        };
    }

    // Generate Profit/Loss Report
    generateProfitLossReport(startDate, endDate) {
        const movements = this.inventory.getMovementSummary(startDate, endDate);
        const sales = movements.filter(m => m.type === 'out');
        const purchases = movements.filter(m => m.type === 'in');
        
        const totalSales = sales.reduce((sum, m) => sum + (m.quantity * m.price), 0);
        const totalCost = sales.reduce((sum, m) => sum + (m.cost || 0), 0);
        const totalPurchases = purchases.reduce((sum, m) => sum + (m.quantity * m.price), 0);
        
        const grossProfit = totalSales - totalCost;
        const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
        
        return {
            title: 'รายงานกำไร/ขาดทุน',
            period: { startDate, endDate },
            generatedAt: new Date().toISOString(),
            summary: {
                totalSales: totalSales,
                totalCost: totalCost,
                grossProfit: grossProfit,
                profitMargin: profitMargin,
                totalPurchases: totalPurchases,
                salesCount: sales.length,
                purchaseCount: purchases.length
            },
            data: {
                sales: sales,
                purchases: purchases
            }
        };
    }

    // Generate Aging Report
    generateAgingReport() {
        const agingData = [];
        
        for (const product of this.inventory.products) {
            const movements = this.inventory.getProductHistory(product.code);
            const inMovements = movements.filter(m => m.type === 'in');
            
            if (inMovements.length > 0) {
                const oldestMovement = inMovements[inMovements.length - 1];
                const daysOld = Math.floor((new Date() - new Date(oldestMovement.date)) / (1000 * 60 * 60 * 24));
                
                agingData.push({
                    code: product.code,
                    name: product.name,
                    category: product.category,
                    quantity: product.quantity,
                    oldestDate: oldestMovement.date,
                    daysOld: daysOld,
                    value: product.quantity * product.price
                });
            }
        }
        
        return {
            title: 'รายงานอายุสินค้า',
            generatedAt: new Date().toISOString(),
            summary: {
                totalProducts: agingData.length,
                averageAge: agingData.reduce((sum, item) => sum + item.daysOld, 0) / agingData.length,
                oldestProduct: agingData.reduce((oldest, current) => 
                    current.daysOld > oldest.daysOld ? current : oldest, agingData[0])
            },
            data: agingData.sort((a, b) => b.daysOld - a.daysOld)
        };
    }

    // Export Report to Excel/CSV
    exportReportToCSV(report) {
        let csv = '';
        
        // Add title
        csv += `${report.title}\n`;
        csv += `สร้างเมื่อ: ${new Date(report.generatedAt).toLocaleString('th-TH')}\n\n`;
        
        // Add summary if exists
        if (report.summary) {
            csv += 'สรุป:\n';
            Object.entries(report.summary).forEach(([key, value]) => {
                csv += `${key}: ${value}\n`;
            });
            csv += '\n';
        }
        
        // Add headers
        if (report.data && report.data.length > 0) {
            const headers = Object.keys(report.data[0]);
            csv += headers.join(',') + '\n';
            
            // Add data rows
            report.data.forEach(row => {
                const values = headers.map(header => {
                    const value = row[header];
                    return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
                });
                csv += values.join(',') + '\n';
            });
        }
        
        return csv;
    }

    // Export Report to JSON
    exportReportToJSON(report) {
        return JSON.stringify(report, null, 2);
    }

    // Print Report
    printReport(report) {
        const printWindow = window.open('', '_blank');
        const html = this.generateReportHTML(report);
        
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
    }

    // Generate HTML for printing
    generateReportHTML(report) {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>${report.title}</title>
                <style>
                    body { font-family: 'Kanit', sans-serif; margin: 20px; }
                    .header { text-align: center; margin-bottom: 30px; }
                    .summary { margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #f5f5f5; }
                    .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
                    @media print { .no-print { display: none; } }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>${report.title}</h1>
                    <p>สร้างเมื่อ: ${new Date(report.generatedAt).toLocaleString('th-TH')}</p>
                </div>
                
                ${report.summary ? `
                <div class="summary">
                    <h3>สรุป</h3>
                    <table>
                        ${Object.entries(report.summary).map(([key, value]) => 
                            `<tr><td><strong>${key}</strong></td><td>${value}</td></tr>`
                        ).join('')}
                    </table>
                </div>
                ` : ''}
                
                ${report.data && report.data.length > 0 ? `
                <table>
                    <thead>
                        <tr>
                            ${Object.keys(report.data[0]).map(key => `<th>${key}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${report.data.map(row => `
                            <tr>
                                ${Object.values(row).map(value => `<td>${value}</td>`).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                ` : ''}
                
                <div class="footer">
                    <p>รายงานนี้สร้างโดยระบบ StockPro</p>
                </div>
                
                <div class="no-print">
                    <button onclick="window.print()">พิมพ์รายงาน</button>
                    <button onclick="window.close()">ปิด</button>
                </div>
            </body>
            </html>
        `;
    }

    // Calculate days until empty for a product
    calculateDaysUntilEmpty(productCode) {
        const movements = this.inventory.getProductHistory(productCode);
        const outMovements = movements.filter(m => m.type === 'out');
        
        if (outMovements.length === 0) return null;
        
        // Calculate average daily consumption
        const totalOut = outMovements.reduce((sum, m) => sum + m.quantity, 0);
        const firstDate = new Date(outMovements[outMovements.length - 1].date);
        const lastDate = new Date(outMovements[0].date);
        const days = Math.max(1, Math.floor((lastDate - firstDate) / (1000 * 60 * 60 * 24)));
        const avgDailyConsumption = totalOut / days;
        
        const product = this.inventory.products.find(p => p.code === productCode);
        if (!product || avgDailyConsumption === 0) return null;
        
        return Math.floor(product.quantity / avgDailyConsumption);
    }

    // Generate Dashboard Summary
    generateDashboardSummary() {
        const stockReport = this.generateStockReport();
        const lowStockReport = this.generateLowStockReport();
        const valueReport = this.generateValueReport();
        
        return {
            totalProducts: stockReport.summary.totalProducts,
            totalValue: stockReport.summary.totalValue,
            lowStockCount: lowStockReport.summary.totalLowStock,
            outOfStockCount: stockReport.summary.outOfStockCount,
            averageValue: valueReport.data.averageValue,
            topCategories: Object.entries(valueReport.data.byCategory)
                .sort(([,a], [,b]) => b.value - a.value)
                .slice(0, 5)
        };
    }
}

// Initialize Reports Manager
const reportsManager = new ReportsManager(inventoryManager);

// Export functions for use in HTML
window.reportsManager = reportsManager;

// Global report functions
function showStockReport() {
    const report = reportsManager.generateStockReport();
    displayReport(report, 'รายงานสต๊อกสินค้า');
}

function showMovementReport() {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const report = reportsManager.generateMovementReport(startDate, endDate);
    displayReport(report, 'รายงานการเคลื่อนไหว');
}

function showFifoReport() {
    const report = reportsManager.generateFIFOReport();
    displayReport(report, 'รายงาน FIFO');
}

function showValueReport() {
    const report = reportsManager.generateValueReport();
    displayReport(report, 'รายงานมูลค่า');
}

function showLowStockReport() {
    const report = reportsManager.generateLowStockReport();
    displayReport(report, 'รายงานสินค้าใกล้หมด');
}

function showCategoryReport() {
    const report = reportsManager.generateCategoryReport();
    displayReport(report, 'รายงานตามหมวดหมู่');
}

function showProfitLossReport() {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const report = reportsManager.generateProfitLossReport(startDate, endDate);
    displayReport(report, 'รายงานกำไร/ขาดทุน');
}

function showAgingReport() {
    const report = reportsManager.generateAgingReport();
    displayReport(report, 'รายงานอายุสินค้า');
}

// Display report in modal
function displayReport(report, title) {
    // Create modal for report display
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 90%; max-height: 90vh;">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="report-actions" style="margin-bottom: 20px;">
                    <button class="btn btn-secondary" onclick="exportReportToCSV('${title}')">
                        <i class="fas fa-download"></i> ส่งออก CSV
                    </button>
                    <button class="btn btn-secondary" onclick="exportReportToJSON('${title}')">
                        <i class="fas fa-code"></i> ส่งออก JSON
                    </button>
                    <button class="btn btn-primary" onclick="printReport('${title}')">
                        <i class="fas fa-print"></i> พิมพ์รายงาน
                    </button>
                </div>
                <div class="report-content">
                    ${generateReportTable(report)}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Generate table for report display
function generateReportTable(report) {
    if (!report.data || report.data.length === 0) {
        return '<p>ไม่มีข้อมูลในรายงานนี้</p>';
    }
    
    const headers = Object.keys(report.data[0]);
    const tableRows = report.data.map(row => 
        `<tr>${headers.map(header => `<td>${row[header]}</td>`).join('')}</tr>`
    ).join('');
    
    return `
        <table style="width: 100%; border-collapse: collapse;">
            <thead>
                <tr>${headers.map(header => `<th style="border: 1px solid #ddd; padding: 8px;">${header}</th>`).join('')}</tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
    `;
}

// Export functions
function exportReportToCSV(title) {
    let report;
    switch (title) {
        case 'รายงานสต๊อกสินค้า':
            report = reportsManager.generateStockReport();
            break;
        case 'รายงานการเคลื่อนไหว':
            const endDate = new Date().toISOString().split('T')[0];
            const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            report = reportsManager.generateMovementReport(startDate, endDate);
            break;
        case 'รายงาน FIFO':
            report = reportsManager.generateFIFOReport();
            break;
        case 'รายงานมูลค่า':
            report = reportsManager.generateValueReport();
            break;
        default:
            return;
    }
    
    const csv = reportsManager.exportReportToCSV(report);
    downloadFile(csv, `${title}_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
}

function exportReportToJSON(title) {
    let report;
    switch (title) {
        case 'รายงานสต๊อกสินค้า':
            report = reportsManager.generateStockReport();
            break;
        case 'รายงานการเคลื่อนไหว':
            const endDate = new Date().toISOString().split('T')[0];
            const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            report = reportsManager.generateMovementReport(startDate, endDate);
            break;
        case 'รายงาน FIFO':
            report = reportsManager.generateFIFOReport();
            break;
        case 'รายงานมูลค่า':
            report = reportsManager.generateValueReport();
            break;
        default:
            return;
    }
    
    const json = reportsManager.exportReportToJSON(report);
    downloadFile(json, `${title}_${new Date().toISOString().split('T')[0]}.json`, 'application/json');
}

function printReport(title) {
    let report;
    switch (title) {
        case 'รายงานสต๊อกสินค้า':
            report = reportsManager.generateStockReport();
            break;
        case 'รายงานการเคลื่อนไหว':
            const endDate = new Date().toISOString().split('T')[0];
            const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            report = reportsManager.generateMovementReport(startDate, endDate);
            break;
        case 'รายงาน FIFO':
            report = reportsManager.generateFIFOReport();
            break;
        case 'รายงานมูลค่า':
            report = reportsManager.generateValueReport();
            break;
        default:
            return;
    }
    
    reportsManager.printReport(report);
}

// Utility function to download file
function downloadFile(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
} 