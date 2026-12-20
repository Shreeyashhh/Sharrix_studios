import { FormEvent, useEffect, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { fetchGalleryItems, GalleryItemRecord, saveLocalGalleryItems } from '../../lib/supabase';
import { IconClose, IconPlus, IconTrash } from '../../components/Icons';

export function AdminPortfolioPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<GalleryItemRecord[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    fetchGalleryItems(false).then(setItems);
  }, []);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) return;
    const next: GalleryItemRecord[] = [
      ...items,
      {
        id: `g_${Date.now()}`,
        title: title.trim(),
        category: category.trim() || 'Studio',
        image_url: imageUrl.trim(),
        is_published: true,
      },
    ];
    setItems(next);
    saveLocalGalleryItems(next);
    setTitle('');
    setCategory('');
    setImageUrl('');
    setModalOpen(false);
    showToast('Photo added to gallery', 'success');
  };

  const togglePublished = (id: string) => {
    const next = items.map((i) => (i.id === id ? { ...i, is_published: !i.is_published } : i));
    setItems(next);
    saveLocalGalleryItems(next);
  };

  const remove = (id: string) => {
    if (!window.confirm('Delete this gallery item?')) return;
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    saveLocalGalleryItems(next);
  };

  return (
    <AdminLayout
      title="Gallery"
      topbarRight={
        <button type="button" className="a-btn a-btn-primary" onClick={() => setModalOpen(true)}>
          <IconPlus size={14} />
          <span>Add Photo</span>
        </button>
      }
    >
      <div className="portfolio-admin-grid">
        {items.map((item) => (
          <div className="admin-card" key={item.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.9rem' }}>
            <div>
              <div style={{ height: '180px', borderRadius: '10px', overflow: 'hidden', marginBottom: '0.9rem', background: 'var(--a-card-subtle)' }}>
                <img src={item.image_url} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <span className="status-pill unread">{item.category}</span>
              <h4 style={{ fontSize: '1.05rem', color: 'var(--a-text)', margin: '0.45rem 0' }}>{item.title}</h4>
              <button
                type="button"
                className={`status-pill ${item.is_published ? 'confirmed' : 'completed'}`}
                style={{ cursor: 'pointer' }}
                onClick={() => togglePublished(item.id)}
              >
                {item.is_published ? 'Published' : 'Hidden'}
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--a-border)', paddingTop: '0.65rem' }}>
              <button type="button" className="icon-btn danger" onClick={() => remove(item.id)} aria-label={`Delete ${item.title}`}>
                <IconTrash size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="admin-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Add Gallery Photo</h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><IconClose size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="admin-form-group">
                <label className="admin-form-label">Title *</label>
                <input required className="admin-input" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Category</label>
                <input className="admin-input" placeholder="e.g. Studio A" value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Image URL *</label>
                <input required className="admin-input" placeholder="/assets/hero.png or https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="a-btn a-btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="a-btn a-btn-primary">Add Photo</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
