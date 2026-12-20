import { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { buildDirectMessageUrl } from '../../lib/config';
import { EnquiryRecord, getEnquiries, updateEnquiryStatus } from '../../lib/supabase';
import { IconCheck, IconMessage } from '../../components/Icons';

export function AdminEnquiriesPage() {
  const [list, setList] = useState<EnquiryRecord[]>([]);

  const load = useCallback(async () => {
    setList(await getEnquiries());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    await updateEnquiryStatus(id, 'Read');
    await load();
  };

  return (
    <AdminLayout title="Enquiries">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">Client Messages</h3>
            <p className="admin-card-sub">Reply directly or mark enquiries as handled.</p>
          </div>
        </div>

        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Topic</th>
                <th>Message</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}>
                    No enquiries yet.
                  </td>
                </tr>
              ) : (
                list.map((enq) => (
                  <tr key={enq.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{enq.name}</div>
                      <div className="muted-cell">
                        {new Date(enq.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <a href={`tel:${enq.phone}`} style={{ color: 'var(--a-accent)', fontWeight: 600 }}>
                        {enq.phone}
                      </a>
                      <div className="muted-cell">{enq.email || '—'}</div>
                    </td>
                    <td><span className="status-pill pending">{enq.service || 'General'}</span></td>
                    <td style={{ maxWidth: '340px' }} className="muted-cell">{enq.message}</td>
                    <td>
                      <span className={`status-pill ${enq.status === 'Unread' ? 'unread' : 'read'}`}>
                        {enq.status}
                      </span>
                    </td>
                    <td>
                      <div className="action-btn-row">
                        <a
                          href={buildDirectMessageUrl(
                            enq.phone,
                            `Hello ${enq.name}, replying to your enquiry about ${enq.service} at Sharrix Studios.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="a-btn a-btn-msg"
                          style={{ padding: '0.35rem 0.72rem', fontSize: '0.75rem' }}
                        >
                          <IconMessage size={13} />
                          <span>Message</span>
                        </a>
                        {enq.status === 'Unread' && (
                          <button type="button" className="icon-btn" title="Mark as Read" onClick={() => markRead(enq.id)}>
                            <IconCheck size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
