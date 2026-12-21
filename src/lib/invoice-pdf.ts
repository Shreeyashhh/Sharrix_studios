import type { InvoiceRecord } from './supabase';
import { getStudioProfile } from './config';

function formatPdfCurrency(amount: number): string {
  const num = Number(amount) || 0;
  return `INR ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

async function loadLogoDataUrl(src: string): Promise<{ dataUrl: string; ratio: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Logo load failed'));
      img.src = src;
    });
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const maxPxW = 800; // Crisp ~300+ DPI at ~58mm wide while keeping PDF tiny for WhatsApp
    const scale = natW > maxPxW ? maxPxW / natW : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(natW * scale));
    canvas.height = Math.max(1, Math.round(natH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      dataUrl: canvas.toDataURL('image/png'),
      ratio: natW / Math.max(1, natH),
    };
  } catch {
    return null;
  }
}

/**
 * Generates an original, branded A4 vector PDF invoice for Sharrix Studios.
 * Dynamically imports jsPDF so the public landing bundle remains unaffected.
 */
export async function generateInvoicePdfBlob(invoice: InvoiceRecord): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const studio = getStudioProfile();

  // Palette matching the website's warm beige, orange, and espresso identity
  const BG_BEIGE: [number, number, number] = [244, 236, 224]; // #F4ECE0
  const BG_CREAM: [number, number, number] = [252, 248, 242]; // #FCF8F2
  const ORANGE: [number, number, number] = [217, 82, 18]; // #D95212
  const ESPRESSO: [number, number, number] = [52, 42, 35]; // #342A23
  const MUTED: [number, number, number] = [118, 102, 89]; // #766659
  const LINE: [number, number, number] = [219, 207, 191]; // warm hairline
  const GREEN_BG: [number, number, number] = [226, 245, 236];
  const GREEN_TXT: [number, number, number] = [21, 127, 86];

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 16;
  const contentW = pageW - margin * 2;

  // Soft outer cream canvas
  doc.setFillColor(...BG_CREAM);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Top vermilion-orange brand stripe
  doc.setFillColor(...ORANGE);
  doc.rect(0, 0, pageW, 5, 'F');

  // Warm beige architectural header band
  doc.setFillColor(...BG_BEIGE);
  doc.rect(0, 5, pageW, 47, 'F');

  // Logo left — black square mark (logo3.png) directly on warm beige header + wordmark
  const logo = await loadLogoDataUrl('/logo3.png');
  if (logo) {
    const targetH = 14.5;
    const targetW = Math.min(26, targetH * logo.ratio);
    doc.addImage(logo.dataUrl, 'PNG', margin, 13.5, targetW, targetH);
    const textX = margin + targetW + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...ESPRESSO);
    doc.text(studio.name.toUpperCase(), textX, 20.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...MUTED);
    doc.text('SAME GAME, DIFFERENT LEVEL', textX, 25.8);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...ESPRESSO);
    doc.text(studio.name.toUpperCase(), margin, 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...MUTED);
    doc.text('SAME GAME, DIFFERENT LEVEL', margin, 28);
  }

    doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...MUTED);
  doc.text(`${studio.phone}  |  ${studio.email}`, margin, 36);
  const addrShort =
    'Thergaon, Pimpri-Chinchwad, Pune, Maharashtra - 411033';
  doc.text(addrShort, margin, 41.2);
  doc.text('Udyam Reg No. : UDYAM-MH-26-1267438', margin, 46.4);
  if (studio.payment.gstin) {
    doc.setFont('helvetica', 'bold');
    doc.text(`GSTIN: ${studio.payment.gstin}`, margin, 51.6);
  }

  // Right header: INVOICE title & metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...ESPRESSO);
  doc.text('INVOICE', pageW - margin, 21, { align: 'right' });

  doc.setFontSize(9);
  doc.setTextColor(...ORANGE);
  doc.text(invoice.invoice_number, pageW - margin, 27.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`Invoice Date: ${invoice.invoice_date}`, pageW - margin, 33.5, { align: 'right' });
  doc.text(`Booking ID: ${invoice.booking_reference}`, pageW - margin, 38.5, { align: 'right' });

  // PAID status pill
  const pillW = 24;
  const pillH = 6.5;
  const pillX = pageW - margin - pillW;
  const pillY = 42;
  doc.setFillColor(...GREEN_BG);
  doc.roundedRect(pillX, pillY, pillW, pillH, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...GREEN_TXT);
  doc.text(invoice.payment_status || 'PAID', pillX + pillW / 2, pillY + 4.4, { align: 'center' });

  // Hairline rule under header
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.35);
  doc.line(0, 52, pageW, 52);

  // Two-column billing & session metadata cards
  let y = 63;
  const colW = (contentW - 8) / 2;

  // Billed To box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...LINE);
  doc.roundedRect(margin, y, colW, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...ORANGE);
  doc.text('BILLED TO', margin + 5.5, y + 7);

  doc.setFontSize(11);
  doc.setTextColor(...ESPRESSO);
  doc.text(invoice.customer_name, margin + 5.5, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...MUTED);
  doc.text(`WhatsApp / Phone: ${invoice.customer_phone}`, margin + 5.5, y + 21.5);
  doc.text(`Email: ${invoice.customer_email || 'Not provided'}`, margin + 5.5, y + 27);
  doc.text(`Booking Ref: ${invoice.booking_reference}`, margin + 5.5, y + 32.5);

  // Session Details box
  const rightBoxX = margin + colW + 8;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...LINE);
  doc.roundedRect(rightBoxX, y, colW, 38, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...ORANGE);
  doc.text('SESSION DETAILS', rightBoxX + 5.5, y + 7);

  doc.setFontSize(11);
  doc.setTextColor(...ESPRESSO);
  doc.text(invoice.service_name || 'Recording Sessions', rightBoxX + 5.5, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...MUTED);
  doc.text(`Session Date: ${invoice.session_date}`, rightBoxX + 5.5, y + 21.5);
  doc.text(
    `Time Window: ${invoice.session_time_slot} - ${invoice.session_end_time}`,
    rightBoxX + 5.5,
    y + 27
  );
  const durLabel = `${invoice.duration_hours} ${invoice.duration_hours === 1 ? 'Hour' : 'Hours'}`;
  doc.text(`Duration: ${durLabel}`, rightBoxX + 5.5, y + 32.5);

  // Itemised Pricing Table
  y += 49;
  const colDescX = margin + 5;
  const colRateX = margin + contentW * 0.62;
  const colQtyX = margin + contentW * 0.78;
  const colAmtX = pageW - margin - 5;

  // Table header
  doc.setFillColor(...ESPRESSO);
  doc.roundedRect(margin, y, contentW, 10, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(252, 248, 242);
  doc.text('DESCRIPTION', colDescX, y + 6.5);
  doc.text('HOURLY RATE', colRateX, y + 6.5, { align: 'right' });
  doc.text('DURATION', colQtyX, y + 6.5, { align: 'right' });
  doc.text('AMOUNT', colAmtX, y + 6.5, { align: 'right' });

  // Line item row
  y += 10;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...LINE);
  doc.rect(margin, y, contentW, 22, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...ESPRESSO);
  doc.text(`${invoice.service_name} — Studio Time`, colDescX, y + 8.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(
    `Neumann TLM 103 suite | ${invoice.session_date}`,
    colDescX,
    y + 13.8
  );
  doc.text(
    `${invoice.session_time_slot} - ${invoice.session_end_time}`,
    colDescX,
    y + 18
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...ESPRESSO);
  doc.text(formatPdfCurrency(invoice.hourly_rate), colRateX, y + 11.5, { align: 'right' });
  doc.text(durLabel, colQtyX, y + 11.5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.text(formatPdfCurrency(invoice.subtotal_amount), colAmtX, y + 11.5, { align: 'right' });

  // Totals block (right aligned)
  y += 30;
  const totalsW = 78;
  const totalsX = pageW - margin - totalsW;
  const totalsRightX = pageW - margin - 3.5;

  const drawTotalLine = (label: string, value: string, bold = false, accent = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10 : 9);
    doc.setTextColor(...(accent ? ORANGE : ESPRESSO));
    doc.text(label, totalsX, y);
    doc.text(value, totalsRightX, y, { align: 'right' });
    y += 7;
  };

  drawTotalLine('Subtotal', formatPdfCurrency(invoice.subtotal_amount));
  if (invoice.tax_percent > 0 && invoice.tax_amount > 0) {
    drawTotalLine(`Tax / GST (${invoice.tax_percent}%)`, formatPdfCurrency(invoice.tax_amount));
  }

  doc.setDrawColor(...LINE);
  doc.line(totalsX - 3.5, y - 3, pageW - margin, y - 3);
  y += 2.5;

  // Total highlight box
  doc.setFillColor(...BG_BEIGE);
  doc.roundedRect(totalsX - 3.5, y - 5.5, totalsW + 3.5, 11, 2, 2, 'F');
  drawTotalLine('TOTAL AMOUNT', formatPdfCurrency(invoice.total_amount), true, true);

  y += 1;
  drawTotalLine('Amount Paid', formatPdfCurrency(invoice.amount_paid), true, false);
  drawTotalLine(
    'Balance Due',
    formatPdfCurrency(Math.max(0, invoice.total_amount - invoice.amount_paid)),
    false,
    false
  );

  // Payment Verification Card (left side aligned next to totals)
  const payBoxY = y - 34;
  const payBoxW = contentW - totalsW - 10;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...LINE);
  doc.roundedRect(margin, payBoxY, payBoxW, 31, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...ORANGE);
  doc.text('PAYMENT VERIFICATION', margin + 5, payBoxY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text('Method: UPI (Verified by Studio Admin)', margin + 5, payBoxY + 13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...ESPRESSO);
  doc.text(`UTR / Ref: ${invoice.transaction_reference}`, margin + 5, payBoxY + 19.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GREEN_TXT);
  doc.text(`Status: ${invoice.payment_status}  (Manually Verified)`, margin + 5, payBoxY + 25.5);

  // Studio Terms & Address Footer
  const termsY = 230;
  doc.setDrawColor(...LINE);
  doc.line(margin, termsY, pageW - margin, termsY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...ESPRESSO);
  doc.text('NOTES & TERMS', margin, termsY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text(
    '1. Clients are expected to maintain professional communication and commitment throughout the project.',
    margin,
    termsY + 13
  );
  doc.text(
    '2. All payments are non-refundable once the project has commenced, unless the engineer is unable to continue.',
    margin,
    termsY + 18
  );
  doc.text(
    '3. Timely payment is mandatory; any delays may impact workflow and delivery timelines.',
    margin,
    termsY + 23
  );
  doc.text(
    '4. Projects are to be completed within 30 days from the start date unless agreed otherwise. Section 15 & 16 Applicable. ',
    margin,
    termsY + 28
  );
  doc.text(
    '5. Final deliverables will be released only upon full payment clearance.',
    margin,
    termsY + 33
  );

  // Bottom bar
  doc.setFillColor(...BG_BEIGE);
  doc.rect(0, pageH - 25, pageW, 25, 'F');
  doc.setDrawColor(...LINE);
  doc.line(0, pageH - 25, pageW, pageH - 25);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...ESPRESSO);
  doc.text(studio.name, margin, pageH - 16.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...MUTED);
  const fullAddrLines = doc.splitTextToSize(studio.address, 112);
  doc.text(fullAddrLines.slice(0, 2), margin, pageH - 11.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...ORANGE);
  doc.text('THANK YOU FOR RECORDING WITH US', pageW - margin, pageH - 12.5, { align: 'right' });

  return doc.output('blob');
}

export function triggerPdfDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Shares the actual A4 PDF invoice directly via Web Share API (mobile WhatsApp attachment)
 * when supported; otherwise downloads the PDF file locally AND opens WhatsApp pre-filled
 * with the invoice summary and 24h signed PDF link (when stored in Supabase).
 */
export async function shareInvoicePdfToClient(params: {
  invoice: InvoiceRecord;
  pdfBlob: Blob;
  studioName: string;
  signedUrl?: string | null;
  whatsappUrl: string;
}): Promise<'shared' | 'downloaded_and_opened' | 'cancelled'> {
  const filename = `${params.invoice.invoice_number}.pdf`;
  const messageText = `Hello ${params.invoice.customer_name}, please find your official invoice (${params.invoice.invoice_number}) from ${params.studioName} attached as PDF.${params.signedUrl ? `\nDownload link (24h): ${params.signedUrl}` : ''}`;

  if (typeof navigator !== 'undefined' && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const pdfFile = new File([params.pdfBlob], filename, { type: 'application/pdf' });
      if (navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Invoice ${params.invoice.invoice_number} — ${params.studioName}`,
          text: messageText,
          files: [pdfFile],
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to desktop download + WhatsApp
    }
  }

  triggerPdfDownload(params.pdfBlob, filename);
  window.open(params.whatsappUrl, '_blank', 'noopener,noreferrer');
  return 'downloaded_and_opened';
}
