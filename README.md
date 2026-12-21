# SHARRIX STUDIOS — WEBSITE, BOOKING ENGINE & ADMIN PORTAL
> **"Same Game, Different Level"**  
> Recording Sessions (₹1,000/hr), Music Production, Mixing & Mastering, Audio Academics, and Global Distribution in Pimpri-Chinchwad, Maharashtra.

## Quick Start

```bash
npm install
npm run dev      # Dev server at http://localhost:3000
npm run build    # Typecheck & build to dist/
npm run preview  # Preview dist/ at http://localhost:3000
```

## Database Setup (Supabase)
Run the SQL scripts in order inside the Supabase SQL Editor:
1. `supabase/schema.sql` — Base tables and policies
2. `supabase/migration_payments_invoices.sql` — Hourly pricing (`₹1,000/hr`), overlap-safe interval checks, `payments` & `invoices` tables, secure server-side verification RPCs, and private `invoices` Storage bucket
3. `supabase/seed.sql` — Default services, gallery items, and initial `payment_config`

Then configure your studio **UPI ID**, **Business Name**, **Hourly Rate**, and optional **GST % / GSTIN** in **Admin → Settings → UPI QR, Pricing & Invoicing** (or via `VITE_STUDIO_UPI_ID`).

## Key Features
- **Rounded Editorial Design**: Minimal beige & orange palette with `Outfit` + `Nunito Sans`, `Lenis` smooth scrolling, `logo1.png` preloader & favicon, page wipe transitions, and extra-wide screen responsiveness.
- **Recording Sessions & Hourly Pricing**: Select **Recording Sessions** (`₹1,000/hour`), pick 1–8 hours, see live total pricing and interval-based slot availability that prevents overlapping bookings.
- **Dynamic UPI QR Payment**: Generates a `upi://pay` QR code for the exact calculated total with Booking ID reference, Copy UPI ID / Booking ID buttons, WhatsApp payment details sharing, and optional UTR submission. Initial status stays **`PAYMENT_PENDING`** — scanning or redirects never auto-confirm payment.
- **Admin Payment Verification (`/admin/payments`)**: Manually verify UTR references, confirm exact amount match, reject invalid claims, cancel/reschedule bookings with overlap protection, and review full payment history.
- **Branded A4 PDF Invoices (`/admin/invoices`)**: Automatically creates a unique, duplicate-protected Sharrix Studios A4 PDF invoice after successful payment verification, stores it in Supabase Storage, supports preview, download, and resend tracking.
- **Admin Portal (`/admin/login`)**: Persisted Light / Dark mode, simple KPIs, slot toggles, booking & enquiry management, and one-click client messaging.
- **Local Mode Admin Login** (only when Supabase is unconfigured): `admin@sharrixstudios.com` / `sharrix2026`.
