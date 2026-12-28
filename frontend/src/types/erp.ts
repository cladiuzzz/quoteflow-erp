export type StockStatus = "OPTIMAL" | "LOW" | "CRITICAL" | "OUT_OF_STOCK";

export type MovementType =
  | "IN"
  | "OUT"
  | "TRANSFER_IN"
  | "TRANSFER_OUT"
  | "ADJUSTMENT";

export type QuoteStatus = "DRAFT" | "SENT" | "APPROVED" | "REJECTED" | "EXPIRED";

export interface Warehouse {
  id: number;
  code: string;
  name: string;
  city: string;
  address: string;
  managerName: string;
  active: boolean;
}

export interface WarehouseStock {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  quantity: number;
}

export interface ProductInventory {
  id: number;
  sku: string;
  name: string;
  description: string;
  category: string;
  unit: string;
  costPrice: number;
  salePrice: number;
  marginPercent: number;
  minStock: number;
  totalStock: number;
  stockStatus: StockStatus;
  warehouseStocks: WarehouseStock[];
}

export interface StockMovement {
  id: number;
  referenceCode: string;
  productId: number;
  productSku: string;
  productName: string;
  warehouseId: number;
  warehouseName: string;
  targetWarehouseId?: number | null;
  targetWarehouseName?: string | null;
  type: MovementType;
  quantity: number;
  unitCost: number;
  previousStock: number;
  resultingStock: number;
  reason: string;
  performedBy: string;
  createdAt: string;
}

export interface CreateStockMovementPayload {
  productId: number;
  warehouseId: number;
  targetWarehouseId?: number | null;
  movementType: "IN" | "OUT" | "TRANSFER" | "ADJUSTMENT";
  quantity: number;
  unitCost?: number;
  referenceCode?: string;
  reason: string;
  performedBy?: string;
}

export interface QuoteItem {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  discountPercent: number;
  lineSubtotal: number;
  lineCost: number;
  lineMargin: number;
}

export interface Quote {
  id: number;
  quoteCode: string;
  customerName: string;
  customerRuc: string;
  customerEmail?: string | null;
  warehouseId: number;
  warehouseName: string;
  currency: string;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  igvRate: number;
  igvAmount: number;
  totalAmount: number;
  totalCost: number;
  grossMarginAmount: number;
  grossMarginPercent: number;
  status: QuoteStatus;
  validUntil: string;
  notes?: string | null;
  items: QuoteItem[];
  createdAt: string;
}

export interface CreateQuotePayload {
  customerName: string;
  customerRuc: string;
  customerEmail?: string;
  warehouseId: number;
  discountPercent: number;
  validUntil: string;
  notes?: string;
  items: Array<{
    productId: number;
    quantity: number;
    unitPrice: number;
    discountPercent: number;
  }>;
}

export interface RestockAlert {
  productId: number;
  sku: string;
  productName: string;
  category: string;
  currentStock: number;
  minStock: number;
  deficit: number;
  status: StockStatus;
}

export interface MovementSeriesPoint {
  period: string;
  entries: number;
  exits: number;
  transfers: number;
}

export interface WarehouseValuation {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  totalUnits: number;
  valueAtCost: number;
}

export interface DashboardSummary {
  inventoryValueAtCost: number;
  inventoryValueAtSale: number;
  totalSkus: number;
  totalUnitsInStock: number;
  criticalStockCount: number;
  lowStockCount: number;
  monthlyQuotesCount: number;
  monthlyQuotesTotal: number;
  averageMarginPercent: number;
  restockAlerts: RestockAlert[];
  movementSeries: MovementSeriesPoint[];
  warehouseValuations: WarehouseValuation[];
}

export type DataSourceMode = "api" | "demo";
