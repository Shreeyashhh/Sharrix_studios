import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useConsent } from '../context/ConsentContext';
import { getStudioProfile } from '../lib/config';
import { IconSliders } from '../components/Icons';

export function PrivacyPolicyPage() {
  const studio = getStudioProfile();
  const { preferences, openPreferences } = useConsent();

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container" style={{ maxWidth: '860px' }}>
            <span className="eyebrow">Legal</span>
            <h1 className="section-title" style={{ marginTop: '0.5rem' }}>
              Privacy Policy
            </h1>
            <p className="section-subtitle" style={{ marginTop: '0.75rem' }}>
              Effective date: December 2026 &bull; {studio.name}, Thergaon, Pimpri-Chinchwad,
              Maharashtra &ndash; 411033
            </p>

            {/* Live Consent Status Bar */}
            <div className="policy-consent-bar">
              <div>
                <strong>Your Current Privacy Preferences</strong>
                <p>
                  Essential storage: <span>Active</span> &bull; Interactive media embeds (Google
                  Maps &amp; Spotify):{' '}
                  <span>{preferences.mediaEmbeds ? 'Allowed' : 'Blocked'}</span> &bull; Analytics:{' '}
                  <span>Inactive</span>
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openPreferences}
              >
                <IconSliders size={14} />
                <span>Manage Preferences</span>
              </button>
            </div>

            <div className="legal-prose">
              <section>
                <h2>1. Who We Are &amp; Scope</h2>
                <p>
                  This Privacy Policy explains how <strong>{studio.name}</strong> (&ldquo;we&rdquo;,
                  &ldquo;our&rdquo;, &ldquo;us&rdquo;) collects, uses, stores, and protects
                  information when you visit <strong>sharrixstudios.in</strong>, book a recording
                  session, enquire about services or Sharrix Academics, or communicate with our
                  studio team. It is designed to align with India&apos;s{' '}
                  <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>.
                </p>
              </section>

              <section>
                <h2>2. Information We Collect</h2>
                <ul>
                  <li>
                    <strong>Session Bookings:</strong> Full name, WhatsApp/phone number, optional
                    email address, selected package (Beginner or Advance), session date, time slot,
                    duration, project notes, booking reference ID, and (when provided) your UPI
                    transaction reference (UTR) for manual payment verification.
                  </li>
                  <li>
                    <strong>Service &amp; Academics Enquiries:</strong> Name, phone/WhatsApp number,
                    optional email, topic or course of interest, experience level, preferred batch
                    timing, and message details.
                  </li>
                  <li>
                    <strong>Studio Staff Login (Admin Only):</strong> Email and encrypted password
                    handled exclusively for authorized {studio.name} administrators.
                  </li>
                  <li>
                    <strong>What We Never Collect:</strong> We never collect or store UPI PINs,
                    debit/credit card numbers, CVVs, or bank login credentials.
                  </li>
                </ul>
              </section>

              <section>
                <h2>3. How We Use Your Information</h2>
                <ul>
                  <li>To schedule, confirm, reschedule, or cancel studio recording sessions.</li>
                  <li>
                    To share your UPI payment link, optional payment reminders, and official A4 PDF
                    invoices directly via WhatsApp or text when you request a booking.
                  </li>
                  <li>
                    To manually verify payments against our bank/UPI statement and prevent duplicate
                    billing or fraudulent claims.
                  </li>
                  <li>
                    To respond to enquiries regarding music production, mixing &amp; mastering,
                    distribution, and Sharrix Academics.
                  </li>
                </ul>
              </section>

              <section>
                <h2>4. Cookies &amp; Browser Storage Inventory</h2>
                <p>
                  We do <strong>not</strong> run advertising cookies, cross-site tracking pixels, or
                  third-party ad analytics. We use lightweight browser <code>localStorage</code>{' '}
                  strictly for the purposes below:
                </p>
                <div className="policy-table-wrap">
                  <table className="policy-table">
                    <thead>
                      <tr>
                        <th>Key</th>
                        <th>Category</th>
                        <th>Purpose</th>
                        <th>Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><code>sharrix_cookie_consent_v1</code></td>
                        <td>Essential</td>
                        <td>Remembers your cookie &amp; third-party embed choices.</td>
                        <td>Until cleared / updated</td>
                      </tr>
                      <tr>
                        <td><code>sharrix_pwa_dismissed_until</code></td>
                        <td>Essential</td>
                        <td>Remembers if you dismissed the Install App prompt for 7 days.</td>
                        <td>7 days</td>
                      </tr>
                      <tr>
                        <td><code>sharrix_pwa_installed</code></td>
                        <td>Essential</td>
                        <td>Prevents showing the Install App prompt after installation.</td>
                        <td>Until cleared</td>
                      </tr>
                      <tr>
                        <td><code>sharrix_admin_theme</code></td>
                        <td>Essential (Staff)</td>
                        <td>Saves Light / Dark appearance preference inside the Admin Portal.</td>
                        <td>Until cleared</td>
                      </tr>
                      <tr>
                        <td><code>sharrix_admin_session</code></td>
                        <td>Essential (Staff)</td>
                        <td>Holds authorized staff session in local demo mode only.</td>
                        <td>24 hours / Sign-out</td>
                      </tr>
                      <tr>
                        <td><code>sharrix_local_*</code></td>
                        <td>Essential (Local Mode)</td>
                        <td>
                          Stores booking/settings fallback records only when cloud database mode is
                          not connected.
                        </td>
                        <td>Until cleared</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h2>5. Third-Party Services &amp; Embedded Media</h2>
                <p>
                  We do not sell, rent, or trade your personal information. The site interacts with
                  these third-party services strictly as described:
                </p>
                <ul>
                  <li>
                    <strong>Interactive Media Embeds (Consent Required):</strong>{' '}
                    <strong>Google Maps</strong> (studio location map) and{' '}
                    <strong>Spotify</strong> (Listening Room player) remain blocked until you opt in
                    via <em>Interactive Media Embeds</em>. Once loaded, those providers may set
                    their own cookies under their respective privacy policies.
                  </li>
                  <li>
                    <strong>Supabase (Cloud Database &amp; Storage):</strong> When configured in
                    production, bookings, enquiries, payment audit logs, and private PDF invoices
                    are stored on Supabase with row-level access controls limited to authorized
                    administrators.
                  </li>
                  <li>
                    <strong>Google Fonts:</strong> Loads the <em>Outfit</em> and{' '}
                    <em>Nunito Sans</em> typefaces for consistent typography.
                  </li>
                  <li>
                    <strong>WhatsApp (<code>wa.me</code>) &amp; UPI Apps:</strong> Links open only
                    when initiated by you or our studio admin. Payments execute directly inside your
                    chosen UPI app (Google Pay, PhonePe, Paytm, BHIM, etc.).
                  </li>
                  <li>
                    <strong>QR Code Service (<code>api.qrserver.com</code>):</strong> Generates a
                    scannable QR image URL containing only the payment URI (UPI ID, business name,
                    amount, and booking ID) when the admin shares a payment QR code.
                  </li>
                  <li>
                    <strong>Hosting (Netlify / Vercel):</strong> Serves the site over HTTPS and may
                    keep standard technical access logs (such as IP address and browser type) for
                    security and reliability.
                  </li>
                </ul>
              </section>

              <section>
                <h2>6. Data Security &amp; Retention</h2>
                <p>
                  All traffic is encrypted over HTTPS. Generated PDF invoices are stored privately
                  and accessed only by authorized {studio.name} staff. Booking and invoice records
                  are retained as needed to deliver your session and meet applicable Indian tax and
                  accounting obligations. Enquiries are kept only as long as needed to follow up.
                </p>
              </section>

              <section>
                <h2>7. Your Rights &amp; How to Contact Us</h2>
                <p>
                  Under applicable law (including the DPDP Act, 2023), you may request access to,
                  correction of, or deletion of your personal data, or withdraw your consent at any
                  time. To withdraw consent for optional browser embeds immediately, click{' '}
                  <button
                    type="button"
                    className="policy-inline-btn"
                    onClick={openPreferences}
                  >
                    Manage Preferences
                  </button>
                  .
                </p>
                <p>
                  For any privacy request or grievance, contact:
                  <br />
                  <strong>{studio.name}</strong>
                  <br />
                  {studio.address}
                  <br />
                  Email: <a href={`mailto:${studio.email}`}>{studio.email}</a>
                  <br />
                  Phone / WhatsApp:{' '}
                  <a href={`tel:${studio.phone.replace(/\s+/g, '')}`}>{studio.phone}</a>
                </p>
              </section>

              <section>
                <h2>8. Policy Updates</h2>
                <p>
                  If we introduce new cookies, analytics, or third-party integrations, we will
                  update this policy, change the consent version number, and prompt you again before
                  loading any new optional technologies.
                </p>
              </section>
            </div>

            <div style={{ marginTop: '2.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link to="/" className="btn btn-secondary btn-sm">
                &larr; Back to Studio
              </Link>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openPreferences}
              >
                <IconSliders size={14} />
                <span>Cookie &amp; Privacy Settings</span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
