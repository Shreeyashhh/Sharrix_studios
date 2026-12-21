import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { formatDurationLabel, formatINR } from '../../lib/booking-math';
import { buildDirectMessageUrl, getStudioProfile } from '../../lib/config';
import { generateInvoicePdfBlob, shareInvoicePdfToClient, triggerPdfDownload } from '../../lib/invoice-pdf';
import {
  getAllInvoices,
  getSignedInvoiceUrl,
  InvoiceRecord,
  markInvoiceResent,
  storeInvoicePdf,
} from '../../lib/supabase';
import { IconClose, IconDownload, IconEye, IconMessage, IconSearch } from '../../components/Icons';

export function AdminInvoicesPage() {
  const { showToast } = useToast();
  const studio = useMemo(() => getStudioProfile(), []);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [search, setSearch] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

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
    <AdminLayout title="Invoices">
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
                        {inv.session_date} &bull; {inv.session_time_slot} ({formatDurationLabel(inv.duration_hours)})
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
    </AdminLayout>
  );
}
