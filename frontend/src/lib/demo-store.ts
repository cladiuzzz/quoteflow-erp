import type {
  CreateQuotePayload,
  CreateStockMovementPayload,
  DashboardSummary,
  MovementSeriesPoint,
  ProductInventory,
  Quote,
  QuoteStatus,
  RestockAlert,
  StockMovement,
  Warehouse,
} from "@/types/erp";
import {
  buildInitialMovements,
  buildInitialQuotes,
  INITIAL_RAW_PRODUCTS,
  INITIAL_WAREHOUSES,
  rawToProductInventory,
  type RawProductSeed,
} from "./demo-data";
import { round2 } from "./formatters";

const STORAGE_KEY = "quoteflow_erp_demo_state_v1";

interface DemoState {
  warehouses: Warehouse[];
  products: RawProductSeed[];
  movements: StockMovement[];
  quotes: Quote[];
}

function createInitialState(): DemoState {
  return {
    warehouses: INITIAL_WAREHOUSES.map((w) => ({ ...w })),
    products: INITIAL_RAW_PRODUCTS.map((p) => ({
      ...p,
      balances: { ...p.balances },
    })),
    movements: buildInitialMovements(),
    quotes: buildInitialQuotes(),
  };
}

function loadState(): DemoState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as DemoState;
  } catch {
    return createInitialState();
  }
}

function saveState(state: DemoState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetDemoState(): void {
  const initial = createInitialState();
  saveState(initial);
}

export function demoListWarehouses(): Warehouse[] {
  return loadState().warehouses;
}

export function demoListProducts(params?: {
  warehouseId?: number;
  category?: string;
  search?: string;
}): ProductInventory[] {
  const state = loadState();
  const search = params?.search?.trim().toLowerCase() ?? "";
  const category = params?.category?.trim().toLowerCase() ?? "";

  return state.products
    .filter((p) => !category || p.category.toLowerCase() === category)
    .filter(
      (p) =>
        !search ||
        p.sku.toLowerCase().includes(search) ||
        p.name.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search)
    )
    .map((p) => rawToProductInventory(p, state.warehouses, params?.warehouseId));
}

