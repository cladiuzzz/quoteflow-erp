import React from "react";
import type { MovementType, QuoteStatus, StockStatus } from "@/types/erp";

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const styles: Record<StockStatus, { label: string; className: string; dot: string }> = {
    OPTIMAL: {
      label: "Óptimo",
      className:
        "border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400",
      dot: "bg-[#059669]",
    },
    LOW: {
      label: "Stock Bajo",
      className:
        "border-amber-200 bg-amber-50 text-[#D97706] dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-400",
      dot: "bg-[#D97706]",
    },
    CRITICAL: {
      label: "Crítico",
      className:
        "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900 dark:bg-red-950/50 dark:text-red-400",
      dot: "bg-[#DC2626]",
    },
    OUT_OF_STOCK: {
      label: "Agotado",
      className:
        "border-red-300 bg-red-100 text-[#DC2626] dark:border-red-800 dark:bg-red-950 dark:text-red-300",
      dot: "bg-[#DC2626]",
    },
  };

  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function MovementTypeBadge({ type }: { type: MovementType }) {
  const map: Record<MovementType, { label: string; className: string }> = {
    IN: {
      label: "Entrada",
      className:
        "border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400",
    },
    OUT: {
      label: "Salida",
      className:
        "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900 dark:bg-red-950/50 dark:text-red-400",
    },
    TRANSFER_IN: {
      label: "Transf. Ingreso",
      className:
        "border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400",
    },
    TRANSFER_OUT: {
      label: "Transf. Salida",
      className:
        "border-amber-200 bg-amber-50 text-[#D97706] dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-400",
    },
    ADJUSTMENT: {
      label: "Ajuste",
      className:
        "border-slate-200 bg-slate-100 text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
    },
  };

  const cfg = map[type];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const map: Record<QuoteStatus, { label: string; className: string }> = {
    DRAFT: {
      label: "Borrador",
      className:
        "border-slate-200 bg-slate-100 text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
    },
    SENT: {
      label: "Enviada",
      className:
        "border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400",
    },
    APPROVED: {
      label: "Aprobada",
      className:
        "border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400",
    },
    REJECTED: {
      label: "Rechazada",
      className:
        "border-red-200 bg-red-50 text-[#DC2626] dark:border-red-900 dark:bg-red-950/50 dark:text-red-400",
    },
    EXPIRED: {
      label: "Vencida",
      className:
        "border-amber-200 bg-amber-50 text-[#D97706] dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-400",
    },
  };

  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
