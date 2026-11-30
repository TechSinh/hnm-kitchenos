// src/features/inventory/index.js

// 1. Nhóm Kho vận hành, Nhập - Xuất - Tồn & Kiểm kê
export { default as WarehouseAccountingHub } from './WarehouseAccountingHub';
export { default as IngredientReceiptManager } from './IngredientReceiptManager';
export { default as PurchaseReceipts } from './PurchaseReceipts';
export { default as ExportManager } from './ExportManager';
export { default as WarehouseTransfer } from './WarehouseTransfer';
export { default as StocktakeManager } from './StocktakeManager';
export { default as StockLedger } from './StockLedger';
export { default as InventoryDashboard } from './InventoryDashboard';
export { default as KitchenProduction } from './KitchenProduction';

// 2. Nhóm Đặt hàng, Thu mua & Quản lý PO (Đã gom từ po/)
export { default as AutoPOManager } from './AutoPOManager';
export { default as PurchaseOrderManager } from './PurchaseOrderManager';
export { default as InventoryProcurementSuite } from './InventoryProcurementSuite';
export { default as POAutoCalculator } from './POAutoCalculator';

// 3. Nhóm Quản lý Giá cả & Kiểm soát giá (Đã gom từ pricing/)
export { default as PriceHistoryManager } from './PriceHistoryManager';
export { default as PricingAndPOAutomation } from './PricingAndPOAutomation';

// 4. Nhóm Kho điểm bán lẻ & Kho siêu thị (Đã gom từ warehouse/)
export { default as WarehouseManager } from './WarehouseManager';
export { default as SupermarketWarehouse } from './SupermarketWarehouse';
export { default as KitchenWIPManager } from './KitchenWIPManager';

// 5. Nhóm Cảnh báo, Giám sát, Quy tắc an toàn & Báo cáo
export { default as ExpiryWarningManager } from './ExpiryWarningManager';
export { default as StorageMonitor } from './StorageMonitor';
export { default as InventoryReport } from './InventoryReport';
export { default as KitchenCostReport } from './KitchenCostReport';
export { default as YieldRateManager } from './YieldRateManager';
export { default as DebtReconciliation } from './DebtReconciliation';