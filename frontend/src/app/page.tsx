"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Download,
  FileText,
  Package,
  Plus,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  fetchDashboardSummary,
  fetchProducts,
  fetchQuotes,
  fetchWarehouses,
} from "@/lib/api-client";
import {
  formatCurrency,
  formatDateShort,
  formatInteger,
  formatPercent,
} from "@/lib/formatters";
import { downloadQuotePdf } from "@/lib/pdf-generator";
import { MovementsChart } from "@/components/MovementsChart";
import { QuoteStatusBadge, StockStatusBadge } from "@/components/StatusBadge";
import { KardexMovementModal } from "@/components/KardexMovementModal";
import type {
  DashboardSummary,
  ProductInventory,
  Quote,
  Warehouse,
} from "@/types/erp";

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [products, setProducts] = useState<ProductInventory[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [restockModal, setRestockModal] = useState<{
    open: boolean;
    productId?: number;
  }>({ open: false });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sum, qts, prods, whs] = await Promise.all([
        fetchDashboardSummary(),
        fetchQuotes(),
        fetchProducts(),
        fetchWarehouses(),
      ]);
      setSummary(sum);
      setQuotes(qts.slice(0, 5));
      setProducts(prods);
      setWarehouses(whs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading || !summary) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="erp-card h-32 animate-pulse p-5" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="erp-card h-80 animate-pulse lg:col-span-2" />
          <div className="erp-card h-80 animate-pulse" />
        </div>
      </div>
    );
  }

  const totalWarehouseCost = summary.warehouseValuations.reduce(
    (acc, w) => acc + w.valueAtCost,
    0
  );

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
          <span className="font-medium text-[#0F172A] dark:text-slate-200">
            {summary.totalSkus} SKUs activos
          </span>
          <span>•</span>
          <span className="font-mono tabular-nums">
            {formatInteger(summary.totalUnitsInStock)} unidades en{" "}
            {summary.warehouseValuations.length} almacenes
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setRestockModal({ open: true })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-sm transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-[#2563EB]" />
            Registrar Kardex
          </button>
          <Link
            href="/cotizaciones"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#1D4ED8]"
          >
            <FileText className="h-3.5 w-3.5" />
            Nueva Cotización
          </Link>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Inventory Value */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569] dark:text-slate-400">
              Valor de Inventario
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#0F172A] dark:text-white">
            {formatCurrency(summary.inventoryValueAtCost)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-[#475569] dark:text-slate-400">
              Valor comercial venta
            </span>
            <span className="font-mono font-medium tabular-nums text-[#059669]">
              {formatCurrency(summary.inventoryValueAtSale)}
            </span>
          </div>
        </div>

        {/* KPI 2: Critical Stock */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569] dark:text-slate-400">
              Stock Crítico
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#0F172A] dark:text-white">
              {summary.criticalStockCount}
            </p>
            <span className="text-xs font-medium text-[#DC2626]">
              SKUs bajo mínimo
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-[#475569] dark:text-slate-400">
              En nivel preventivo
            </span>
            <span className="font-mono font-medium tabular-nums text-[#D97706]">
              {summary.lowStockCount} en alerta baja
            </span>
          </div>
        </div>

        {/* KPI 3: Monthly Quotes */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569] dark:text-slate-400">
              Cotizaciones del Mes
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#2563EB] dark:bg-indigo-950/60 dark:text-indigo-400">
              <FileText className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#0F172A] dark:text-white">
            {formatCurrency(summary.monthlyQuotesTotal)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-[#475569] dark:text-slate-400">
              Emitidas últimos 30 días
            </span>
            <span className="font-mono font-medium tabular-nums text-[#2563EB]">
              {summary.monthlyQuotesCount} propuestas
            </span>
          </div>
        </div>

        {/* KPI 4: Average Margin */}
        <div className="erp-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569] dark:text-slate-400">
              Margen Promedio
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#059669] dark:bg-emerald-950/60 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#0F172A] dark:text-white">
            {formatPercent(summary.averageMarginPercent)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-[#475569] dark:text-slate-400">
              Meta corporativa B2B
            </span>
            <span className="font-mono font-medium tabular-nums text-[#059669]">
              ≥ 25.0% óptimo
            </span>
          </div>
        </div>
      </section>

      {/* Main Analytics Row: Movements Chart + Warehouse Valuation */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Chart Card */}
        <div className="erp-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Movimientos de Inventario (Kardex 6 Meses)
              </h2>
              <p className="text-xs text-[#475569] dark:text-slate-400">
                Volumen mensual de unidades ingresadas, despachadas y transferidas
              </p>
            </div>
            <Link
              href="/inventario"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
            >
              Ver Kardex
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <MovementsChart data={summary.movementSeries} />
        </div>

        {/* Warehouse Distribution Card */}
        <div className="erp-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Distribución por Almacén
                </h2>
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  Valorización al costo y participación
                </p>
              </div>
              <Building2 className="h-4 w-4 text-slate-400" />
            </div>

            <div className="mt-5 space-y-4">
              {summary.warehouseValuations.map((wh) => {
                const share =
                  totalWarehouseCost > 0
                    ? (wh.valueAtCost / totalWarehouseCost) * 100
                    : 0;
                return (
                  <div key={wh.warehouseId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] font-semibold text-[#2563EB]">
                          {wh.warehouseCode}
                        </span>
                        <span className="ml-2 truncate font-medium text-[#0F172A] dark:text-slate-200">
                          {wh.warehouseName}
                        </span>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                        {formatCurrency(wh.valueAtCost)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                        style={{ width: `${Math.max(4, share)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-slate-400">
                      <span className="font-mono tabular-nums">
                        {formatInteger(wh.totalUnits)} unidades
                      </span>
                      <span className="font-mono tabular-nums">
                        {share.toFixed(1)}% del total
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between">
              <span className="text-[#475569] dark:text-slate-400">
                Stock total multi-almacén
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                {formatInteger(summary.totalUnitsInStock)} UND
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Restock Alerts + Recent Quotes */}
      <section className="grid gap-6 xl:grid-cols-2">
        {/* Restock Alerts Table */}
        <div className="erp-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Alertas de Reposición Prioritaria
              </h2>
              <p className="text-xs text-[#475569] dark:text-slate-400">
                Productos por debajo o próximos a su punto de reorden
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 font-mono text-xs font-medium text-[#DC2626] dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
              {summary.restockAlerts.length} alertas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Producto / SKU</th>
                  <th className="px-3 py-3 text-right">Stock</th>
                  <th className="px-3 py-3 text-right">Mínimo</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {summary.restockAlerts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-8 text-center text-[#475569] dark:text-slate-400"
                    >
                      <Package className="mx-auto mb-2 h-6 w-6 text-[#059669]" />
                      Todo el inventario se encuentra en niveles óptimos.
                    </td>
                  </tr>
                ) : (
                  summary.restockAlerts.map((alert) => (
                    <tr
                      key={alert.productId}
                      className="transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
                    >
                      <td className="px-5 py-3">
                        <div className="font-mono text-[11px] font-semibold text-[#2563EB]">
                          {alert.sku}
                        </div>
                        <div className="max-w-[240px] truncate font-medium text-[#0F172A] dark:text-slate-100">
                          {alert.productName}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                        {alert.currentStock}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-[#475569] dark:text-slate-400">
                        {alert.minStock}
                      </td>
                      <td className="px-3 py-3">
                        <StockStatusBadge status={alert.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setRestockModal({
                              open: true,
                              productId: alert.productId,
                            })
                          }
                          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#2563EB] transition hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-blue-950/50"
                        >
                          + Reponer
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Quotes Card */}
        <div className="erp-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                Cotizaciones Recientes
              </h2>
              <p className="text-xs text-[#475569] dark:text-slate-400">
                Propuestas comerciales con control de margen bruto e IGV 18%
              </p>
            </div>
            <Link
              href="/cotizaciones"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
            >
              Ver todas
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Código / Cliente</th>
                  <th className="px-3 py-3 text-right">Total inc. IGV</th>
                  <th className="px-3 py-3 text-right">Margen</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {quotes.map((quote) => (
                  <tr
                    key={quote.id}
                    className="transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-[#2563EB]">
                          {quote.quoteCode}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDateShort(quote.createdAt)}
                        </span>
                      </div>
                      <div className="max-w-[210px] truncate font-medium text-[#0F172A] dark:text-slate-100">
                        {quote.customerName}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                      {formatCurrency(quote.totalAmount, quote.currency)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-medium tabular-nums text-[#059669]">
                      {formatPercent(quote.grossMarginPercent)}
                    </td>
                    <td className="px-3 py-3">
                      <QuoteStatusBadge status={quote.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => downloadQuotePdf(quote)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] transition hover:border-blue-300 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        title="Descargar PDF con código QR"
                      >
                        <Download className="h-3 w-3" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <KardexMovementModal
        open={restockModal.open}
        onClose={() => setRestockModal({ open: false })}
        onSuccess={loadData}
        products={products}
        warehouses={warehouses}
        defaultProductId={restockModal.productId}
        defaultType="IN"
      />
    </div>
  );
}
