"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Filter,
  History,
  Plus,
  Search,
} from "lucide-react";
import {
  fetchMovements,
  fetchProducts,
  fetchWarehouses,
} from "@/lib/api-client";
import {
  formatCurrency,
  formatDateTimeShort,
  formatInteger,
  formatPercent,
} from "@/lib/formatters";
import {
  MovementTypeBadge,
  StockStatusBadge,
} from "@/components/StatusBadge";
import { KardexMovementModal } from "@/components/KardexMovementModal";
import type {
  ProductInventory,
  StockMovement,
  StockStatus,
  Warehouse,
} from "@/types/erp";

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState<"catalog" | "kardex">("catalog");
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<ProductInventory[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [kardexProductId, setKardexProductId] = useState<number | undefined>(
    undefined
  );

  // Modal state
  const [modalState, setModalState] = useState<{
    open: boolean;
    productId?: number;
    type: "IN" | "OUT" | "TRANSFER";
  }>({ open: false, type: "IN" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const whId =
        selectedWarehouseId === "all" ? undefined : Number(selectedWarehouseId);
      const [whs, prods, moves] = await Promise.all([
        fetchWarehouses(),
        fetchProducts({ warehouseId: whId }),
        fetchMovements({ warehouseId: whId, productId: kardexProductId }),
      ]);
      setWarehouses(whs);
      setProducts(prods);
      setMovements(moves);
    } finally {
      setLoading(false);
    }
  }, [selectedWarehouseId, kardexProductId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categories = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.category))).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      const matchCategory =
        selectedCategory === "all" || p.category === selectedCategory;
      const matchStatus =
        selectedStatus === "all" || p.stockStatus === (selectedStatus as StockStatus);
      return matchSearch && matchCategory && matchStatus;
    });
  }, [products, search, selectedCategory, selectedStatus]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return movements;
    return movements.filter(
      (m) =>
        m.referenceCode.toLowerCase().includes(q) ||
        m.productSku.toLowerCase().includes(q) ||
        m.productName.toLowerCase().includes(q) ||
        m.reason.toLowerCase().includes(q)
    );
  }, [movements, search]);

  const stats = useMemo(() => {
    const totalUnits = filteredProducts.reduce((a, p) => a + p.totalStock, 0);
    const totalValuation = filteredProducts.reduce(
      (a, p) => a + p.totalStock * p.costPrice,
      0
    );
    const critical = filteredProducts.filter(
      (p) => p.stockStatus === "CRITICAL" || p.stockStatus === "OUT_OF_STOCK"
    ).length;
    return { totalUnits, totalValuation, critical };
  }, [filteredProducts]);

  return (
    <div className="space-y-6">
      {/* Top Tabs & Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setActiveTab("catalog");
              setKardexProductId(undefined);
            }}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === "catalog"
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-[#475569] hover:text-[#0F172A] dark:text-slate-300"
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            Stock Multi-Almacén ({filteredProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("kardex")}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === "kardex"
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-[#475569] hover:text-[#0F172A] dark:text-slate-300"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Historial Kardex ({filteredMovements.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setModalState({ open: true, type: "IN" })}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#1D4ED8]"
          >
            <Plus className="h-3.5 w-3.5" />
            Registrar Entrada / Salida
          </button>
        </div>
      </div>

      {/* Filters & Live Scope Summary */}
      <div className="erp-card p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === "catalog"
                  ? "Buscar por SKU, nombre o categoría..."
                  : "Buscar por código doc., SKU o glosa..."
              }
              className="erp-input pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="erp-input"
              aria-label="Filtrar por almacén"
            >
              <option value="all">Todos los almacenes</option>
              {warehouses.map((w) => (
                <option key={w.id} value={String(w.id)}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>

          {activeTab === "catalog" ? (
            <>
              <div className="md:col-span-3">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="erp-input"
                  aria-label="Filtrar por categoría"
                >
                  <option value="all">Todas las categorías</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="erp-input"
                  aria-label="Filtrar por estado"
                >
                  <option value="all">Todos los estados</option>
                  <option value="OPTIMAL">Óptimo</option>
                  <option value="LOW">Stock Bajo</option>
                  <option value="CRITICAL">Crítico</option>
                  <option value="OUT_OF_STOCK">Agotado</option>
                </select>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between md:col-span-5">
              {kardexProductId ? (
                <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs text-[#2563EB]">
                  <Filter className="h-3.5 w-3.5" />
                  <span>
                    Filtrado por producto:{" "}
                    <strong>
                      {products.find((p) => p.id === kardexProductId)?.sku}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setKardexProductId(undefined)}
                    className="ml-1 underline"
                  >
                    Quitar
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[#475569] dark:text-slate-400">
                  Mostrando trazabilidad consolidada de entradas, salidas y transferencias.
                </span>
              )}
            </div>
          )}
        </div>

        {activeTab === "catalog" && (
          <div className="mt-3.5 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-[#E2E8F0] pt-3 text-xs text-[#475569] dark:border-slate-800 dark:text-slate-400">
            <div>
              Valorización filtrada:{" "}
              <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                {formatCurrency(stats.totalValuation)}
              </span>
            </div>
            <div>
              Existencias:{" "}
              <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                {formatInteger(stats.totalUnits)} UND
              </span>
            </div>
            <div>
              En nivel crítico:{" "}
              <span className="font-mono font-semibold tabular-nums text-[#DC2626]">
                {stats.critical} SKUs
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Main Data Table */}
      {activeTab === "catalog" ? (
        <div className="erp-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">SKU / Producto</th>
                  <th className="px-3 py-3.5">Categoría</th>
                  <th className="px-3 py-3.5 text-right">Costo</th>
                  <th className="px-3 py-3.5 text-right">P. Venta</th>
                  <th className="px-3 py-3.5 text-right">Margen</th>
                  <th className="px-3 py-3.5">Desglose Almacenes</th>
                  <th className="px-3 py-3.5 text-right">Stock / Mín.</th>
                  <th className="px-3 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Movimientos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-[#475569]">
                      Cargando inventario multi-almacén...
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-[#475569]">
                      No se encontraron productos con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => (
                    <tr
                      key={p.id}
                      className="transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-mono text-[11px] font-semibold tabular-nums text-[#2563EB]">
                          {p.sku}
                        </div>
                        <div className="max-w-[260px] font-medium text-[#0F172A] dark:text-slate-100">
                          {p.name}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="inline-flex rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#475569] dark:text-slate-300">
                        {formatCurrency(p.costPrice)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                        {formatCurrency(p.salePrice)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono font-medium tabular-nums text-[#059669]">
                        {formatPercent(p.marginPercent)}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {p.warehouseStocks.map((ws) => (
                            <span
                              key={ws.warehouseId}
                              className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                              title={ws.warehouseName}
                            >
                              <span className="text-slate-400">
                                {ws.warehouseCode.replace("ALM-", "")}:
                              </span>
                              <strong className="text-[#0F172A] dark:text-white">
                                {ws.quantity}
                              </strong>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                          {p.totalStock}
                        </span>
                        <span className="text-slate-400"> / {p.minStock}</span>
                      </td>
                      <td className="px-3 py-3.5">
                        <StockStatusBadge status={p.stockStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                open: true,
                                productId: p.id,
                                type: "IN",
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-[#059669] transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50"
                            title="Registrar entrada"
                          >
                            <ArrowDownLeft className="h-3 w-3" />
                            Ent.
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({
                                open: true,
                                productId: p.id,
                                type: "OUT",
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#475569] transition hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            title="Registrar salida"
                          >
                            <ArrowUpRight className="h-3 w-3" />
                            Sal.
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setKardexProductId(p.id);
                              setActiveTab("kardex");
                            }}
                            className="rounded-md border border-[#E2E8F0] bg-white p-1 text-slate-400 transition hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900"
                            title="Ver Kardex de este SKU"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="erp-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Fecha / Ref.</th>
                  <th className="px-3 py-3.5">Tipo</th>
                  <th className="px-3 py-3.5">Producto</th>
                  <th className="px-3 py-3.5">Almacén</th>
                  <th className="px-3 py-3.5 text-right">Cant.</th>
                  <th className="px-3 py-3.5 text-right">Saldo Ant. → Nuevo</th>
                  <th className="px-3 py-3.5 text-right">Valorizado</th>
                  <th className="px-5 py-3.5">Motivo / Responsable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {filteredMovements.map((m) => (
                  <tr
                    key={m.id}
                    className="transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-[11px] font-semibold tabular-nums text-[#0F172A] dark:text-white">
                        {m.referenceCode}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatDateTimeShort(m.createdAt)}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <MovementTypeBadge type={m.type} />
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="font-mono text-[11px] font-semibold text-[#2563EB]">
                        {m.productSku}
                      </div>
                      <div className="max-w-[220px] truncate font-medium text-[#0F172A] dark:text-slate-100">
                        {m.productName}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-[#475569] dark:text-slate-300">
                      <div>{m.warehouseName}</div>
                      {m.targetWarehouseName && (
                        <div className="text-[11px] text-slate-400">
                          {m.type === "TRANSFER_OUT" ? "→ " : "← "}
                          {m.targetWarehouseName}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                      {m.type === "OUT" || m.type === "TRANSFER_OUT" ? "-" : "+"}
                      {m.quantity}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#475569] dark:text-slate-300">
                      {m.previousStock} →{" "}
                      <strong className="text-[#0F172A] dark:text-white">
                        {m.resultingStock}
                      </strong>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#0F172A] dark:text-slate-200">
                      {formatCurrency(m.unitCost * m.quantity)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="max-w-[260px] truncate text-[#0F172A] dark:text-slate-200">
                        {m.reason}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Por: {m.performedBy}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <KardexMovementModal
        open={modalState.open}
        onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        onSuccess={loadData}
        products={products}
        warehouses={warehouses}
        defaultProductId={modalState.productId}
        defaultType={modalState.type}
      />
    </div>
  );
}
