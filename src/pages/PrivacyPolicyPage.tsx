import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { getStudioProfile } from '../lib/config';

export function PrivacyPolicyPage() {
  const studio = getStudioProfile();

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container" style={{ maxWidth: '820px' }}>
            <span className="eyebrow">Legal</span>
            <h1 className="section-title" style={{ marginTop: '0.5rem' }}>
              Privacy Policy
            </h1>
            <p className="section-subtitle" style={{ marginTop: '0.75rem' }}>
              Last updated: December 2026 &bull; {studio.name}
            </p>

            <div className="legal-prose">
              <section>
                <h2>1. Information We Collect</h2>
                <p>
                  When you book a recording session or submit an enquiry on our website, we collect
                  your name, WhatsApp/phone number, optional email address, preferred session date
                  and time, project notes, and (when applicable) UPI transaction reference (UTR) for
                  manual payment verification.
                </p>
              </section>

              <section>
                <h2>2. How We Use Your Information</h2>
                <ul>
                  <li>To schedule, confirm, reschedule, or manage your studio sessions.</li>
                  <li>
                    To send your UPI payment link, payment reminders, and official PDF invoice via
                    text/WhatsApp.
                  </li>
                  <li>To verify payments accurately and prevent duplicate billing or fraud.</li>
                  <li>To respond to enquiries regarding production, mixing, or academics.</li>
                </ul>
              </section>

              <section>
                <h2>3. Payment Security</h2>
                <p>
                  {studio.name} does <strong>not</strong> collect or store your card numbers, UPI
                  PIN, or bank login credentials. Payments occur directly inside your preferred UPI
                  app (Google Pay, PhonePe, Paytm, BHIM, etc.). We record only the payment amount,
                  status, and transaction reference (UTR) required for accounting and invoicing.
                </p>
              </section>

              <section>
                <h2>4. Storage &amp; Access</h2>
                <p>
                  Booking records and generated PDF invoices are stored in protected studio systems
                  accessible only to authorized {studio.name} staff. We do not sell, rent, or trade
                  your personal details to third-party advertisers.
                </p>
              </section>

              <section>
                <h2>5. Your Rights &amp; Contact</h2>
                <p>
                  You may request updates or deletion of your contact information (excluding records
                  we must retain for tax or accounting compliance) by reaching out to{' '}
                  <a href={`mailto:${studio.email}`}>{studio.email}</a> or calling{' '}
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
