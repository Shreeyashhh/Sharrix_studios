import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { getStudioProfile } from '../lib/config';

export function RefundPolicyPage() {
  const studio = getStudioProfile();

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container" style={{ maxWidth: '820px' }}>
            <span className="eyebrow">Legal</span>
            <h1 className="section-title" style={{ marginTop: '0.5rem' }}>
              Refund &amp; Cancellation Policy
            </h1>
            <p className="section-subtitle" style={{ marginTop: '0.75rem' }}>
              Last updated: December 2026 &bull; {studio.name}, Pimpri-Chinchwad, Maharashtra
            </p>

            <div className="legal-prose">
              <section>
                <h2>1. Session Reservations &amp; Payment Verification</h2>
                <p>
                  All recording session bookings at {studio.name} are billed at the configured hourly
                  rate (currently ₹1,000/hour unless otherwise specified). A slot is held as{' '}
                  <strong>PAYMENT_PENDING</strong> until payment is received and manually verified by
                  our studio team.
                </p>
              </section>

              <section>
                <h2>2. Cancellations &amp; Rescheduling</h2>
                <ul>
                  <li>
                    <strong>24+ hours before the session:</strong> You may reschedule once at no
                    extra charge (subject to slot availability) or request a full refund of the
                    verified amount paid.
                  </li>
                  <li>
                    <strong>Between 6 and 24 hours before the session:</strong> One complimentary
                    reschedule may be requested within 30 days. Cash refunds are not guaranteed as
                    studio time has been reserved exclusively for you.
                  </li>
                  <li>
                    <strong>Less than 6 hours or No-Show:</strong> Payments for missed or last-minute
                    cancelled sessions are non-refundable.
                  </li>
                </ul>
              </section>

              <section>
                <h2>3. Studio-Initiated Cancellations</h2>
                <p>
                  If {studio.name} must cancel or reschedule a verified booking due to equipment
                  maintenance, power outage, or unforeseen circumstances, you will be offered either
                  a priority reschedule or a 100% refund of the verified payment.
                </p>
              </section>

              <section>
                <h2>4. Duplicate or Excess Payments</h2>
                <p>
                  Any accidental duplicate payment or overpayment verified in our bank/UPI statement
                  will be refunded to the original payment source within 5–7 business days after
                  confirmation with your Booking ID and UTR reference.
                </p>
              </section>

              <section>
                <h2>5. Requesting a Refund</h2>
                <p>
                  To request a cancellation, reschedule, or refund, please contact us with your
                  Booking ID, Invoice Number (if issued), and payment UTR reference:
                </p>
                <p>
                  Phone / WhatsApp: <a href={`tel:${studio.phone.replace(/\s+/g, '')}`}>{studio.phone}</a>
                  <br />
                  Email: <a href={`mailto:${studio.email}`}>{studio.email}</a>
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
