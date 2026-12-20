import { FormEvent, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import {
  getStudioProfile,
  getSupabaseConfig,
  isSupabaseConfigured,
  saveStudioProfile,
  updateSupabaseConfig,
} from '../../lib/config';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const initialSb = getSupabaseConfig();
  const initialStudio = getStudioProfile();

  const [sbUrl, setSbUrl] = useState(initialSb.url);
  const [sbKey, setSbKey] = useState(initialSb.anonKey);
  const [connected, setConnected] = useState(isSupabaseConfigured());

  const [phone, setPhone] = useState(initialStudio.phone);
  const [directContact, setDirectContact] = useState(initialStudio.directContact);
  const [email, setEmail] = useState(initialStudio.email);
  const [address, setAddress] = useState(initialStudio.address);

  const saveDb = (e: FormEvent) => {
    e.preventDefault();
    updateSupabaseConfig(sbUrl, sbKey);
    setConnected(isSupabaseConfigured());
    showToast('Database settings saved', 'success');
  };

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    saveStudioProfile({ phone, directContact, email, address });
    showToast('Studio profile updated', 'success');
  };

  return (
    <AdminLayout title="Settings">
      <div className="admin-settings-grid">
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
              <input type="url" className="admin-input" placeholder="https://xxxx.supabase.co" value={sbUrl} onChange={(e) => setSbUrl(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Anon Public Key</label>
              <textarea className="admin-textarea" rows={3} placeholder="eyJhbGciOi..." value={sbKey} onChange={(e) => setSbKey(e.target.value)} />
            </div>
            <button type="submit" className="a-btn a-btn-primary">Save Connection</button>
          </form>
        </div>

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
