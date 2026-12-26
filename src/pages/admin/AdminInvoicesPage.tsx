import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { formatDurationLabel, formatINR, parseCustomDuration } from '../../lib/booking-math';
import { buildDirectMessageUrl, getStudioProfile } from '../../lib/config';
import { generateInvoicePdfBlob, shareInvoicePdfToClient, triggerPdfDownload } from '../../lib/invoice-pdf';
import {
  createCustomInvoice,
  getAllInvoices,
  getSignedInvoiceUrl,
  InvoiceRecord,
  markInvoiceResent,
  storeInvoicePdf,
} from '../../lib/supabase';
import { IconClose, IconDownload, IconEye, IconMessage, IconPlus, IconSearch } from '../../components/Icons';

export function AdminInvoicesPage() {
  const { showToast } = useToast();
  const studio = useMemo(() => getStudioProfile(), []);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [search, setSearch] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [creatingCustom, setCreatingCustom] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  const [customForm, setCustomForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    service_name: 'Music Production — Custom Project',
    booking_reference: '',
    invoice_number: '',
    invoice_date: todayStr,
    session_date: todayStr,
    session_time_slot: 'Custom',
    session_end_time: 'Custom',
    duration_hours: '1',
    hourly_rate: '5000',
    tax_percent: '0',
    payment_status: 'PAID',
    amount_paid: '',
    transaction_reference: '',
  });

  const customCalc = useMemo(() => {
    const parsed = parseCustomDuration(customForm.duration_hours);
    const qty = parsed.hours;
    const rate = Math.max(0, Number(customForm.hourly_rate) || 0);
    const taxPct = Math.max(0, Math.min(100, Number(customForm.tax_percent) || 0));
    const subtotal = Math.round(qty * rate * 100) / 100;
    const tax = Math.round(subtotal * (taxPct / 100) * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;
    return { qty, label: parsed.label, rate, taxPct, subtotal, tax, total };
  }, [customForm.duration_hours, customForm.hourly_rate, customForm.tax_percent]);

  const handleCreateCustomInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.customer_name.trim() || !customForm.customer_phone.trim()) {
      showToast('Customer name and WhatsApp number are required.', 'error');
      return;
    }
    setCreatingCustom(true);
    try {
      const inv = await createCustomInvoice({
        invoice_number: customForm.invoice_number,
        invoice_date: customForm.invoice_date,
        customer_name: customForm.customer_name,
        customer_phone: customForm.customer_phone,
        customer_email: customForm.customer_email,
        service_name: customForm.service_name,
        booking_reference: customForm.booking_reference,
        session_date: customForm.session_date,
        session_time_slot: customForm.session_time_slot,
        session_end_time: customForm.session_end_time,
        duration_hours: customCalc.qty,
        duration_label: customCalc.label,
        hourly_rate: customCalc.rate,
        tax_percent: customCalc.taxPct,
        payment_status: customForm.payment_status,
        amount_paid: customForm.amount_paid ? Number(customForm.amount_paid) : undefined,
        transaction_reference: customForm.transaction_reference,
      });
      setCustomOpen(false);
      await load();
      const blob = await generateInvoicePdfBlob(inv);
      const url = URL.createObjectURL(blob);
      setPreviewTitle(`${inv.invoice_number} — ${inv.customer_name}`);
      setPreviewUrl(url);
      showToast(`Custom invoice ${inv.invoice_number} created!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create custom invoice', 'error');
    } finally {
      setCreatingCustom(false);
    }
  };

  const load = useCallback(async () => {
    try {
      setInvoices(await getAllInvoices());
    } catch {
      showToast('Could not load invoices', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return invoices.filter(
      (i) =>
        !q ||
        i.invoice_number.toLowerCase().includes(q) ||
        i.booking_reference.toLowerCase().includes(q) ||
        i.customer_name.toLowerCase().includes(q) ||
        i.customer_phone.includes(q) ||
        i.transaction_reference.toLowerCase().includes(q)
    );
  }, [invoices, search]);

  const closePreview = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const handlePreview = async (inv: InvoiceRecord) => {
    setBusyId(inv.id);
    try {
      let url = inv.storage_path ? await getSignedInvoiceUrl(inv.storage_path) : null;
      if (!url) {
        const blob = await generateInvoicePdfBlob(inv);
        url = URL.createObjectURL(blob);
      }
      setPreviewTitle(`${inv.invoice_number} — ${inv.customer_name}`);
      setPreviewUrl(url);
    } catch {
      showToast('Could not preview PDF invoice', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownload = async (inv: InvoiceRecord) => {
    setBusyId(inv.id);
    try {
      const blob = await generateInvoicePdfBlob(inv);
      if (!inv.storage_path) {
        await storeInvoicePdf(inv, blob);
      }
      triggerPdfDownload(blob, `${inv.invoice_number}.pdf`);
      showToast(`Downloaded ${inv.invoice_number}.pdf`, 'success');
    } catch {
      showToast('Could not generate PDF download', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleResend = async (inv: InvoiceRecord) => {
    setBusyId(inv.id);
    try {
      const blob = await generateInvoicePdfBlob(inv);
      let signedLink: string | null = null;
      if (inv.storage_path) {
        signedLink = await getSignedInvoiceUrl(inv.storage_path);
      } else {
        const path = await storeInvoicePdf(inv, blob);
        if (path) signedLink = await getSignedInvoiceUrl(path);
      }

      const msg = `Hello ${inv.customer_name}, thank you for recording with ${studio.name}!
Here are your verified PDF invoice details:
Invoice No: ${inv.invoice_number}
Booking ID: ${inv.booking_reference}
Service: ${inv.service_name}
Session: ${inv.session_date}, ${inv.session_time_slot} - ${inv.session_end_time} (${formatDurationLabel(inv.duration_hours)})
Hourly Rate: ${formatINR(inv.hourly_rate)}/hr
Total Paid: ${formatINR(inv.amount_paid, true)}
Verified UTR: ${inv.transaction_reference}
Status: ${inv.payment_status}${signedLink ? `\nDownload PDF Invoice (24h link): ${signedLink}` : '\n(PDF invoice attached with this message.)'}`;

      const outcome = await shareInvoicePdfToClient({
        invoice: inv,
        pdfBlob: blob,
        studioName: studio.name,
        signedUrl: signedLink,
        whatsappUrl: buildDirectMessageUrl(inv.customer_phone, msg),
      });
      if (outcome !== 'cancelled') {
        await markInvoiceResent(inv.id);
        await load();
        showToast(
          outcome === 'shared'
            ? `Shared ${inv.invoice_number}.pdf`
            : `${inv.invoice_number}.pdf downloaded — attach it in the opened WhatsApp chat.`,
          'success'
        );
      }
    } catch {
      showToast('Could not send PDF invoice', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      title="Invoices"
      topbarRight={
        <button
          type="button"
          className="a-btn a-btn-primary"
          onClick={() => setCustomOpen(true)}
        >
          <IconPlus size={14} />
          <span>Create Custom Invoice</span>
        </button>
      }
    >
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">Invoice History</h3>
            <p className="admin-card-sub">
              One unique A4 PDF invoice per verified payment. Duplicates are prevented automatically.
            </p>
          </div>
          <div className="search-wrap" style={{ minWidth: '240px' }}>
            <IconSearch size={15} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search invoice, booking, UTR..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Invoice No</th>
                <th>Client</th>
                <th>Booking &amp; Session</th>
                <th>Amount Paid</th>
                <th>UTR / Ref</th>
                <th>Resent</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}>
                    No invoices generated yet. Verify a booking payment to issue the first invoice.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <div className="ref-cell">{inv.invoice_number}</div>
                      <div className="muted-cell">{inv.invoice_date}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.customer_name}</div>
                      <div className="muted-cell">{inv.customer_phone}</div>
                    </td>
                    <td>
                      <div>{inv.booking_reference}</div>
                      <div className="muted-cell">
                        {inv.session_date} &bull; {inv.session_time_slot} ({inv.duration_label || formatDurationLabel(inv.duration_hours)})
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                        {formatINR(inv.amount_paid, true)}
                      </div>
                      <span className="status-pill confirmed">{inv.payment_status}</span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>
                      {inv.transaction_reference}
                    </td>
                    <td className="muted-cell">
                      {inv.resent_count > 0 ? `${inv.resent_count}x` : '—'}
                    </td>
                    <td>
                      <div className="action-btn-row">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Preview PDF"
                          disabled={busyId === inv.id}
                          onClick={() => handlePreview(inv)}
                        >
                          <IconEye size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Download PDF"
                          disabled={busyId === inv.id}
                          onClick={() => handleDownload(inv)}
                        >
                          <IconDownload size={15} />
                        </button>
                        <button
                          type="button"
                          className="a-btn a-btn-msg"
                          style={{ padding: '0.35rem 0.72rem', fontSize: '0.75rem' }}
                          disabled={busyId === inv.id}
                          onClick={() => handleResend(inv)}
                        >
                          <IconMessage size={13} />
                          <span>{inv.resent_count > 0 ? 'Resend Invoice' : 'Send Invoice'}</span>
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

      {previewUrl && (
        <div className="admin-modal-backdrop" onClick={closePreview}>
          <div
            className="admin-modal-card"
            style={{ maxWidth: '880px', height: '88svh', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>{previewTitle}</h3>
              <button type="button" className="icon-btn" onClick={closePreview}>
                <IconClose size={16} />
              </button>
            </div>
            <iframe
              src={previewUrl}
              title="PDF Invoice Preview"
              style={{ flex: 1, width: '100%', border: '1px solid var(--a-border)', borderRadius: '10px', background: '#FFF' }}
            />
          </div>
        </div>
      )}

      {/* Custom Invoice Builder Modal */}
      {customOpen && (
        <div className="admin-modal-backdrop" onClick={() => setCustomOpen(false)}>
          <div
            className="admin-modal-card"
            style={{ maxWidth: '640px', maxHeight: '90svh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>Create Custom Invoice</h3>
              <button type="button" className="icon-btn" onClick={() => setCustomOpen(false)}>
                <IconClose size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomInvoice}>
              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Client Name *</label>
                  <input
                    required
                    className="admin-input"
                    placeholder="e.g. Rohan Deshmukh"
                    value={customForm.customer_name}
                    onChange={(e) => setCustomForm((f) => ({ ...f, customer_name: e.target.value }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">WhatsApp / Phone *</label>
                  <input
                    required
                    className="admin-input"
                    placeholder="+91 98765 43210"
                    value={customForm.customer_phone}
                    onChange={(e) => setCustomForm((f) => ({ ...f, customer_phone: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Email (Optional)</label>
                  <input
                    type="email"
                    className="admin-input"
                    value={customForm.customer_email}
                    onChange={(e) => setCustomForm((f) => ({ ...f, customer_email: e.target.value }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Invoice Date</label>
                  <input
                    type="date"
                    className="admin-input"
                    value={customForm.invoice_date}
                    onChange={(e) => setCustomForm((f) => ({ ...f, invoice_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label">Service / Description *</label>
                <input
                  required
                  className="admin-input"
                  placeholder="e.g. Full Song Production, Mixing & Mastering"
                  value={customForm.service_name}
                  onChange={(e) => setCustomForm((f) => ({ ...f, service_name: e.target.value }))}
                />
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Custom Time / Duration (e.g. 1:20, 1:30, 2)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. 1:20 or 1:30 or 2"
                    value={customForm.duration_hours}
                    onChange={(e) => setCustomForm((f) => ({ ...f, duration_hours: e.target.value }))}
                  />
                  <span style={{ fontSize: '0.73rem', color: 'var(--a-muted)', marginTop: '0.2rem', display: 'block' }}>
                    Parsed as: <strong>{customCalc.label}</strong>
                  </span>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Rate per Hour (INR)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="admin-input"
                    value={customForm.hourly_rate}
                    onChange={(e) => setCustomForm((f) => ({ ...f, hourly_rate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Start Time (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. 11:00 AM"
                    value={customForm.session_time_slot}
                    onChange={(e) => setCustomForm((f) => ({ ...f, session_time_slot: e.target.value }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">End Time (Optional)</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. 12:30 PM"
                    value={customForm.session_end_time}
                    onChange={(e) => setCustomForm((f) => ({ ...f, session_end_time: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Tax / GST %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    className="admin-input"
                    value={customForm.tax_percent}
                    onChange={(e) => setCustomForm((f) => ({ ...f, tax_percent: e.target.value }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Payment Status</label>
                  <select
                    className="admin-select"
                    value={customForm.payment_status}
                    onChange={(e) => setCustomForm((f) => ({ ...f, payment_status: e.target.value }))}
                  >
                    <option value="PAID">PAID</option>
                    <option value="PENDING">PENDING</option>
                    <option value="PARTIAL">PARTIAL</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Amount Paid (INR Optional)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="admin-input"
                    placeholder={`Default: ${customForm.payment_status === 'PAID' ? customCalc.total : 0}`}
                    value={customForm.amount_paid}
                    onChange={(e) => setCustomForm((f) => ({ ...f, amount_paid: e.target.value }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">UTR / Payment Reference</label>
                  <input
                    className="admin-input"
                    placeholder="e.g. 435612345678 / CASH"
                    value={customForm.transaction_reference}
                    onChange={(e) => setCustomForm((f) => ({ ...f, transaction_reference: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Custom Invoice No (Optional)</label>
                  <input
                    className="admin-input"
                    placeholder="Auto-generated if blank"
                    value={customForm.invoice_number}
                    onChange={(e) => setCustomForm((f) => ({ ...f, invoice_number: e.target.value }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Booking / Project Ref (Optional)</label>
                  <input
                    className="admin-input"
                    placeholder="Auto-generated if blank"
                    value={customForm.booking_reference}
                    onChange={(e) => setCustomForm((f) => ({ ...f, booking_reference: e.target.value }))}
                  />
                </div>
              </div>

              <div
                style={{
                  background: 'var(--a-card-subtle)',
                  border: '1px solid var(--a-border)',
                  borderRadius: '10px',
                  padding: '0.9rem 1.05rem',
                  marginBottom: '1rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <span style={{ fontSize: '0.84rem', color: 'var(--a-muted)' }}>
                  Subtotal: {formatINR(customCalc.subtotal, true)}
                  {customCalc.tax > 0 ? ` • Tax: ${formatINR(customCalc.tax, true)}` : ''}
                </span>
                <strong
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.15rem',
                    color: 'var(--a-accent)',
                  }}
                >
                  Total: {formatINR(customCalc.total, true)}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="a-btn a-btn-ghost" onClick={() => setCustomOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="a-btn a-btn-primary" disabled={creatingCustom}>
                  {creatingCustom ? 'Generating PDF...' : 'Generate Custom Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
