"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FilePlus2,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  createQuote,
  fetchProducts,
  fetchQuotes,
  fetchWarehouses,
  updateQuoteStatus,
} from "@/lib/api-client";
import {
  formatCurrency,
  formatDateShort,
  formatPercent,
  round2,
} from "@/lib/formatters";
import { downloadQuotePdf } from "@/lib/pdf-generator";
import { QuoteStatusBadge } from "@/components/StatusBadge";
import type {
  ProductInventory,
  Quote,
  QuoteStatus,
  Warehouse,
} from "@/types/erp";

interface DraftLine {
  key: string;
  productId: number;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
}

function defaultValidUntil(): string {
  const d = new Date();
  d.setDate(d.getDate() + 15);
  return d.toISOString().slice(0, 10);
}

export default function QuotesPage() {
  const [products, setProducts] = useState<ProductInventory[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  // Builder Form State
  const [customerName, setCustomerName] = useState("Corporación Ferreyros S.A.");
  const [customerRuc, setCustomerRuc] = useState("20100028698");
  const [customerEmail, setCustomerEmail] = useState("compras.ti@ferreyros.com.pe");
  const [warehouseId, setWarehouseId] = useState<number>(1);
  const [globalDiscount, setGlobalDiscount] = useState<number>(4);
  const [validUntil, setValidUntil] = useState<string>(defaultValidUntil);
  const [notes, setNotes] = useState(
    "Precios expresados en Soles (PEN). Tiempo de entrega: 48 horas hábiles. Garantía corporativa de 24 meses."
  );
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [selectedProductToAdd, setSelectedProductToAdd] = useState<number>(1);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, whs, qts] = await Promise.all([
        fetchProducts(),
        fetchWarehouses(),
        fetchQuotes(),
      ]);
      setProducts(prods);
      setWarehouses(whs);
      setQuotes(qts);

      if (whs.length > 0) {
        setWarehouseId((prev) => prev || whs[0].id);
      }
      if (prods.length >= 2) {
        setLines((prev) =>
          prev.length > 0
            ? prev
            : [
                {
                  key: "line-1",
                  productId: prods[0].id,
                  quantity: 3,
                  unitPrice: prods[0].salePrice,
                  discountPercent: 0,
                },
                {
                  key: "line-2",
                  productId: prods[2].id,
                  quantity: 8,
                  unitPrice: prods[2].salePrice,
                  discountPercent: 2,
                },
              ]
        );
        setSelectedProductToAdd(prods[3]?.id || prods[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const productMap = useMemo(() => {
    return new Map(products.map((p) => [p.id, p]));
  }, [products]);

  const handleAddLine = () => {
    const prod = productMap.get(selectedProductToAdd);
    if (!prod) return;

    const existing = lines.find((l) => l.productId === prod.id);
    if (existing) {
      setLines((prev) =>
        prev.map((l) =>
          l.productId === prod.id ? { ...l, quantity: l.quantity + 1 } : l
        )
      );
      return;
    }

    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${Math.random()}`,
        productId: prod.id,
        quantity: 1,
        unitPrice: prod.salePrice,
        discountPercent: 0,
      },
    ]);
  };

  const updateLine = (
    key: string,
    patch: Partial<Omit<DraftLine, "key">>
  ) => {
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...patch } : l))
    );
  };

  const removeLine = (key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  };

  // Real-time financial & margin calculations
  const financials = useMemo(() => {
    let subtotal = 0;
    let totalCost = 0;

    const computedLines = lines.map((line) => {
      const prod = productMap.get(line.productId);
      const cost = prod?.costPrice ?? 0;
      const lineSubtotal = round2(
        line.unitPrice * line.quantity * (1 - line.discountPercent / 100)
      );
      const lineCost = round2(cost * line.quantity);
      const lineMargin = round2(lineSubtotal - lineCost);
      const lineMarginPct =
        lineSubtotal > 0 ? round2((lineMargin / lineSubtotal) * 100) : 0;

      subtotal = round2(subtotal + lineSubtotal);
      totalCost = round2(totalCost + lineCost);

      return {
        ...line,
        product: prod,
        lineSubtotal,
        lineCost,
        lineMargin,
        lineMarginPct,
      };
    });

    const discountAmount = round2((subtotal * globalDiscount) / 100);
    const netBase = round2(subtotal - discountAmount);
    const igvAmount = round2(netBase * 0.18);
    const totalAmount = round2(netBase + igvAmount);
    const grossMarginAmount = round2(netBase - totalCost);
    const grossMarginPercent =
      netBase > 0 ? round2((grossMarginAmount / netBase) * 100) : 0;

    return {
      computedLines,
      subtotal,
      discountAmount,
      netBase,
      igvAmount,
      totalAmount,
      totalCost,
      grossMarginAmount,
      grossMarginPercent,
    };
  }, [lines, productMap, globalDiscount]);

  const buildPreviewQuote = (): Quote => {
    const wh = warehouses.find((w) => w.id === warehouseId);
    return {
      id: Date.now(),
      quoteCode: `COT-${new Date().getFullYear()}-${String(41 + quotes.length).padStart(4, "0")}`,
      customerName: customerName.trim() || "Cliente Corporativo",
      customerRuc: customerRuc.trim() || "20000000001",
      customerEmail: customerEmail.trim() || null,
      warehouseId,
      warehouseName: wh?.name || "Almacén Central Lima",
      currency: "PEN",
      subtotal: financials.subtotal,
      discountPercent: globalDiscount,
      discountAmount: financials.discountAmount,
      igvRate: 0.18,
      igvAmount: financials.igvAmount,
      totalAmount: financials.totalAmount,
      totalCost: financials.totalCost,
      grossMarginAmount: financials.grossMarginAmount,
      grossMarginPercent: financials.grossMarginPercent,
      status: "SENT",
      validUntil,
      notes: notes.trim() || null,
      createdAt: new Date().toISOString(),
      items: financials.computedLines.map((l, idx) => ({
        id: idx + 1,
        productId: l.productId,
        productSku: l.product?.sku || "SKU",
        productName: l.product?.name || "Producto",
        quantity: l.quantity,
        unitCost: l.product?.costPrice ?? 0,
        unitPrice: l.unitPrice,
        discountPercent: l.discountPercent,
        lineSubtotal: l.lineSubtotal,
        lineCost: l.lineCost,
        lineMargin: l.lineMargin,
      })),
    };
  };

  const handleSaveAndDownload = async (downloadImmediately: boolean) => {
    setFeedback(null);
    if (!customerName.trim() || !customerRuc.trim()) {
      setFeedback({
        type: "error",
        text: "Completa la Razón Social y el RUC del cliente.",
      });
      return;
    }
    if (lines.length === 0) {
      setFeedback({
        type: "error",
        text: "Agrega al menos un producto a la cotización.",
      });
      return;
    }

    try {
      setSaving(true);
      const created = await createQuote({
        customerName: customerName.trim(),
        customerRuc: customerRuc.trim(),
        customerEmail: customerEmail.trim() || undefined,
        warehouseId,
        discountPercent: globalDiscount,
        validUntil,
        notes: notes.trim() || undefined,
        items: lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          discountPercent: l.discountPercent,
        })),
      });

      const refreshed = await fetchQuotes();
      setQuotes(refreshed);

      if (downloadImmediately) {
        await downloadQuotePdf(created);
      }

      setFeedback({
        type: "success",
        text: downloadImmediately
          ? `Cotización ${created.quoteCode} guardada y PDF descargado con código QR.`
          : `Cotización ${created.quoteCode} registrada exitosamente.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Error al guardar la cotización.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: number, status: QuoteStatus) => {
    await updateQuoteStatus(id, status);
    const refreshed = await fetchQuotes();
    setQuotes(refreshed);
  };

  const marginHealth =
    financials.grossMarginPercent >= 25
      ? {
          label: "Margen Saludable",
          textCls: "text-[#059669]",
          barCls: "bg-[#059669]",
          badgeCls:
            "border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-900 dark:bg-emerald-950/50",
        }
      : financials.grossMarginPercent >= 15
        ? {
            label: "Margen Moderado",
            textCls: "text-[#D97706]",
            barCls: "bg-[#D97706]",
            badgeCls:
              "border-amber-200 bg-amber-50 text-[#D97706] dark:border-amber-900 dark:bg-amber-950/50",
          }
        : {
            label: "Margen Bajo / Riesgo",
            textCls: "text-[#DC2626]",
            barCls: "bg-[#DC2626]",
            badgeCls:
              "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900 dark:bg-red-950/50",
          };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400"
              : "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900 dark:bg-red-950/40 dark:text-red-400"
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="underline opacity-80 hover:opacity-100"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Interactive Quote Builder Grid */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Form & Items Table */}
        <div className="space-y-5 xl:col-span-8">
          {/* Customer Details Card */}
          <div className="erp-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  1. Datos del Cliente y Condiciones
                </h2>
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  Información comercial que aparecerá en el encabezado del PDF
                </p>
              </div>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#2563EB] dark:border-blue-900 dark:bg-blue-950/50">
                IGV 18% Automático
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Razón Social / Cliente B2B
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="erp-input"
                  placeholder="Ej. Compañía Minera Antamina S.A."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-300">
                  RUC / ID Fiscal
                </label>
                <input
                  type="text"
                  value={customerRuc}
                  onChange={(e) => setCustomerRuc(e.target.value)}
                  className="erp-input font-mono tabular-nums"
                  placeholder="20100028698"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Correo de Contacto
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="erp-input"
                  placeholder="compras@empresa.pe"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Almacén de Despacho
                </label>
                <select
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(Number(e.target.value))}
                  className="erp-input"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} — {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Válida Hasta
                </label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="erp-input font-mono"
                />
              </div>
            </div>
          </div>

          {/* Product Picker & Line Items */}
          <div className="erp-card overflow-hidden">
            <div className="border-b border-[#E2E8F0] p-5 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                2. Ítems de la Cotización
              </h2>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
                Agrega productos del catálogo, ajusta precios o descuentos por línea
              </p>

              <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row">
                <select
                  value={selectedProductToAdd}
                  onChange={(e) =>
                    setSelectedProductToAdd(Number(e.target.value))
                  }
                  className="erp-input flex-1"
                  disabled={loading}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.sku}] {p.name} — {formatCurrency(p.salePrice)} (Stock:{" "}
                      {p.totalStock})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar Producto
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Producto / SKU</th>
                    <th className="px-2 py-3 text-right">Cant.</th>
                    <th className="px-2 py-3 text-right">P. Unit (S/)</th>
                    <th className="px-2 py-3 text-right">Desc. %</th>
                    <th className="px-3 py-3 text-right">Subtotal</th>
                    <th className="px-3 py-3 text-right">Margen</th>
                    <th className="px-4 py-3 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {financials.computedLines.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-8 text-center text-[#475569]"
                      >
                        Agrega productos del catálogo para armar la cotización.
                      </td>
                    </tr>
                  ) : (
                    financials.computedLines.map((line) => (
                      <tr key={line.key}>
                        <td className="px-5 py-3">
                          <div className="font-mono text-[11px] font-semibold text-[#2563EB]">
                            {line.product?.sku}
                          </div>
                          <div className="max-w-[230px] truncate font-medium text-[#0F172A] dark:text-slate-100">
                            {line.product?.name}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            Costo: {formatCurrency(line.product?.costPrice ?? 0)}{" "}
                            • Stock: {line.product?.totalStock ?? 0}
                          </div>
                        </td>
                        <td className="px-2 py-3 text-right">
                          <input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(line.key, {
                                quantity: Math.max(1, Number(e.target.value)),
                              })
                            }
                            className="erp-input w-16 px-2 py-1 text-right font-mono text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-2 py-3 text-right">
                          <input
                            type="number"
                            min={0}
                            step="0.50"
                            value={line.unitPrice}
                            onChange={(e) =>
                              updateLine(line.key, {
                                unitPrice: Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="erp-input w-24 px-2 py-1 text-right font-mono text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-2 py-3 text-right">
                          <input
                            type="number"
                            min={0}
                            max={50}
                            step="0.5"
                            value={line.discountPercent}
                            onChange={(e) =>
                              updateLine(line.key, {
                                discountPercent: Math.min(
                                  50,
                                  Math.max(0, Number(e.target.value))
                                ),
                              })
                            }
                            className="erp-input w-16 px-2 py-1 text-right font-mono text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                          {formatCurrency(line.lineSubtotal)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          <span
                            className={`font-semibold ${
                              line.lineMarginPct >= 25
                                ? "text-[#059669]"
                                : line.lineMarginPct >= 15
                                  ? "text-[#D97706]"
                                  : "text-[#DC2626]"
                            }`}
                          >
                            {formatPercent(line.lineMarginPct)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => removeLine(line.key)}
                            className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-[#DC2626] dark:hover:bg-red-950/50"
                            title="Eliminar línea"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#E2E8F0] p-5 dark:border-slate-800">
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                Observaciones y Condiciones Comerciales (incluidas en el PDF)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="erp-input resize-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Sticky Financial Summary & Real-time Margin Panel */}
        <div className="space-y-5 xl:col-span-4">
          <div className="erp-card sticky top-20 p-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5 dark:border-slate-800">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Resumen Financiero y Margen
                </h2>
                <p className="text-xs text-[#475569] dark:text-slate-400">
                  Cálculo en tiempo real (PEN • IGV 18%)
                </p>
              </div>
              <TrendingUp className="h-4 w-4 text-[#2563EB]" />
            </div>

            {/* Global Discount Control */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label className="font-medium text-[#475569] dark:text-slate-300">
                  Descuento Comercial Global
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#2563EB]">
                  {globalDiscount.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={0.5}
                value={globalDiscount}
                onChange={(e) => setGlobalDiscount(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#E2E8F0] accent-[#2563EB] dark:bg-slate-700"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                <span>0%</span>
                <span>10%</span>
                <span>20%</span>
                <span>30%</span>
              </div>
            </div>

            {/* Breakdown */}
            <div className="mt-4 space-y-2.5 border-t border-[#E2E8F0] pt-4 text-xs dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[#475569] dark:text-slate-400">
                  Subtotal Bruto
                </span>
                <span className="font-mono font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
                  {formatCurrency(financials.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569] dark:text-slate-400">
                  Descuento ({globalDiscount.toFixed(1)}%)
                </span>
                <span className="font-mono font-medium tabular-nums text-[#D97706]">
                  - {formatCurrency(financials.discountAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569] dark:text-slate-400">
                  Base Imponible
                </span>
                <span className="font-mono font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
                  {formatCurrency(financials.netBase)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569] dark:text-slate-400">
                  IGV (18%)
                </span>
                <span className="font-mono font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
                  {formatCurrency(financials.igvAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Total Cotización
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-[#2563EB]">
                  {formatCurrency(financials.totalAmount)}
                </span>
              </div>
            </div>

            {/* Live Profitability Analyzer */}
            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
                  Rentabilidad Interna
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${marginHealth.badgeCls}`}
                >
                  {marginHealth.label}
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between">
                <div>
                  <div className="text-[11px] text-[#475569] dark:text-slate-400">
                    Utilidad Bruta
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-white">
                    {formatCurrency(financials.grossMarginAmount)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#475569] dark:text-slate-400">
                    Margen Real
                  </div>
                  <div
                    className={`font-mono text-base font-bold tabular-nums ${marginHealth.textCls}`}
                  >
                    {formatPercent(financials.grossMarginPercent)}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${marginHealth.barCls}`}
                  style={{
                    width: `${Math.min(100, Math.max(0, financials.grossMarginPercent * 2))}%`,
                  }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[#475569] dark:text-slate-400">
                <span>Costo: {formatCurrency(financials.totalCost)}</span>
                <span>Venta Neta: {formatCurrency(financials.netBase)}</span>
              </div>
            </div>

            {/* PDF Features Badge */}
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11px] text-[#475569] dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-300">
              <QrCode className="h-4 w-4 shrink-0 text-[#2563EB]" />
              <span>
                El PDF incluye logotipo corporativo, tabla valorizada, IGV 18% y{" "}
                <strong className="text-[#0F172A] dark:text-white">
                  código QR de validación
                </strong>
                .
              </span>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={saving || lines.length === 0}
                onClick={() => handleSaveAndDownload(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {saving
                  ? "Generando PDF..."
                  : "Guardar y Descargar PDF con QR"}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={saving || lines.length === 0}
                  onClick={() => handleSaveAndDownload(false)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] transition hover:bg-[#F1F5F9] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-[#2563EB]" />
                  Solo Guardar
                </button>
                <button
                  type="button"
                  disabled={lines.length === 0}
                  onClick={() => downloadQuotePdf(buildPreviewQuote())}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#F1F5F9] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                  Vista Previa PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quotes History Table */}
      <div className="erp-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Historial de Cotizaciones Emitidas ({quotes.length})
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400">
              Seguimiento de estados comerciales y re-descarga de PDFs corporativos
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Código</th>
                <th className="px-3 py-3">Cliente / RUC</th>
                <th className="px-3 py-3">Almacén</th>
                <th className="px-3 py-3 text-right">Subtotal</th>
                <th className="px-3 py-3 text-right">IGV 18%</th>
                <th className="px-3 py-3 text-right">Total</th>
                <th className="px-3 py-3 text-right">Margen</th>
                <th className="px-3 py-3">Estado</th>
                <th className="px-5 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
              {quotes.map((q) => (
                <tr
                  key={q.id}
                  className="transition hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-mono text-[11px] font-semibold tabular-nums text-[#2563EB]">
                      {q.quoteCode}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {formatDateShort(q.createdAt)}
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="max-w-[220px] truncate font-medium text-[#0F172A] dark:text-slate-100">
                      {q.customerName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      RUC {q.customerRuc} • {q.items.length} ítems
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-[#475569] dark:text-slate-300">
                    {q.warehouseName}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#475569] dark:text-slate-300">
                    {formatCurrency(q.subtotal - q.discountAmount, q.currency)}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono tabular-nums text-[#475569] dark:text-slate-300">
                    {formatCurrency(q.igvAmount, q.currency)}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                    {formatCurrency(q.totalAmount, q.currency)}
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-[#059669]">
                    {formatPercent(q.grossMarginPercent)}
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-2">
                      <QuoteStatusBadge status={q.status} />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          handleStatusChange(q.id, e.target.value as QuoteStatus)
                        }
                        aria-label={`Cambiar estado de ${q.quoteCode}`}
                        className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] text-[#475569] focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        <option value="DRAFT">Borrador</option>
                        <option value="SENT">Enviada</option>
                        <option value="APPROVED">Aprobada</option>
                        <option value="REJECTED">Rechazada</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => downloadQuotePdf(q)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F172A] transition hover:border-blue-300 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Download className="h-3 w-3" />
                        PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
