"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, X } from "lucide-react";
import { createStockMovement } from "@/lib/api-client";
import { formatCurrency } from "@/lib/formatters";
import type { ProductInventory, Warehouse } from "@/types/erp";

interface KardexMovementModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  products: ProductInventory[];
  warehouses: Warehouse[];
  defaultProductId?: number;
  defaultType?: "IN" | "OUT" | "TRANSFER";
}

export function KardexMovementModal({
  open,
  onClose,
  onSuccess,
  products,
  warehouses,
  defaultProductId,
  defaultType = "IN",
}: KardexMovementModalProps) {
  const [movementType, setMovementType] = useState<"IN" | "OUT" | "TRANSFER">(
    defaultType
  );
  const [productId, setProductId] = useState<number>(
    defaultProductId || products[0]?.id || 1
  );
  const [warehouseId, setWarehouseId] = useState<number>(
    warehouses[0]?.id || 1
  );
  const [targetWarehouseId, setTargetWarehouseId] = useState<number>(
    warehouses[1]?.id || warehouses[0]?.id || 2
  );
  const [quantity, setQuantity] = useState<number>(5);
  const [referenceCode, setReferenceCode] = useState("");
  const [reason, setReason] = useState("");
  const [performedBy, setPerformedBy] = useState("Carlos Mendoza");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMovementType(defaultType);
      setProductId(defaultProductId || products[0]?.id || 1);
      setWarehouseId(warehouses[0]?.id || 1);
      setTargetWarehouseId(warehouses[1]?.id || warehouses[0]?.id || 2);
      setQuantity(defaultType === "IN" ? 10 : 2);
      setReferenceCode("");
      setReason(
        defaultType === "IN"
          ? "Reposición de stock por orden de compra"
          : defaultType === "OUT"
            ? "Despacho comercial a cliente corporativo"
            : "Balanceo de stock entre almacenes"
      );
      setError(null);
    }
  }, [open, defaultProductId, defaultType, products, warehouses]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId),
    [products, productId]
  );

  const currentWarehouseStock = useMemo(() => {
    if (!selectedProduct) return 0;
    return (
      selectedProduct.warehouseStocks.find((ws) => ws.warehouseId === warehouseId)
        ?.quantity ?? 0
    );
  }, [selectedProduct, warehouseId]);

  const projectedStock = useMemo(() => {
    if (movementType === "IN") return currentWarehouseStock + quantity;
    return currentWarehouseStock - quantity;
  }, [movementType, currentWarehouseStock, quantity]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (quantity <= 0) {
      setError("La cantidad debe ser mayor a 0.");
      return;
    }
    if (
      (movementType === "OUT" || movementType === "TRANSFER") &&
      quantity > currentWarehouseStock
    ) {
      setError(
        `Stock insuficiente en el almacén seleccionado (disponible: ${currentWarehouseStock}).`
      );
      return;
    }
    if (movementType === "TRANSFER" && warehouseId === targetWarehouseId) {
      setError("El almacén destino debe ser diferente al almacén origen.");
      return;
    }
    if (!reason.trim()) {
      setError("Ingresa el motivo o glosa del movimiento.");
      return;
    }

    try {
      setSubmitting(true);
      await createStockMovement({
        productId,
        warehouseId,
        targetWarehouseId: movementType === "TRANSFER" ? targetWarehouseId : null,
        movementType,
        quantity,
        unitCost: selectedProduct?.costPrice,
        referenceCode: referenceCode.trim() || undefined,
        reason: reason.trim(),
        performedBy: performedBy.trim() || "Operador Almacén",
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el movimiento."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Registrar Movimiento de Kardex
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400">
              Actualiza saldos multi-almacén con trazabilidad contable
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Type Segmented Selector */}
          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F1F5F9] p-1 dark:bg-slate-800">
            {[
              {
                value: "IN" as const,
                label: "Entrada",
                icon: ArrowDownLeft,
                activeCls: "text-[#059669]",
              },
              {
                value: "OUT" as const,
                label: "Salida",
                icon: ArrowUpRight,
                activeCls: "text-[#DC2626]",
              },
              {
                value: "TRANSFER" as const,
                label: "Transferencia",
                icon: ArrowLeftRight,
                activeCls: "text-[#2563EB]",
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = movementType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMovementType(opt.value)}
                  className={`flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition ${
                    active
                      ? `bg-white shadow-sm ${opt.activeCls} dark:bg-slate-900`
                      : "text-[#475569] hover:text-[#0F172A] dark:text-slate-400"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Product */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
              Producto / SKU
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(Number(e.target.value))}
              className="erp-input"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.sku}] {p.name} (Stock global: {p.totalStock})
                </option>
              ))}
            </select>
          </div>

          {/* Warehouses */}
          <div
            className={`grid gap-3 ${
              movementType === "TRANSFER" ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                {movementType === "TRANSFER" ? "Almacén Origen" : "Almacén"}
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

            {movementType === "TRANSFER" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Almacén Destino
                </label>
                <select
                  value={targetWarehouseId}
                  onChange={(e) => setTargetWarehouseId(Number(e.target.value))}
                  className="erp-input"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} — {w.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Live Stock Projection Strip */}
          {selectedProduct && (
            <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div>
                <span className="text-[#475569] dark:text-slate-400">
                  Stock en almacén:{" "}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-white">
                  {currentWarehouseStock} {selectedProduct.unit}
                </span>
              </div>
              <div>
                <span className="text-[#475569] dark:text-slate-400">
                  Saldo proyectado:{" "}
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    projectedStock < 0
                      ? "text-[#DC2626]"
                      : projectedStock < selectedProduct.minStock
                        ? "text-[#D97706]"
                        : "text-[#059669]"
                  }`}
                >
                  {projectedStock} {selectedProduct.unit}
                </span>
              </div>
            </div>
          )}

          {/* Quantity & Reference */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                Cantidad ({selectedProduct?.unit || "UND"})
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="erp-input font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                Documento / Referencia (Opcional)
              </label>
              <input
                type="text"
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="Ej. OC-2026-0315"
                className="erp-input font-mono"
              />
            </div>
          </div>

          {/* Reason & Operator */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                Motivo / Glosa de Kardex
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Detalle de compra, despacho o transferencia"
                className="erp-input"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-slate-300">
                Responsable
              </label>
              <input
                type="text"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
                className="erp-input"
              />
            </div>
          </div>

          {/* Valuation Note */}
          {selectedProduct && (
            <div className="flex items-center justify-between text-xs text-[#475569] dark:text-slate-400">
              <span>Costo unitario promedio:</span>
              <span className="font-mono font-medium tabular-nums text-[#0F172A] dark:text-slate-200">
                {formatCurrency(selectedProduct.costPrice)} × {quantity} ={" "}
                {formatCurrency(selectedProduct.costPrice * quantity)}
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:border-red-900 dark:bg-red-950/50 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#F1F5F9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {submitting ? "Registrando..." : "Confirmar Movimiento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
