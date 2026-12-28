import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";
import type { Quote } from "@/types/erp";
import { formatCurrency, formatDateShort } from "./formatters";

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: {
    finalY: number;
  };
}

export async function downloadQuotePdf(quote: Quote): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  }) as JsPdfWithAutoTable;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;

  // Top cobalt corporate accent bar
  doc.setFillColor(37, 99, 235); // #2563EB
  doc.rect(0, 0, pageWidth, 4, "F");

  // Brand vector mark (logo)
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(margin, 12, 11, 11, 2.2, 2.2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Q", margin + 3.4, 19.6);

  // Company Title
  doc.setTextColor(15, 23, 42); // #0F172A
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("QuoteFlow ERP", margin + 14.5, 17.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105); // #475569
  doc.text("QUOTEFLOW SOLUCIONES CORPORATIVAS S.A.C.", margin + 14.5, 22);
  doc.text("RUC: 20609481234  |  Av. Argentina 2840, Lima - Perú", margin, 29);
  doc.text("comercial@quoteflow-erp.pe  |  www.quoteflow-erp.pe", margin, 33.5);

  // Right Quote Metadata Card
  const boxWidth = 68;
  const boxX = pageWidth - margin - boxWidth;
  doc.setFillColor(248, 250, 252); // #F8FAFC
  doc.setDrawColor(226, 232, 240); // #E2E8F0
  doc.roundedRect(boxX, 11, boxWidth, 24, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(37, 99, 235);
  doc.text("COTIZACIÓN COMERCIAL B2B", boxX + boxWidth / 2, 16.5, {
    align: "center",
  });

  doc.setFont("courier", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(quote.quoteCode, boxX + boxWidth / 2, 23.5, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Emisión: ${formatDateShort(quote.createdAt)}  |  Vence: ${formatDateShort(quote.validUntil)}`,
    boxX + boxWidth / 2,
    30.5,
    { align: "center" }
  );

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 39, pageWidth - margin, 39);

  // Customer Info Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, 43, pageWidth - margin * 2, 23, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("CLIENTE / RAZÓN SOCIAL", margin + 4, 48.5);
  doc.text("RUC / ID FISCAL", margin + 106, 48.5);
  doc.text("CORREO DE CONTACTO", margin + 4, 58.5);
  doc.text("ALMACÉN DE DESPACHO", margin + 106, 58.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(quote.customerName, margin + 4, 53.2);

  doc.setFont("courier", "bold");
  doc.text(quote.customerRuc, margin + 106, 53.2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(quote.customerEmail || "No especificado", margin + 4, 63);
  doc.text(quote.warehouseName, margin + 106, 63);

  // Items Table
  const tableRows = quote.items.map((item, idx) => [
    String(idx + 1).padStart(2, "0"),
    item.productSku,
    item.productName,
    String(item.quantity),
    formatCurrency(item.unitPrice, quote.currency),
    item.discountPercent > 0 ? `${item.discountPercent.toFixed(1)}%` : "-",
    formatCurrency(item.lineSubtotal, quote.currency),
  ]);

  autoTable(doc, {
    startY: 72,
    margin: { left: margin, right: margin },
    head: [
      ["#", "SKU", "Descripción del Producto", "Cant.", "P. Unitario", "Desc.", "Subtotal"],
    ],
    body: tableRows,
    theme: "grid",
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.2,
      cellPadding: 3,
    },
    bodyStyles: {
      textColor: [15, 23, 42],
      fontSize: 8.2,
      cellPadding: 2.8,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      1: { font: "courier", fontStyle: "bold", cellWidth: 25, textColor: [37, 99, 235] },
      2: { cellWidth: "auto" },
      3: { halign: "right", font: "courier", cellWidth: 14 },
      4: { halign: "right", font: "courier", cellWidth: 26 },
      5: { halign: "right", font: "courier", cellWidth: 15 },
      6: { halign: "right", font: "courier", fontStyle: "bold", cellWidth: 28 },
    },
  });

  const afterTableY = (doc.lastAutoTable?.finalY ?? 130) + 8;

  // Generate validation QR code
  const validationPayload = [
    "QUOTEFLOW-ERP",
    quote.quoteCode,
    `RUC:${quote.customerRuc}`,
    `TOTAL:${quote.currency}${quote.totalAmount.toFixed(2)}`,
    `VALID:${quote.validUntil}`,
  ].join("|");

  const qrDataUrl = await QRCode.toDataURL(validationPayload, {
    width: 180,
    margin: 1,
    color: {
      dark: "#0F172A",
      light: "#FFFFFF",
    },
  });

  // Left block: Commercial Notes + Validation QR
  const qrSize = 27;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, afterTableY, 96, 38, 2, 2, "FD");
  doc.addImage(qrDataUrl, "PNG", margin + 3.5, afterTableY + 5.5, qrSize, qrSize);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text("Validación Digital QR", margin + 34, afterTableY + 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "Escanea este código para verificar la autenticidad,",
    margin + 34,
    afterTableY + 15
  );
  doc.text(
    "vigencia comercial e importe oficial de esta cotización.",
    margin + 34,
    afterTableY + 19
  );
  doc.setFont("courier", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(37, 99, 235);
  doc.text(`HASH: ${quote.quoteCode}-${quote.customerRuc.slice(-4)}`, margin + 34, afterTableY + 26);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text("Moneda: Soles (PEN) • Precios inc. entrega almacén", margin + 34, afterTableY + 32);

  // Right block: Financial Summary Box
  const summaryX = pageWidth - margin - 74;
  const summaryW = 74;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(summaryX, afterTableY, summaryW, 38, 2, 2, "FD");

  const netBase = quote.subtotal - quote.discountAmount;
  const drawSummaryRow = (label: string, value: string, y: number, muted = false) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(muted ? 100 : 71, muted ? 116 : 85, muted ? 139 : 105);
    doc.text(label, summaryX + 4, y);
    doc.setFont("courier", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(value, summaryX + summaryW - 4, y, { align: "right" });
  };

  drawSummaryRow("Subtotal Bruto", formatCurrency(quote.subtotal, quote.currency), afterTableY + 7);
  drawSummaryRow(
    `Descuento (${quote.discountPercent.toFixed(1)}%)`,
    `- ${formatCurrency(quote.discountAmount, quote.currency)}`,
    afterTableY + 13,
    true
  );
  drawSummaryRow("Base Imponible", formatCurrency(netBase, quote.currency), afterTableY + 19);
  drawSummaryRow(
    `IGV (${Math.round(quote.igvRate * 100)}%)`,
    formatCurrency(quote.igvAmount, quote.currency),
    afterTableY + 25
  );

  // Highlighted Total Bar
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(summaryX + 2, afterTableY + 28.5, summaryW - 4, 8, 1.5, 1.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.8);
  doc.setTextColor(255, 255, 255);
  doc.text("TOTAL A PAGAR", summaryX + 5, afterTableY + 33.8);
  doc.setFont("courier", "bold");
  doc.setFontSize(10);
  doc.text(
    formatCurrency(quote.totalAmount, quote.currency),
    summaryX + summaryW - 5,
    afterTableY + 33.8,
    { align: "right" }
  );

  // Commercial Notes section
  const notesY = afterTableY + 46;
  if (quote.notes) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text("Condiciones Comerciales y Observaciones:", margin, notesY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    const wrappedNotes = doc.splitTextToSize(quote.notes, pageWidth - margin * 2);
    doc.text(wrappedNotes, margin, notesY + 5);
  }

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Documento generado automáticamente por QuoteFlow ERP • Plataforma SaaS B2B de Inventario y Cotizaciones",
    margin,
    pageHeight - 10.5
  );
  doc.text("Página 1 de 1", pageWidth - margin, pageHeight - 10.5, {
    align: "right",
  });

  doc.save(`${quote.quoteCode}-${quote.customerRuc}.pdf`);
}
