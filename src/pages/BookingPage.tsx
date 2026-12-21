import { Link, useSearchParams } from 'react-router-dom';
import { BookingWizard } from '../components/BookingWizard';
import { IconArrowLeft } from '../components/Icons';

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const initialService = searchParams.get('service') || 'Recording Sessions';

  return (
    <div className="booking-page-shell">
      <div
        className="container-wide"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '2rem',
        }}
      >
        <Link to="/" className="btn btn-secondary btn-sm">
          <IconArrowLeft size={15} />
          <span>Back to Studio</span>
        </Link>

        <Link to="/">
          <img src="/logo3.png" alt="Sharrix Studios" style={{ height: '2rem', width: 'auto' }} />
        </Link>
      </div>

      <main className="container" style={{ maxWidth: '880px', width: '100%', margin: 'auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.25rem' }}>
          <span className="eyebrow center" style={{ marginBottom: '0.65rem' }}>
            Studio Reservations
          </span>
          <h1 style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.2rem)' }}>
            Book Your Session
          </h1>
          <p style={{ maxWidth: '520px', margin: '0.6rem auto 0' }}>
            Choose Recording Sessions (₹1,000/hour) to pick your date, duration, and hourly start time, or send a quick Enquiry.
          </p>
        </div>

        <BookingWizard initialService={initialService} />
      </main>

      <footer
        style={{
          textAlign: 'center',
          fontSize: '0.8rem',
          color: 'var(--ink-subtle)',
          paddingTop: '3rem',
        }}
      >
        &copy; {new Date().getFullYear()} Sharrix Studios &bull; Same Game, Different Level
      </footer>
    </div>
  );
}
