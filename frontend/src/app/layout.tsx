import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "QuoteFlow ERP — Inventario Multi-Almacén, Kardex y Cotizaciones B2B",
  description:
    "Plataforma SaaS B2B corporativa para control de inventario multi-almacén, kardex valorizado y generación de cotizaciones en PDF con validación QR.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
