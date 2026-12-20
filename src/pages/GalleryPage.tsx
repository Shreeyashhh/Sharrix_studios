import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { LightboxModal } from '../components/LightboxModal';
import { DEFAULT_GALLERY, fetchGalleryItems, GalleryItemRecord } from '../lib/supabase';
import { IconExpand } from '../components/Icons';

export function GalleryPage() {
  const [items, setItems] = useState<GalleryItemRecord[]>(DEFAULT_GALLERY);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchGalleryItems(true)
      .then((data) => {
        if (data.length > 0) setItems(data);
      })
      .catch(() => setItems(DEFAULT_GALLERY));
  }, []);

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container">
            <div className="section-header-row">
              <div className="section-header-stack">
                <span className="eyebrow">Gallery</span>
                <h1 className="section-title">Inside Sharrix Studios</h1>
                <p className="section-subtitle">
                  Step inside our vocal booth, mixing desk, and production rooms. Select any frame
                  to inspect in full view.
                </p>
              </div>
            </div>

            <div className="gallery-grid">
              {items.map((item, idx) => {
                const spanClass = item.span || (idx === 0 ? 'span-2-2' : idx === 3 ? 'span-2-1' : '');
                return (
                  <Reveal
                    key={item.id}
                    variant="curtain"
                    delay={(idx % 3) * 90}
                    className={spanClass}
                  >
                    <button
                      type="button"
                      className="gallery-item"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View ${item.title}`}
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                      <div className="gallery-overlay">
                        <div>
                          <span className="gallery-overlay-cat">{item.category}</span>
                          <h3>{item.title}</h3>
                        </div>
                        <IconExpand size={17} style={{ opacity: 0.85, flexShrink: 0 }} />
                      </div>
                    </button>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-panel">
              <div>
                <h2>Experience the room in person.</h2>
                <p>Book a production session or schedule a quick studio walkthrough.</p>
              </div>
              <div className="cta-actions">
                <Link to="/booking" className="btn btn-on-orange btn-lg">Book Session</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LightboxModal
        items={items.map((i) => ({ src: i.image_url, caption: `${i.title} — ${i.category}` }))}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onNavigate={(next) => setActiveIndex(next)}
      />
    </Layout>
  );
}
