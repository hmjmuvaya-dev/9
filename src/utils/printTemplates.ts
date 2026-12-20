import type { MvpCompany } from '../types/mvp';
import { formatDateTime, formatIdr, formatQty } from './mvpFormat';

export type ThermalWidth = '58mm' | '80mm';

const THERMAL_WIDTH_KEY = 'fnb_bos_thermal_width';

export function getSavedThermalWidth(): ThermalWidth {
  try {
    const val = localStorage.getItem(THERMAL_WIDTH_KEY);
    return val === '58mm' ? '58mm' : '80mm';
  } catch {
    return '80mm';
  }
}

export function saveThermalWidth(width: ThermalWidth): void {
  try {
    localStorage.setItem(THERMAL_WIDTH_KEY, width);
  } catch {
    // ignore storage quota errors
  }
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printHtmlViaIframe(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  let printed = false;
  const triggerPrint = () => {
    if (printed || !iframe.parentNode) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  iframe.onload = triggerPrint;

  // Fallback for browsers where synchronous doc.write does not fire onload reliably
  window.setTimeout(triggerPrint, 250);
}

// ============================================================
// THERMAL RECEIPT (58mm / 80mm)
// ============================================================

export interface ThermalReceiptInput {
  orderNumber: string;
  outletName: string;
  outletAddress?: string | null;
  outletPhone?: string | null;
  receiptHeader?: string | null;
  customerName?: string | null;
  cashierName?: string | null;
  paymentName: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  taxRatePercent?: number | string;
  grandTotal: number;
  amountTendered: number;
  changeAmount: number;
  createdAt: string;
  isOfflineQueued?: boolean;
  items: { name: string; qty: number; mods?: string; total: number }[];
  footer?: string | null;
}

export function printThermalReceipt(receipt: ThermalReceiptInput, width: ThermalWidth = '80mm'): void {
  const is58 = width === '58mm';
  const bodyWidth = is58 ? '48mm' : '72mm';
  const baseFont = is58 ? '10px' : '11.5px';
  const titleFont = is58 ? '12.5px' : '14px';

  const itemsHtml = receipt.items
    .map(
      (it) => `
      <div class="item">
        <div class="row">
          <span class="name">${escapeHtml(formatQty(it.qty))}x ${escapeHtml(it.name)}</span>
          <span class="num">${escapeHtml(formatIdr(it.total))}</span>
        </div>
        ${it.mods ? `<div class="mods">+ ${escapeHtml(it.mods)}</div>` : ''}
      </div>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Struk ${escapeHtml(receipt.orderNumber)}</title>
<style>
  @page { size: ${width} auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    color: #000;
    font-family: "IBM Plex Mono", "Courier New", Courier, monospace;
    font-size: ${baseFont};
    line-height: 1.35;
  }
  .ticket {
    width: ${bodyWidth};
    margin: 0 auto;
    padding: ${is58 ? '3mm 1.5mm' : '4mm 2mm'};
  }
  .center { text-align: center; }
  .title { font-size: ${titleFont}; font-weight: 700; margin: 0 0 2px; }
  .muted { font-size: ${is58 ? '9px' : '10px'}; }
  .hr { border-top: 1px dashed #000; margin: 5px 0; }
  .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; }
  .name { flex: 1; word-break: break-word; }
  .num { white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; }
  .item { margin-bottom: 3px; }
  .mods { font-size: ${is58 ? '8.5px' : '9.5px'}; padding-left: 8px; }
  .total { font-size: ${is58 ? '12px' : '13px'}; font-weight: 700; margin-top: 3px; }
  .badge { font-weight: 700; margin-top: 3px; font-size: 9.5px; }
  .footer { margin-top: 6px; font-size: ${is58 ? '9px' : '10px'}; }
</style>
</head>
<body>
  <div class="ticket">
    <div class="center">
      ${receipt.receiptHeader ? `<div class="muted">${escapeHtml(receipt.receiptHeader)}</div>` : ''}
      <p class="title">${escapeHtml(receipt.outletName)}</p>
      ${receipt.outletAddress ? `<div class="muted">${escapeHtml(receipt.outletAddress)}</div>` : ''}
      ${receipt.outletPhone ? `<div class="muted">Tel: ${escapeHtml(receipt.outletPhone)}</div>` : ''}
    </div>
    <div class="hr"></div>
    <div>
      <div class="row"><span>No</span><span class="num">${escapeHtml(receipt.orderNumber)}</span></div>
      <div class="row"><span>Tgl</span><span class="num">${escapeHtml(formatDateTime(receipt.createdAt))}</span></div>
      ${receipt.cashierName ? `<div class="row"><span>Kasir</span><span class="num">${escapeHtml(receipt.cashierName)}</span></div>` : ''}
      ${receipt.customerName ? `<div class="row"><span>Pelanggan</span><span class="num">${escapeHtml(receipt.customerName)}</span></div>` : ''}
      ${receipt.isOfflineQueued ? `<div class="center badge">[ ANTREAN OFFLINE ]</div>` : ''}
    </div>
    <div class="hr"></div>
    ${itemsHtml}
    <div class="hr"></div>
    <div class="row"><span>Subtotal</span><span class="num">${escapeHtml(formatIdr(receipt.subtotal))}</span></div>
    ${receipt.discountAmount > 0 ? `<div class="row"><span>Diskon</span><span class="num">-${escapeHtml(formatIdr(receipt.discountAmount))}</span></div>` : ''}
    <div class="row"><span>Pajak${receipt.taxRatePercent ? ` (${escapeHtml(receipt.taxRatePercent)}%)` : ''}</span><span class="num">${escapeHtml(formatIdr(receipt.taxAmount))}</span></div>
    <div class="hr"></div>
    <div class="row total"><span>TOTAL</span><span class="num">${escapeHtml(formatIdr(receipt.grandTotal))}</span></div>
    <div class="row"><span>${escapeHtml(receipt.paymentName)}</span><span class="num">${escapeHtml(formatIdr(receipt.amountTendered))}</span></div>
    <div class="row"><span>Kembali</span><span class="num">${escapeHtml(formatIdr(receipt.changeAmount))}</span></div>
    <div class="hr"></div>
    <div class="center footer">${escapeHtml(receipt.footer || 'Terima kasih atas kunjungan Anda!')}</div>
  </div>
</body>
</html>`;

  printHtmlViaIframe(html);
}

// ============================================================
// SHARED A4 DOCUMENT CHROME (SAP HORIZON PRINT STYLE)
// ============================================================

function wrapA4Document(title: string, bodyHtml: string, company?: MvpCompany | null): string {
  const compName = company?.legalName || company?.name || 'FnB Coffee BOS';
  const compMeta = [company?.address, company?.phone ? `Tel: ${company.phone}` : '', company?.npwp ? `NPWP: ${company.npwp}` : '']
    .filter(Boolean)
    .join(' · ');

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Manrope", "Segoe UI", Arial, sans-serif;
    color: #1D2D3E;
    font-size: 11px;
    line-height: 1.45;
    background: #fff;
  }
  .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2.5px solid #0064D9;
    padding-bottom: 10px;
    margin-bottom: 16px;
  }
  .brand { font-size: 16px; font-weight: 800; color: #003A80; margin: 0; }
  .brand-sub { font-size: 9.5px; color: #556B82; margin: 2px 0 0; }
  .doc-title-box { text-align: right; }
  .doc-title { font-size: 14px; font-weight: 800; color: #1D2D3E; margin: 0; letter-spacing: 0.02em; text-transform: uppercase; }
  .doc-no { font-family: "IBM Plex Mono", monospace; font-size: 11px; color: #0064D9; font-weight: 700; margin-top: 2px; }
  .meta-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 16px;
    background: #F6F8FB;
    border: 1px solid #D4DCE4;
    border-radius: 6px;
    padding: 10px 12px;
  }
  .meta-label { font-size: 9.5px; color: #556B82; text-transform: uppercase; letter-spacing: 0.04em; font-weight: 700; margin: 0 0 2px; }
  .meta-val { font-size: 11px; font-weight: 600; color: #1D2D3E; margin: 0; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
  th {
    background: #EEF2F7;
    color: #3E5469;
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    text-align: left;
    padding: 6px 8px;
    border-top: 1px solid #C8D3DF;
    border-bottom: 1px solid #C8D3DF;
  }
  td {
    padding: 6px 8px;
    border-bottom: 1px solid #E5EAF0;
    font-size: 10.5px;
    vertical-align: top;
  }
  .right { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .mono { font-family: "IBM Plex Mono", monospace; }
  .totals {
    margin-left: auto;
    width: 260px;
    border: 1px solid #D4DCE4;
    border-radius: 6px;
    overflow: hidden;
  }
  .totals .t-row {
    display: flex;
    justify-content: space-between;
    padding: 5px 10px;
    font-size: 10.5px;
    border-bottom: 1px solid #EAEFF4;
  }
  .totals .t-grand {
    background: #EBF4FF;
    color: #003A80;
    font-size: 12px;
    font-weight: 800;
    border-bottom: none;
  }
  .sig-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 18px;
    margin-top: 32px;
    page-break-inside: avoid;
  }
  .sig-box { text-align: center; }
  .sig-label { font-size: 9.5px; color: #556B82; font-weight: 700; margin-bottom: 48px; }
  .sig-line { border-top: 1px solid #435A70; padding-top: 4px; font-size: 10px; font-weight: 600; }
  .status-badge {
    display: inline-block;
    padding: 2px 7px;
    font-size: 9.5px;
    font-weight: 700;
    border-radius: 4px;
    border: 1px solid #CBD5E1;
    background: #F1F5F9;
    text-transform: uppercase;
  }
  .status-ok { background: #F3FAF4; border-color: #BDDDC3; color: #256F3A; }
  .status-warn { background: #FFF2F2; border-color: #F4C0C0; color: #AA0808; }
  .note-box {
    margin-top: 12px;
    padding: 8px 10px;
    background: #FFF7EE;
    border: 1px solid #F4CCA2;
    border-radius: 4px;
    font-size: 9.5px;
    color: #8E3A00;
  }
  .slip-card {
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    padding: 14px;
    margin-bottom: 18px;
    page-break-inside: avoid;
  }
  .slip-cols {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .net-banner {
    margin-top: 10px;
    padding: 8px 12px;
    background: #F3FAF4;
    border: 1px solid #BDDDC3;
    border-radius: 6px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 800;
    font-size: 12.5px;
    color: #256F3A;
  }
</style>
</head>
<body>
  <div class="doc-header">
    <div>
      <p class="brand">${escapeHtml(compName)}</p>
      ${compMeta ? `<p class="brand-sub">${escapeHtml(compMeta)}</p>` : ''}
    </div>
    <div class="doc-title-box">
      <p class="doc-title">${escapeHtml(title)}</p>
      <p class="brand-sub">Dicetak: ${escapeHtml(formatDateTime(new Date().toISOString()))}</p>
    </div>
  </div>
  ${bodyHtml}
</body>
</html>`;
}

// ============================================================
// PURCHASE ORDER (PO) TEMPLATE
// ============================================================

export interface PrintablePo {
  poNumber: string;
  supplierName: string;
  outletName: string;
  warehouseName: string;
  status: string;
  expectedDeliveryDate: string;
  taxRatePercent: string | number;
  grandTotal: string | number;
  items: {
    ingredientName: string;
    quantity: string | number;
    receivedQty: string | number;
    uomCode: string;
    unitPrice: string | number;
    lineTotal: string | number;
  }[];
}

export function printPurchaseOrder(po: PrintablePo, company?: MvpCompany | null): void {
  const subtotal = po.items.reduce((s, it) => s + Number(it.lineTotal || 0), 0);
  const taxPct = Number(po.taxRatePercent || 0);
  const taxAmt = Math.max(0, Number(po.grandTotal || 0) - subtotal);

  const rows = po.items
    .map(
      (it, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(it.ingredientName)}</strong></td>
        <td class="right">${escapeHtml(formatQty(it.quantity))} ${escapeHtml(it.uomCode)}</td>
        <td class="right">${escapeHtml(formatQty(it.receivedQty))} ${escapeHtml(it.uomCode)}</td>
        <td class="right">${escapeHtml(formatIdr(it.unitPrice))}</td>
        <td class="right"><strong>${escapeHtml(formatIdr(it.lineTotal))}</strong></td>
      </tr>`
    )
    .join('');

  const body = `
    <div class="meta-grid">
      <div>
        <p class="meta-label">Nomor Purchase Order</p>
        <p class="meta-val mono">${escapeHtml(po.poNumber)}</p>
        <p class="meta-label" style="margin-top:8px;">Supplier / Vendor</p>
        <p class="meta-val">${escapeHtml(po.supplierName)}</p>
      </div>
      <div>
        <p class="meta-label">Outlet & Gudang Tujuan</p>
        <p class="meta-val">${escapeHtml(po.outletName)} — ${escapeHtml(po.warehouseName)}</p>
        <p class="meta-label" style="margin-top:8px;">Estimasi Pengiriman & Status</p>
        <p class="meta-val">${escapeHtml(po.expectedDeliveryDate)} &nbsp;<span class="status-badge">${escapeHtml(po.status)}</span></p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:32px;">No</th>
          <th>Nama Bahan / Item</th>
          <th class="right">Qty Pesan</th>
          <th class="right">Diterima</th>
          <th class="right">Harga Satuan</th>
          <th class="right">Subtotal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <div class="t-row"><span>Subtotal</span><span class="right">${escapeHtml(formatIdr(subtotal))}</span></div>
      <div class="t-row"><span>Pajak (${escapeHtml(taxPct)}%)</span><span class="right">${escapeHtml(formatIdr(taxAmt))}</span></div>
      <div class="t-row t-grand"><span>Total PO</span><span class="right">${escapeHtml(formatIdr(po.grandTotal))}</span></div>
    </div>

    <div class="sig-grid">
      <div class="sig-box"><div class="sig-label">Disiapkan Oleh</div><div class="sig-line">Tim Procurement</div></div>
      <div class="sig-box"><div class="sig-label">Disetujui Oleh</div><div class="sig-line">Manajer / Pemilik</div></div>
      <div class="sig-box"><div class="sig-label">Diterima Supplier</div><div class="sig-line">${escapeHtml(po.supplierName)}</div></div>
    </div>`;

  printHtmlViaIframe(wrapA4Document(`Purchase Order · ${po.poNumber}`, body, company));
}

// ============================================================
// SUPPLIER INVOICE / 3-WAY MATCH TEMPLATE
// ============================================================

export interface PrintableInvoice {
  invoiceNumber: string;
  poNumber: string;
  grNumber: string;
  supplierName: string;
  invoiceDate: string;
  poAmount: string | number;
  receivedAmount: string | number;
  invoicedAmount: string | number;
  varianceAmount: string | number;
  matchStatus: string;
}

export function printSupplierInvoice(inv: PrintableInvoice, company?: MvpCompany | null): void {
  const matched = inv.matchStatus === 'matched';
  const body = `
    <div class="meta-grid">
      <div>
        <p class="meta-label">No. Invoice Supplier</p>
        <p class="meta-val mono">${escapeHtml(inv.invoiceNumber)}</p>
        <p class="meta-label" style="margin-top:8px;">Supplier</p>
        <p class="meta-val">${escapeHtml(inv.supplierName)}</p>
      </div>
      <div>
        <p class="meta-label">Tanggal Invoice</p>
        <p class="meta-val">${escapeHtml(inv.invoiceDate)}</p>
        <p class="meta-label" style="margin-top:8px;">Status 3-Way Match</p>
        <p class="meta-val">
          <span class="status-badge ${matched ? 'status-ok' : 'status-warn'}">
            ${matched ? 'COCOK (MATCHED)' : 'SELISIH TERDETEKSI'}
          </span>
        </p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Dokumen Referensi</th>
          <th>Nomor Dokumen</th>
          <th class="right">Nilai Tercatat</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Purchase Order (PO)</td>
          <td class="mono">${escapeHtml(inv.poNumber)}</td>
          <td class="right">${escapeHtml(formatIdr(inv.poAmount))}</td>
        </tr>
        <tr>
          <td>Penerimaan Barang (GR)</td>
          <td class="mono">${escapeHtml(inv.grNumber || '-')}</td>
          <td class="right">${escapeHtml(formatIdr(inv.receivedAmount))}</td>
        </tr>
        <tr>
          <td><strong>Tagihan Invoice Supplier</strong></td>
          <td class="mono"><strong>${escapeHtml(inv.invoiceNumber)}</strong></td>
          <td class="right"><strong>${escapeHtml(formatIdr(inv.invoicedAmount))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="t-row"><span>Total Invoice</span><span class="right">${escapeHtml(formatIdr(inv.invoicedAmount))}</span></div>
      <div class="t-row ${matched ? '' : 't-grand'}"><span>Selisih Rekonsiliasi</span><span class="right">${escapeHtml(formatIdr(inv.varianceAmount))}</span></div>
    </div>

    ${
      !matched
        ? `<div class="note-box"><strong>Perhatian:</strong> Terdapat selisih nominal antara dokumen PO, penerimaan barang (GR), dan faktur supplier. Wajib konfirmasi sebelum pelunasan AP.</div>`
        : ''
    }

    <div class="sig-grid">
      <div class="sig-box"><div class="sig-label">Verifikasi AP / Gudang</div><div class="sig-line">Staff Finance</div></div>
      <div class="sig-box"><div class="sig-label">Mengetahui</div><div class="sig-line">Manajer Keuangan</div></div>
      <div class="sig-box"><div class="sig-label">Otorisasi Bayar</div><div class="sig-line">Pemilik / Direktur</div></div>
    </div>`;

  printHtmlViaIframe(wrapA4Document(`Faktur 3-Way Match · ${inv.invoiceNumber}`, body, company));
}

// ============================================================
// PAYROLL SLIP TEMPLATE (SINGLE OR FULL RUN)
// ============================================================

export interface PrintablePayrollRun {
  runNumber: string;
  periodCode: string;
  startDate?: string;
  endDate?: string;
  status: string;
}

export interface PrintablePayrollLine {
  employeeName: string;
  employeeCode?: string;
  outletName: string;
  daysPresent: number;
  lateMinutes?: number;
  basicSalary: string | number;
  allowancesTotal: string | number;
  overtimePay?: string | number;
  serviceChargePay?: string | number;
  grossPay: string | number;
  bpjsDeduction: string | number;
  taxDeduction: string | number;
  lateDeduction?: string | number;
  otherDeduction?: string | number;
  totalDeduction: string | number;
  netPay: string | number;
}

export function printPayrollSlips(
  run: PrintablePayrollRun,
  lines: PrintablePayrollLine[],
  company?: MvpCompany | null
): void {
  const slipsHtml = lines
    .map(
      (l) => `
      <div class="slip-card">
        <div class="meta-grid" style="margin-bottom:10px;">
          <div>
            <p class="meta-label">Nama Karyawan</p>
            <p class="meta-val">${escapeHtml(l.employeeName)} ${l.employeeCode ? `<span class="mono" style="font-size:10px;color:#556B82;">(${escapeHtml(l.employeeCode)})</span>` : ''}</p>
            <p class="meta-label" style="margin-top:6px;">Unit / Outlet</p>
            <p class="meta-val">${escapeHtml(l.outletName)}</p>
          </div>
          <div>
            <p class="meta-label">Periode & Nomor Run</p>
            <p class="meta-val">${escapeHtml(run.periodCode)} · <span class="mono">${escapeHtml(run.runNumber)}</span></p>
            <p class="meta-label" style="margin-top:6px;">Kehadiran</p>
            <p class="meta-val">${escapeHtml(l.daysPresent)} hari hadir${l.lateMinutes ? ` · ${escapeHtml(l.lateMinutes)} mnt telat` : ''}</p>
          </div>
        </div>

        <div class="slip-cols">
          <table>
            <thead><tr><th colspan="2">Pendapatan</th></tr></thead>
            <tbody>
              <tr><td>Gaji Pokok</td><td class="right">${escapeHtml(formatIdr(l.basicSalary))}</td></tr>
              <tr><td>Tunjangan &amp; Uang Makan</td><td class="right">${escapeHtml(formatIdr(l.allowancesTotal))}</td></tr>
              ${Number(l.overtimePay || 0) > 0 ? `<tr><td>Lembur</td><td class="right">${escapeHtml(formatIdr(l.overtimePay))}</td></tr>` : ''}
              ${Number(l.serviceChargePay || 0) > 0 ? `<tr><td>Service Charge</td><td class="right">${escapeHtml(formatIdr(l.serviceChargePay))}</td></tr>` : ''}
              <tr style="font-weight:700;background:#F8FAFC;"><td>Total Gross Pay</td><td class="right">${escapeHtml(formatIdr(l.grossPay))}</td></tr>
            </tbody>
          </table>

          <table>
            <thead><tr><th colspan="2">Potongan</th></tr></thead>
            <tbody>
              <tr><td>BPJS (Konfigurasi)</td><td class="right">${escapeHtml(formatIdr(l.bpjsDeduction))}</td></tr>
              <tr><td>PPh 21 (Konfigurasi)</td><td class="right">${escapeHtml(formatIdr(l.taxDeduction))}</td></tr>
              ${Number(l.lateDeduction || 0) > 0 ? `<tr><td>Potongan Keterlambatan</td><td class="right">${escapeHtml(formatIdr(l.lateDeduction))}</td></tr>` : ''}
              ${Number(l.otherDeduction || 0) > 0 ? `<tr><td>Potongan Lainnya</td><td class="right">${escapeHtml(formatIdr(l.otherDeduction))}</td></tr>` : ''}
              <tr style="font-weight:700;background:#F8FAFC;"><td>Total Potongan</td><td class="right">${escapeHtml(formatIdr(l.totalDeduction))}</td></tr>
            </tbody>
          </table>
        </div>

        <div class="net-banner">
          <span>TAKE HOME PAY (GAJI BERSIH)</span>
          <span class="right">${escapeHtml(formatIdr(l.netPay))}</span>
        </div>
        <p style="font-size:9px;color:#556B82;margin:6px 0 0;">
          Catatan: Tarif BPJS dan PPh 21 mengikuti parameter konfigurasi karyawan pada sistem. Status payroll: ${escapeHtml(run.status.toUpperCase())}.
        </p>
      </div>`
    )
    .join('');

  printHtmlViaIframe(
    wrapA4Document(`Slip Gaji Digital · ${run.periodCode} (${run.runNumber})`, slipsHtml, company)
  );
}
