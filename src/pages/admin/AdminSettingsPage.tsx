import { FormEvent, useEffect, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { isValidUpiId } from '../../lib/booking-math';
import {
  getStudioProfile,
  getSupabaseConfig,
  isSupabaseConfigured,
  saveStudioProfile,
  updateSupabaseConfig,
} from '../../lib/config';
import { fetchPaymentConfigRemote, savePaymentConfigRemote } from '../../lib/supabase';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const initialSb = getSupabaseConfig();
  const initialStudio = getStudioProfile();

  const [sbUrl, setSbUrl] = useState(initialSb.url);
  const [sbKey, setSbKey] = useState(initialSb.anonKey);
  const [connected, setConnected] = useState(isSupabaseConfigured());

  const [upiId, setUpiId] = useState(initialStudio.payment.upiId);
  const [businessName, setBusinessName] = useState(initialStudio.payment.businessName);
  const [hourlyRate, setHourlyRate] = useState(String(initialStudio.payment.hourlyRate));
  const [taxPercent, setTaxPercent] = useState(String(initialStudio.payment.taxPercent));
  const [gstin, setGstin] = useState(initialStudio.payment.gstin);
  const [invoicePrefix, setInvoicePrefix] = useState(initialStudio.payment.invoicePrefix);
  const [savingPay, setSavingPay] = useState(false);

  const [phone, setPhone] = useState(initialStudio.phone);
  const [directContact, setDirectContact] = useState(initialStudio.directContact);
  const [email, setEmail] = useState(initialStudio.email);
  const [address, setAddress] = useState(initialStudio.address);

  useEffect(() => {
    fetchPaymentConfigRemote().then((cfg) => {
      setUpiId(cfg.upiId);
      setBusinessName(cfg.businessName);
      setHourlyRate(String(cfg.hourlyRate));
      setTaxPercent(String(cfg.taxPercent));
      setGstin(cfg.gstin);
      setInvoicePrefix(cfg.invoicePrefix);
    });
  }, []);

  const saveDb = (e: FormEvent) => {
    e.preventDefault();
    updateSupabaseConfig(sbUrl, sbKey);
    setConnected(isSupabaseConfigured());
    showToast('Database settings saved', 'success');
  };

  const savePayments = async (e: FormEvent) => {
    e.preventDefault();
    if (upiId.trim() && !isValidUpiId(upiId)) {
      showToast('Please enter a valid UPI ID (example: sharrix@okhdfcbank)', 'warning');
      return;
    }
    const rateNum = Number(hourlyRate);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      showToast('Hourly rate must be greater than 0', 'warning');
      return;
    }
    const taxNum = Math.max(0, Math.min(100, Number(taxPercent) || 0));

    setSavingPay(true);
    try {
      await savePaymentConfigRemote({
        upiId: upiId.trim(),
        businessName: businessName.trim() || 'Sharrix Studios',
        hourlyRate: rateNum,
        taxPercent: taxNum,
        gstin: gstin.trim().toUpperCase(),
        invoicePrefix: (invoicePrefix.trim() || 'SHX-INV').toUpperCase(),
      });
      showToast('UPI, pricing & invoice settings saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save payment settings', 'error');
    } finally {
      setSavingPay(false);
    }
  };

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    saveStudioProfile({ phone, directContact, email, address });
    showToast('Studio profile updated', 'success');
  };

  return (
    <AdminLayout title="Settings">
      <div className="admin-settings-grid">
        {/* UPI & Invoicing Card */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">UPI QR, Pricing &amp; Invoicing</h3>
            <span className={`status-pill ${isValidUpiId(upiId) ? 'confirmed' : 'pending'}`}>
              {isValidUpiId(upiId) ? 'UPI Ready' : 'UPI ID Needed'}
            </span>
          </div>
          <form onSubmit={savePayments}>
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="set-upi-id">Studio UPI ID *</label>
              <input
                id="set-upi-id"
                className="admin-input"
                placeholder="7507726146@okbizaxis"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="set-upi-name">Business Display Name</label>
              <input
                id="set-upi-name"
                className="admin-input"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </div>
            <div className="form-row">
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="set-rate">Hourly Rate (INR)</label>
                <input
                  id="set-rate"
                  type="number"
                  min="1"
                  className="admin-input"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="set-tax">Tax / GST % (Optional)</label>
                <input
                  id="set-tax"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  className="admin-input"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="set-prefix">Invoice Prefix</label>
                <input
                  id="set-prefix"
                  className="admin-input"
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label" htmlFor="set-gstin">GSTIN (Optional)</label>
                <input
                  id="set-gstin"
                  className="admin-input"
                  placeholder="Optional"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="a-btn a-btn-primary" disabled={savingPay}>
              {savingPay ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </form>
        </div>

        {/* Database Card */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Database Connection</h3>
            <span className={`status-pill ${connected ? 'confirmed' : 'pending'}`}>
              {connected ? 'Connected' : 'Local Mode'}
            </span>
          </div>
          <form onSubmit={saveDb}>
            <div className="admin-form-group">
              <label className="admin-form-label">Supabase Project URL</label>
              <input
                type="url"
                className="admin-input"
                placeholder="https://xxxx.supabase.co"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Anon Public Key</label>
              <textarea
                className="admin-textarea"
                rows={3}
                placeholder="eyJhbGciOi..."
                value={sbKey}
                onChange={(e) => setSbKey(e.target.value)}
              />
            </div>
            <button type="submit" className="a-btn a-btn-primary">Save Connection</button>
          </form>
        </div>

        {/* Studio Details Card */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Studio Details</h3>
          </div>
          <form onSubmit={saveProfile}>
            <div className="admin-form-group">
              <label className="admin-form-label">Display Phone</label>
              <input className="admin-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Direct Message Number (digits with country code)</label>
              <input className="admin-input" value={directContact} onChange={(e) => setDirectContact(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Email</label>
              <input type="email" className="admin-input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Studio Address</label>
              <textarea className="admin-textarea" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <button type="submit" className="a-btn a-btn-primary">Save Details</button>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
