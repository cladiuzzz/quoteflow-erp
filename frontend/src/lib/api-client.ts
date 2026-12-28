import type {
  CreateQuotePayload,
  CreateStockMovementPayload,
  DashboardSummary,
  DataSourceMode,
  ProductInventory,
  Quote,
  QuoteStatus,
  StockMovement,
  Warehouse,
} from "@/types/erp";
import {
  demoCreateQuote,
  demoGetDashboardSummary,
  demoListMovements,
  demoListProducts,
  demoListQuotes,
  demoListWarehouses,
  demoRegisterMovement,
  demoUpdateQuoteStatus,
} from "./demo-store";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

const MODE_CHANGE_EVENT = "quoteflow:mode-change";
let currentMode: DataSourceMode = "demo";
let preferDemoMode = false;

function notifyMode(mode: DataSourceMode) {
  if (currentMode !== mode) {
    currentMode = mode;
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<DataSourceMode>(MODE_CHANGE_EVENT, { detail: mode })
      );
    }
  }
}

export function getCurrentMode(): DataSourceMode {
  return currentMode;
}

export function setPreferDemoMode(value: boolean) {
  preferDemoMode = value;
  if (value) {
    notifyMode("demo");
  }
}

export function subscribeToModeChanges(
  callback: (mode: DataSourceMode) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<DataSourceMode>;
    callback(custom.detail);
  };
  window.addEventListener(MODE_CHANGE_EVENT, handler);
  return () => window.removeEventListener(MODE_CHANGE_EVENT, handler);
}

async function fetchApiJson<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  if (preferDemoMode) {
    throw new Error("DEMO_FORCED");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2200);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errorBody = await res.json().catch(() => null);
      const message =
        errorBody?.detail || errorBody?.message || `Error HTTP ${res.status}`;
      const apiError = new Error(message) as Error & { isApiBusinessError?: boolean };
      apiError.isApiBusinessError = res.status >= 400 && res.status < 500;
      throw apiError;
    }

    notifyMode("api");
    return (await res.json()) as T;
  } catch (err) {
    clearTimeout(timeout);
    const maybeErr = err as Error & { isApiBusinessError?: boolean };
    if (maybeErr?.isApiBusinessError) {
      notifyMode("api");
      throw err;
    }
    notifyMode("demo");
    throw err;
  }
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  try {
    return await fetchApiJson<DashboardSummary>("/dashboard/summary");
  } catch {
    return demoGetDashboardSummary();
  }
}

export async function fetchWarehouses(): Promise<Warehouse[]> {
  try {
    return await fetchApiJson<Warehouse[]>("/warehouses");
  } catch {
    return demoListWarehouses();
  }
}

export async function fetchProducts(params?: {
  warehouseId?: number;
  category?: string;
  search?: string;
}): Promise<ProductInventory[]> {
  const qs = new URLSearchParams();
  if (params?.warehouseId) qs.set("warehouseId", String(params.warehouseId));
  if (params?.category) qs.set("category", params.category);
  if (params?.search) qs.set("search", params.search);
  const query = qs.toString() ? `?${qs.toString()}` : "";

  try {
    return await fetchApiJson<ProductInventory[]>(`/inventory/products${query}`);
  } catch {
    return demoListProducts(params);
  }
}

export async function fetchMovements(params?: {
  warehouseId?: number;
  productId?: number;
}): Promise<StockMovement[]> {
  const qs = new URLSearchParams();
  if (params?.warehouseId) qs.set("warehouseId", String(params.warehouseId));
  if (params?.productId) qs.set("productId", String(params.productId));
  const query = qs.toString() ? `?${qs.toString()}` : "";

  try {
    return await fetchApiJson<StockMovement[]>(`/inventory/movements${query}`);
  } catch {
    return demoListMovements(params);
  }
}

export async function createStockMovement(
  payload: CreateStockMovementPayload
): Promise<StockMovement> {
  try {
    return await fetchApiJson<StockMovement>("/inventory/movements", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const maybeErr = err as Error & { isApiBusinessError?: boolean };
    if (maybeErr?.isApiBusinessError) {
      throw err;
    }
    return demoRegisterMovement(payload);
  }
}

export async function fetchQuotes(): Promise<Quote[]> {
  try {
    return await fetchApiJson<Quote[]>("/quotes");
  } catch {
    return demoListQuotes();
  }
}

export async function createQuote(payload: CreateQuotePayload): Promise<Quote> {
  try {
    return await fetchApiJson<Quote>("/quotes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    const maybeErr = err as Error & { isApiBusinessError?: boolean };
    if (maybeErr?.isApiBusinessError) {
      throw err;
    }
    return demoCreateQuote(payload);
  }
}

export async function updateQuoteStatus(
  id: number,
  status: QuoteStatus
): Promise<Quote> {
  try {
    return await fetchApiJson<Quote>(`/quotes/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    const maybeErr = err as Error & { isApiBusinessError?: boolean };
    if (maybeErr?.isApiBusinessError) {
      throw err;
    }
    return demoUpdateQuoteStatus(id, status);
  }
}
