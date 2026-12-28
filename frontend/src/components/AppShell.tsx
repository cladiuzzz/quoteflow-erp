"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  FileSpreadsheet,
  LayoutDashboard,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import {
  API_BASE_URL,
  getCurrentMode,
  subscribeToModeChanges,
} from "@/lib/api-client";
import { resetDemoState } from "@/lib/demo-store";
import type { DataSourceMode } from "@/types/erp";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Dashboard Ejecutivo",
    description: "KPIs, alertas y tendencias",
    icon: LayoutDashboard,
  },
  {
    href: "/inventario",
    label: "Inventario & Kardex",
    description: "Multi-almacén y movimientos",
    icon: Boxes,
  },
  {
    href: "/cotizaciones",
    label: "Cotizaciones & PDF",
    description: "Márgenes, IGV 18% y QR",
    icon: FileSpreadsheet,
  },
];

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Dashboard Ejecutivo",
    subtitle: "Resumen consolidado de inventario multi-almacén y desempeño comercial",
  },
  "/inventario": {
    title: "Inventario & Kardex",
    subtitle: "Control de existencias por almacén, stock mínimo y trazabilidad de movimientos",
  },
  "/cotizaciones": {
    title: "Creador de Cotizaciones",
    subtitle: "Cotizador B2B con cálculo de margen en tiempo real, IGV 18% y exportación PDF",
  },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);
  const [mode, setMode] = useState<DataSourceMode>("demo");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  useEffect(() => {
    setMode(getCurrentMode());
    return subscribeToModeChanges(setMode);
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("quoteflow_theme");
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      setDarkMode(true);
    } else {
      document.documentElement.classList.remove("dark");
      setDarkMode(false);
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add("dark");
      window.localStorage.setItem("quoteflow_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      window.localStorage.setItem("quoteflow_theme", "light");
    }
  };

  const handleResetDemo = () => {
    resetDemoState();
    setResetNotice(true);
    setTimeout(() => {
      window.location.reload();
    }, 350);
  };

  const currentMeta = PAGE_META[pathname] || PAGE_META["/"];
  const swaggerUrl = API_BASE_URL.replace(/\/api\/v1\/?$/, "") + "/swagger-ui.html";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#E2E8F0] bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-5 dark:border-slate-800">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-sm font-bold text-white shadow-sm">
              Q
            </div>
            <div className="leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-[#0F172A] dark:text-white">
                QuoteFlow{" "}
                <span className="font-mono text-xs font-medium text-[#2563EB]">
                  ERP
                </span>
              </span>
              <span className="block text-[11px] text-[#475569] dark:text-slate-400">
                B2B Inventory &amp; Quotes
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Módulos Operativos
          </p>
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-blue-50/90 font-medium text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400"
                    : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? "text-[#2563EB] dark:text-blue-400"
                      : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200"
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate">{item.label}</div>
                  <div className="truncate text-[11px] font-normal text-slate-400">
                    {item.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Workspace Card */}
        <div className="border-t border-[#E2E8F0] p-3.5 dark:border-slate-800">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
                Fuente de datos
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  mode === "api"
                    ? "border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400"
                    : "border-blue-200 bg-blue-50 text-[#2563EB] dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    mode === "api" ? "bg-[#059669]" : "bg-[#2563EB]"
                  }`}
                />
                {mode === "api" ? "API Java" : "Modo Demo"}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-slate-400">
              {mode === "api"
                ? "Conectado en vivo a Spring Boot + PostgreSQL."
                : "Datos locales persistentes. Ideal para despliegue en Vercel sin backend encendido."}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              {mode === "demo" && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F172A] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  {resetNotice ? "Reiniciando..." : "Reiniciar Demo"}
                </button>
              )}
              <a
                href={swaggerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#475569] transition hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                title="Abrir documentación Swagger UI del backend"
              >
                API
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#475569] hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300"
              aria-label="Abrir menú"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-[#0F172A] dark:text-white sm:text-lg">
                {currentMeta.title}
              </h1>
              <p className="hidden truncate text-xs text-[#475569] dark:text-slate-400 sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 md:inline-flex">
              <RefreshCw className="h-3 w-3 text-[#2563EB]" />
              {mode === "api" ? "Sincronizado con PostgreSQL" : "Modo Demo Activo"}
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] shadow-sm transition hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              title={darkMode ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              aria-label="Cambiar tema"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-500" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
