import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { getStudioProfile } from '../lib/config';

export function TermsPage() {
  const studio = getStudioProfile();

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container" style={{ maxWidth: '820px' }}>
            <span className="eyebrow">Legal</span>
            <h1 className="section-title" style={{ marginTop: '0.5rem' }}>
              Terms &amp; Conditions
            </h1>
            <p className="section-subtitle" style={{ marginTop: '0.75rem' }}>
              Last updated: December 2026 &bull; {studio.name}
            </p>

            <div className="legal-prose">
              <section>
                <h2>1. Bookings &amp; Hourly Billing</h2>
                <p>
                  Recording sessions are booked in hourly slots and charged based on the selected
                  duration at the rate shown during checkout. Extensions beyond your booked slot are
                  subject to availability and billed at the standard hourly rate.
                </p>
              </section>

              <section>
                <h2>2. Payment Links &amp; Invoices</h2>
                <p>
                  After confirming a booking request, {studio.name} sends an official UPI payment
                  link via text. Payments are not marked successful automatically; bookings remain{' '}
                  <strong>PAYMENT_PENDING</strong> until verified by the studio owner using your
                  bank/UPI transaction reference (UTR). Official A4 PDF invoices are issued only
                  after manual payment verification.
                </p>
              </section>

              <section>
                <h2>3. Arrival, Punctuality &amp; Studio Conduct</h2>
                <ul>
                  <li>Please arrive 10 minutes before your scheduled start time.</li>
                  <li>
                    Late arrival does not extend the end time of your session if another booking
                    follows immediately.
                  </li>
                  <li>
                    Food, open drinks, smoking, and alcohol are strictly prohibited inside the vocal
                    booth and near studio equipment.
                  </li>
                  <li>
                    Clients are responsible for any damage caused to microphones, monitors, or
                    studio property through negligence or misuse.
                  </li>
                </ul>
              </section>

              <section>
                <h2>4. File Delivery &amp; Retention</h2>
                <p>
                  Session recordings and raw stems are delivered upon full verified payment. While we
                  maintain temporary backups where practical, clients are responsible for downloading
                  and backing up their files within 30 days of session completion.
                </p>
              </section>

              <section>
                <h2>5. Intellectual Property</h2>
                <p>
                  Clients retain ownership of their original lyrics, compositions, and recorded
                  performances once all applicable studio fees are paid in full. {studio.name} will
                  not publicly release client masters without permission.
                </p>
              </section>

              <section>
                <h2>6. Contact &amp; Governing Law</h2>
                <p>
                  These terms are governed by the laws of India, with jurisdiction in
                  Pimpri-Chinchwad / Pune, Maharashtra. For questions, email{' '}
                  <a href={`mailto:${studio.email}`}>{studio.email}</a> or call{' '}
                  <a href={`tel:${studio.phone.replace(/\s+/g, '')}`}>{studio.phone}</a>.
                </p>
              </section>
            </div>

            <div style={{ marginTop: '2.5rem' }}>
              <Link to="/" className="btn btn-secondary btn-sm">
                &larr; Back to Studio
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
