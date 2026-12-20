import { useEffect, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { fetchServices, saveLocalServices, ServiceItemRecord } from '../../lib/supabase';

export function AdminServicesPage() {
  const { showToast } = useToast();
  const [services, setServices] = useState<ServiceItemRecord[]>([]);

  useEffect(() => {
    fetchServices().then(setServices);
  }, []);

  const toggleActive = (id: string) => {
    setServices((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s));
      saveLocalServices(next);
      return next;
    });
    showToast('Service updated', 'success');
  };

  return (
    <AdminLayout title="Services">
      {services.map((s) => (
        <div className="admin-card" key={s.id} style={{ marginBottom: '1.15rem' }}>
          <div className="admin-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, color: 'var(--a-accent)' }}>
                {s.number}
              </span>
              <h3 className="admin-card-title">{s.title}</h3>
            </div>
            <button
              type="button"
              className={`status-pill ${s.is_active ? 'confirmed' : 'completed'}`}
              style={{ cursor: 'pointer' }}
              onClick={() => toggleActive(s.id)}
            >
              {s.is_active ? 'Visible' : 'Hidden'}
            </button>
          </div>
          <p style={{ fontSize: '0.92rem', color: 'var(--a-text)', fontWeight: 600, marginBottom: '0.35rem' }}>
            {s.intro}
          </p>
          <p style={{ fontSize: '0.88rem', color: 'var(--a-muted)', lineHeight: 1.6 }}>
            {s.description}
          </p>
        </div>
      ))}
    </AdminLayout>
  );
}