export function demoListMovements(params?: {
  warehouseId?: number;
  productId?: number;
}): StockMovement[] {
  const state = loadState();
  return state.movements
    .filter((m) => !params?.warehouseId || m.warehouseId === params.warehouseId)
    .filter((m) => !params?.productId || m.productId === params.productId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function demoRegisterMovement(
  payload: CreateStockMovementPayload
): StockMovement {
  const state = loadState();
  const product = state.products.find((p) => p.id === payload.productId);
  if (!product) {
    throw new Error("Producto no encontrado");
  }
  const warehouse = state.warehouses.find((w) => w.id === payload.warehouseId);
  if (!warehouse) {
    throw new Error("Almacén origen no encontrado");
  }

  const prevStock = product.balances[warehouse.id] ?? 0;
  const nextId =
    state.movements.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  const year = new Date().getFullYear();
  const prefix =
    payload.movementType === "IN"
      ? "OC"
      : payload.movementType === "OUT"
        ? "GD"
        : payload.movementType === "TRANSFER"
          ? "TR"
          : "AJ";
  const refCode =
    payload.referenceCode?.trim().toUpperCase() ||
    `${prefix}-${year}-${String(Math.floor(1000 + Math.random() * 9000))}`;
  const unitCost = payload.unitCost ?? product.costPrice;
  const performedBy = payload.performedBy?.trim() || "Operador Demo";
  const nowIso = new Date().toISOString();

  if (payload.movementType === "TRANSFER") {
    if (!payload.targetWarehouseId) {
      throw new Error("Selecciona un almacén destino para la transferencia.");
    }
    if (payload.targetWarehouseId === warehouse.id) {
      throw new Error("El almacén origen y destino deben ser distintos.");
    }
    if (prevStock < payload.quantity) {
      throw new Error(
        `Stock insuficiente en ${warehouse.name}. Disponible: ${prevStock}`
      );
    }
    const target = state.warehouses.find((w) => w.id === payload.targetWarehouseId);
    if (!target) {
      throw new Error("Almacén destino no encontrado");
    }

    const newSourceStock = prevStock - payload.quantity;
    product.balances[warehouse.id] = newSourceStock;

    const prevTargetStock = product.balances[target.id] ?? 0;
    const newTargetStock = prevTargetStock + payload.quantity;
    product.balances[target.id] = newTargetStock;

    const outMove: StockMovement = {
      id: nextId,
      referenceCode: refCode,
      productId: product.id,
      productSku: product.sku,
      productName: product.name,
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      targetWarehouseId: target.id,
      targetWarehouseName: target.name,
      type: "TRANSFER_OUT",
      quantity: payload.quantity,
      unitCost,
      previousStock: prevStock,
      resultingStock: newSourceStock,
      reason: payload.reason.trim(),
      performedBy,
      createdAt: nowIso,
    };

    const inMove: StockMovement = {
      id: nextId + 1,
      referenceCode: refCode,
      productId: product.id,
      productSku: product.sku,
      productName: product.name,
      warehouseId: target.id,
      warehouseName: target.name,
      targetWarehouseId: warehouse.id,
      targetWarehouseName: warehouse.name,
      type: "TRANSFER_IN",
      quantity: payload.quantity,
      unitCost,
      previousStock: prevTargetStock,
      resultingStock: newTargetStock,
      reason: `Recepción desde ${warehouse.name} — ${payload.reason.trim()}`,
      performedBy,
      createdAt: nowIso,
    };

    state.movements = [inMove, outMove, ...state.movements];
    saveState(state);
    return outMove;
  }

  let resultingStock = prevStock;
  if (payload.movementType === "IN") {
    resultingStock = prevStock + payload.quantity;
  } else if (payload.movementType === "OUT") {
    if (prevStock < payload.quantity) {
      throw new Error(
        `Stock insuficiente en ${warehouse.name}. Disponible: ${prevStock}`
      );
    }
    resultingStock = prevStock - payload.quantity;
  } else {
    resultingStock = payload.quantity;
  }

  product.balances[warehouse.id] = resultingStock;

  const movement: StockMovement = {
    id: nextId,
    referenceCode: refCode,
    productId: product.id,
    productSku: product.sku,
    productName: product.name,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    type: payload.movementType,
    quantity: payload.quantity,
    unitCost,
    previousStock: prevStock,
    resultingStock,
    reason: payload.reason.trim(),
    performedBy,
    createdAt: nowIso,
  };

  state.movements = [movement, ...state.movements];
  saveState(state);
  return movement;
}

export function demoListQuotes(): Quote[] {
  const state = loadState();
  return [...state.quotes].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function demoCreateQuote(payload: CreateQuotePayload): Quote {
  const state = loadState();
  const warehouse = state.warehouses.find((w) => w.id === payload.warehouseId);
  if (!warehouse) {
    throw new Error("Almacén no encontrado");
  }

  const nextId = state.quotes.reduce((max, q) => Math.max(max, q.id), 0) + 1;
  const quoteCode = `COT-${new Date().getFullYear()}-${String(40 + nextId).padStart(4, "0")}`;

  let subtotal = 0;
  let totalCost = 0;

  const items = payload.items.map((itemReq, idx) => {
    const product = state.products.find((p) => p.id === itemReq.productId);
    if (!product) {
      throw new Error(`Producto #${itemReq.productId} no encontrado`);
    }
    const rawLine = itemReq.unitPrice * itemReq.quantity;
    const lineSubtotal = round2(rawLine * (1 - itemReq.discountPercent / 100));
    const lineCost = round2(product.costPrice * itemReq.quantity);
    const lineMargin = round2(lineSubtotal - lineCost);

    subtotal = round2(subtotal + lineSubtotal);
    totalCost = round2(totalCost + lineCost);

    return {
      id: Date.now() + idx,
      productId: product.id,
      productSku: product.sku,
      productName: product.name,
      quantity: itemReq.quantity,
      unitCost: product.costPrice,
      unitPrice: round2(itemReq.unitPrice),
      discountPercent: round2(itemReq.discountPercent),
      lineSubtotal,
      lineCost,
      lineMargin,
    };
  });

  const discountPercent = round2(payload.discountPercent || 0);
  const discountAmount = round2((subtotal * discountPercent) / 100);
  const netBase = round2(subtotal - discountAmount);
  const igvRate = 0.18;
  const igvAmount = round2(netBase * igvRate);
  const totalAmount = round2(netBase + igvAmount);
  const grossMarginAmount = round2(netBase - totalCost);
  const grossMarginPercent =
    netBase > 0 ? round2((grossMarginAmount / netBase) * 100) : 0;

  const quote: Quote = {
    id: nextId,
    quoteCode,
    customerName: payload.customerName.trim(),
    customerRuc: payload.customerRuc.trim(),
    customerEmail: payload.customerEmail?.trim() || null,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    currency: "PEN",
    subtotal,
    discountPercent,
    discountAmount,
    igvRate,
    igvAmount,
    totalAmount,
    totalCost,
    grossMarginAmount,
    grossMarginPercent,
    status: "SENT",
    validUntil: payload.validUntil,
    notes: payload.notes?.trim() || null,
    items,
    createdAt: new Date().toISOString(),
  };

  state.quotes = [quote, ...state.quotes];
  saveState(state);
  return quote;
}

export function demoUpdateQuoteStatus(id: number, status: QuoteStatus): Quote {
  const state = loadState();
  const target = state.quotes.find((q) => q.id === id);
  if (!target) {
    throw new Error("Cotización no encontrada");
  }
  target.status = status;
  saveState(state);
  return target;
}

export function demoGetDashboardSummary(): DashboardSummary {
  const state = loadState();
  const products = state.products.map((p) =>
    rawToProductInventory(p, state.warehouses)
  );

  let inventoryValueAtCost = 0;
  let inventoryValueAtSale = 0;
  let totalUnitsInStock = 0;
  let criticalStockCount = 0;
  let lowStockCount = 0;
  const restockAlerts: RestockAlert[] = [];

  for (const p of products) {
    inventoryValueAtCost = round2(
      inventoryValueAtCost + p.costPrice * p.totalStock
    );
    inventoryValueAtSale = round2(
      inventoryValueAtSale + p.salePrice * p.totalStock
    );
    totalUnitsInStock += p.totalStock;

    if (p.stockStatus === "CRITICAL" || p.stockStatus === "OUT_OF_STOCK") {
      criticalStockCount++;
      restockAlerts.push({
        productId: p.id,
        sku: p.sku,
        productName: p.name,
        category: p.category,
        currentStock: p.totalStock,
        minStock: p.minStock,
        deficit: Math.max(0, p.minStock - p.totalStock),
        status: p.stockStatus,
      });
    } else if (p.stockStatus === "LOW") {
      lowStockCount++;
      restockAlerts.push({
        productId: p.id,
        sku: p.sku,
        productName: p.name,
        category: p.category,
        currentStock: p.totalStock,
        minStock: p.minStock,
        deficit: Math.max(0, Math.ceil(p.minStock * 1.5) - p.totalStock),
        status: p.stockStatus,
      });
    }
  }

  restockAlerts.sort((a, b) => b.deficit - a.deficit);

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const monthlyQuotes = state.quotes.filter(
    (q) => new Date(q.createdAt).getTime() >= thirtyDaysAgo
  );
  const monthlyQuotesTotal = round2(
    monthlyQuotes.reduce((acc, q) => acc + q.totalAmount, 0)
  );

  const averageMarginPercent =
    state.quotes.length > 0
      ? round2(
          state.quotes.reduce((acc, q) => acc + q.grossMarginPercent, 0) /
            state.quotes.length
        )
      : 0;

  // Build 6-month movement series
  const now = new Date();
  const buckets = new Map<string, MovementSeriesPoint>();
  const monthFormatter = new Intl.DateTimeFormat("es-PE", {
    month: "short",
    year: "2-digit",
  });

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const rawLabel = monthFormatter.format(d);
    const period = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
    buckets.set(key, { period, entries: 0, exits: 0, transfers: 0 });
  }

  for (const m of state.movements) {
    const d = new Date(m.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.get(key);
    if (bucket) {
      if (m.type === "IN" || m.type === "ADJUSTMENT") {
        bucket.entries += m.quantity;
      } else if (m.type === "OUT") {
        bucket.exits += m.quantity;
      } else {
        bucket.transfers += m.quantity;
      }
    }
  }

  const warehouseValuations = state.warehouses.map((w) => {
    let units = 0;
    let cost = 0;
    for (const rawProd of state.products) {
      const q = rawProd.balances[w.id] ?? 0;
      units += q;
      cost += q * rawProd.costPrice;
    }
    return {
      warehouseId: w.id,
      warehouseCode: w.code,
      warehouseName: w.name,
      totalUnits: units,
      valueAtCost: round2(cost),
    };
  });

  return {
    inventoryValueAtCost,
    inventoryValueAtSale,
    totalSkus: products.length,
    totalUnitsInStock,
    criticalStockCount,
    lowStockCount,
    monthlyQuotesCount: monthlyQuotes.length,
    monthlyQuotesTotal,
    averageMarginPercent,
    restockAlerts,
    movementSeries: Array.from(buckets.values()),
    warehouseValuations,
  };
}
