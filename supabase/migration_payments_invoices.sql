-- ====================================================================
-- SHARRIX STUDIOS — PAYMENTS, OVERLAP VALIDATION & INVOICES MIGRATION
-- Idempotent upgrade for existing Supabase projects
-- Run this in Supabase Dashboard → SQL Editor
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. EXTEND BOOKINGS TABLE WITH PRICING & PAYMENT COLUMNS
-- --------------------------------------------------------------------
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS duration_hours INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(10,2) NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS tax_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(10,2) NOT NULL DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'PAYMENT_PENDING',
  ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'UPI',
  ADD COLUMN IF NOT EXISTS submitted_utr TEXT,
  ADD COLUMN IF NOT EXISTS verified_utr TEXT,
  ADD COLUMN IF NOT EXISTS amount_paid NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS verified_by TEXT,
  ADD COLUMN IF NOT EXISTS payment_rejection_reason TEXT;

-- Safe constraint setup
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_payment_status_check'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_payment_status_check
      CHECK (payment_status IN ('PAYMENT_PENDING', 'PAID', 'PAYMENT_REJECTED', 'REFUNDED', 'NOT_APPLICABLE'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bookings_duration_hours_check'
  ) THEN
    ALTER TABLE public.bookings
      ADD CONSTRAINT bookings_duration_hours_check
      CHECK (duration_hours >= 1 AND duration_hours <= 12);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_bookings_payment_status ON public.bookings (payment_status);
CREATE INDEX IF NOT EXISTS idx_bookings_verified_utr ON public.bookings (verified_utr);

-- --------------------------------------------------------------------
-- 2. PAYMENTS AUDIT TABLE (Complete payment verification history)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    booking_reference TEXT NOT NULL,
    amount_expected NUMERIC(10,2) NOT NULL,
    amount_paid NUMERIC(10,2) NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'INR',
    method TEXT NOT NULL DEFAULT 'UPI',
    utr_reference TEXT,
    status TEXT NOT NULL CHECK (status IN ('PAYMENT_PENDING', 'PAID', 'PAYMENT_REJECTED', 'REFUNDED')),
    notes TEXT,
    submitted_by TEXT DEFAULT 'customer',
    verified_by TEXT,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON public.payments (booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_unique_verified_utr
    ON public.payments (UPPER(TRIM(utr_reference)))
    WHERE status = 'PAID' AND utr_reference IS NOT NULL AND LENGTH(TRIM(utr_reference)) > 0;

-- --------------------------------------------------------------------
-- 3. ATOMIC INVOICE COUNTER & INVOICES TABLE (Duplicate-proof)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoice_counters (
    year INT PRIMARY KEY,
    last_seq INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number TEXT NOT NULL UNIQUE,
    booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
    payment_id UUID NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE RESTRICT,
    booking_reference TEXT NOT NULL,
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    service_name TEXT NOT NULL,
    session_date DATE NOT NULL,
    session_time_slot TEXT NOT NULL,
    session_end_time TEXT NOT NULL,
    duration_hours INT NOT NULL,
    hourly_rate NUMERIC(10,2) NOT NULL,
    subtotal_amount NUMERIC(10,2) NOT NULL,
    tax_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(10,2) NOT NULL,
    amount_paid NUMERIC(10,2) NOT NULL,
    transaction_reference TEXT NOT NULL,
    payment_status TEXT NOT NULL DEFAULT 'PAID',
    storage_path TEXT,
    pdf_generated_at TIMESTAMPTZ,
    resent_count INT NOT NULL DEFAULT 0,
    last_resent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_invoices_booking_ref ON public.invoices (booking_reference);
CREATE INDEX IF NOT EXISTS idx_invoices_date ON public.invoices (invoice_date DESC);

-- --------------------------------------------------------------------
-- 4. HELPER FUNCTIONS (Time parsing & Overlap detection)
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.slot_to_minutes(p_slot TEXT)
RETURNS INT AS $$
DECLARE
    parts TEXT[];
    hm TEXT[];
    h INT;
    m INT;
    ampm TEXT;
BEGIN
    parts := regexp_split_to_array(UPPER(TRIM(p_slot)), '\s+');
    IF array_length(parts, 1) < 2 THEN
        RAISE EXCEPTION 'Invalid time slot format: %', p_slot;
    END IF;
    hm := string_to_array(parts[1], ':');
    h := hm[1]::INT;
    m := hm[2]::INT;
    ampm := parts[2];

    IF ampm = 'PM' AND h < 12 THEN
        h := h + 12;
    ELSIF ampm = 'AM' AND h = 12 THEN
        h := 0;
    END IF;
    RETURN h * 60 + m;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.minutes_to_slot(p_minutes INT)
RETURNS TEXT AS $$
DECLARE
    norm INT := p_minutes % 1440;
    h24 INT := norm / 60;
    m INT := norm % 60;
    ampm TEXT := CASE WHEN h24 >= 12 THEN 'PM' ELSE 'AM' END;
    h12 INT := h24 % 12;
BEGIN
    IF h12 = 0 THEN h12 := 12; END IF;
    RETURN lpad(h12::TEXT, 2, '0') || ':' || lpad(m::TEXT, 2, '0') || ' ' || ampm;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Privacy-safe busy intervals for public calendar UI
CREATE OR REPLACE FUNCTION public.get_busy_intervals(p_date DATE)
RETURNS TABLE (start_minutes INT, end_minutes INT, kind TEXT) AS $$
BEGIN
    -- If entire day is blocked, cover full studio day (00:00 - 24:00)
    IF EXISTS (SELECT 1 FROM public.blocked_dates WHERE blocked_date = p_date) THEN
        RETURN QUERY SELECT 0, 1440, 'blocked_day'::TEXT;
        RETURN;
    END IF;

    -- Active booking intervals
    RETURN QUERY
    SELECT
        public.slot_to_minutes(b.time_slot),
        public.slot_to_minutes(b.time_slot) + GREATEST(1, COALESCE(b.duration_hours, 2)) * 60,
        'booked'::TEXT
    FROM public.bookings b
    WHERE b.booking_date = p_date
      AND b.status IN ('Pending', 'Confirmed', 'In Progress');

    -- Admin-closed 1-hour slot blocks
    RETURN QUERY
    SELECT
        public.slot_to_minutes(s.time_slot),
        public.slot_to_minutes(s.time_slot) + 60,
        'closed'::TEXT
    FROM public.blocked_slots s
    WHERE s.slot_date = p_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- 5. SERVER-SIDE PRICING & OVERLAP VALIDATION TRIGGER
-- Prevents client tampering of rates, amounts, payment status, or overlaps
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_booking_before_write()
RETURNS TRIGGER AS $$
DECLARE
    v_start INT;
    v_end INT;
    v_rate NUMERIC(10,2) := 1000;
    v_tax_pct NUMERIC(5,2) := 0;
    v_cfg JSONB;
    v_is_admin BOOLEAN;
    v_overlap BOOLEAN;
BEGIN
    v_is_admin := auth.role() = 'authenticated';

    -- Load server-configured pricing & tax if present
    SELECT value INTO v_cfg FROM public.site_settings WHERE key = 'payment_config';
    IF v_cfg IS NOT NULL THEN
        v_rate := COALESCE((v_cfg ->> 'hourly_rate')::NUMERIC, 1000);
        v_tax_pct := GREATEST(0, COALESCE((v_cfg ->> 'tax_percent')::NUMERIC, 0));
    END IF;

    -- Force exact integer duration >= 1
    IF NEW.duration_hours IS NULL OR NEW.duration_hours < 1 THEN
        NEW.duration_hours := GREATEST(1, COALESCE(NULLIF(regexp_replace(NEW.duration, '\D', '', 'g'), '')::INT, 1));
    END IF;
    NEW.duration := NEW.duration_hours::TEXT || CASE WHEN NEW.duration_hours = 1 THEN ' Hour' ELSE ' Hours' END;

    -- Normalize time window
    v_start := public.slot_to_minutes(NEW.time_slot);
    v_end := v_start + NEW.duration_hours * 60;
    IF v_end > 1440 THEN
        RAISE EXCEPTION 'Selected session duration extends past studio closing hours (12:00 AM).';
    END IF;

    -- On INSERT: strictly enforce server-calculated pricing & PAYMENT_PENDING for public
    IF TG_OP = 'INSERT' THEN
        IF NEW.booking_date < CURRENT_DATE THEN
            RAISE EXCEPTION 'Cannot book a past date.';
        END IF;

        IF NOT v_is_admin THEN
            NEW.status := 'Pending';
            NEW.payment_status := 'PAYMENT_PENDING';
            NEW.is_paid := FALSE;
            NEW.amount_paid := 0;
            NEW.verified_utr := NULL;
            NEW.verified_by := NULL;
            NEW.paid_at := NULL;
        END IF;

        IF NEW.service ILIKE '%beginner%' THEN
            v_rate := 800;
        END IF;

        NEW.hourly_rate := v_rate;
        NEW.subtotal_amount := ROUND(v_rate * NEW.duration_hours, 2);
        NEW.tax_percent := v_tax_pct;
        NEW.tax_amount := ROUND(NEW.subtotal_amount * (v_tax_pct / 100.0), 2);
        NEW.total_amount := NEW.subtotal_amount + NEW.tax_amount;
        NEW.estimated_amount := NEW.total_amount;
    END IF;

    -- Check overlap only when booking is active
    IF NEW.status IN ('Pending', 'Confirmed', 'In Progress') THEN
        IF EXISTS (SELECT 1 FROM public.blocked_dates WHERE blocked_date = NEW.booking_date) THEN
            RAISE EXCEPTION 'The selected date (%) is unavailable.', NEW.booking_date;
        END IF;

        SELECT EXISTS (
            SELECT 1 FROM public.bookings b
            WHERE b.booking_date = NEW.booking_date
              AND b.id IS DISTINCT FROM NEW.id
              AND b.status IN ('Pending', 'Confirmed', 'In Progress')
              AND v_start < (public.slot_to_minutes(b.time_slot) + GREATEST(1, COALESCE(b.duration_hours, 2)) * 60)
              AND public.slot_to_minutes(b.time_slot) < v_end
        ) INTO v_overlap;

        IF v_overlap THEN
            RAISE EXCEPTION 'This time slot overlaps an existing reservation. Please choose another time or shorter duration.';
        END IF;

        SELECT EXISTS (
            SELECT 1 FROM public.blocked_slots s
            WHERE s.slot_date = NEW.booking_date
              AND v_start < (public.slot_to_minutes(s.time_slot) + 60)
              AND public.slot_to_minutes(s.time_slot) < v_end
        ) INTO v_overlap;

        IF v_overlap THEN
            RAISE EXCEPTION 'Part of this session duration overlaps a closed studio slot.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_validate_booking ON public.bookings;
CREATE TRIGGER trigger_validate_booking
    BEFORE INSERT OR UPDATE OF booking_date, time_slot, duration_hours, status
    ON public.bookings
    FOR EACH ROW EXECUTE FUNCTION public.validate_booking_before_write();

-- --------------------------------------------------------------------
-- 6. RPC: CUSTOMER SUBMIT UTR CLAIM (KEEPS PAYMENT_PENDING)
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_payment_claim(p_reference TEXT, p_utr TEXT)
RETURNS JSONB AS $$
DECLARE
    v_clean_utr TEXT := UPPER(TRIM(p_utr));
    v_booking public.bookings%ROWTYPE;
BEGIN
    IF LENGTH(v_clean_utr) < 8 OR LENGTH(v_clean_utr) > 30 THEN
        RAISE EXCEPTION 'Please enter a valid UTR / transaction reference (8–30 characters).';
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE reference = TRIM(p_reference);
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking reference not found.';
    END IF;

    IF v_booking.payment_status = 'PAID' THEN
        RETURN jsonb_build_object('ok', true, 'payment_status', 'PAID', 'message', 'Payment already verified.');
    END IF;

    UPDATE public.bookings
    SET submitted_utr = v_clean_utr,
        payment_status = 'PAYMENT_PENDING',
        updated_at = timezone('utc'::text, now())
    WHERE id = v_booking.id;

    INSERT INTO public.payments (
        booking_id, booking_reference, amount_expected, amount_paid, method, utr_reference, status, notes, submitted_by
    ) VALUES (
        v_booking.id, v_booking.reference, v_booking.total_amount, 0, 'UPI', v_clean_utr, 'PAYMENT_PENDING', 'Customer submitted UTR claim awaiting admin verification.', 'customer'
    );

    RETURN jsonb_build_object('ok', true, 'payment_status', 'PAYMENT_PENDING', 'submitted_utr', v_clean_utr);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- 7. RPC: ADMIN VERIFY PAYMENT & ATOMICALLY CREATE UNIQUE INVOICE
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_booking_payment(
    p_booking_id UUID,
    p_utr TEXT,
    p_amount_paid NUMERIC,
    p_notes TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_admin_email TEXT;
    v_clean_utr TEXT := UPPER(TRIM(p_utr));
    v_booking public.bookings%ROWTYPE;
    v_existing_inv public.invoices%ROWTYPE;
    v_payment public.payments%ROWTYPE;
    v_invoice public.invoices%ROWTYPE;
    v_prefix TEXT := 'SHX-INV';
    v_cfg JSONB;
    v_year INT := EXTRACT(YEAR FROM CURRENT_DATE)::INT;
    v_seq INT;
    v_inv_number TEXT;
    v_end_time TEXT;
BEGIN
    IF auth.role() <> 'authenticated' THEN
        RAISE EXCEPTION 'Administrator authentication required.';
    END IF;

    v_admin_email := COALESCE(auth.jwt() ->> 'email', 'admin');

    IF LENGTH(v_clean_utr) < 8 OR LENGTH(v_clean_utr) > 30 THEN
        RAISE EXCEPTION 'A valid UTR / transaction reference (8–30 characters) is required.';
    END IF;

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking not found.';
    END IF;

    -- Prevent duplicate invoice / double verification
    SELECT * INTO v_existing_inv FROM public.invoices WHERE booking_id = p_booking_id;
    IF FOUND THEN
        RETURN jsonb_build_object(
            'already_verified', true,
            'invoice', to_jsonb(v_existing_inv)
        );
    END IF;

    IF p_amount_paid IS NULL OR ROUND(p_amount_paid, 2) <> ROUND(v_booking.total_amount, 2) THEN
        RAISE EXCEPTION 'Verified amount (INR %) must exactly match expected booking total (INR %).',
            ROUND(COALESCE(p_amount_paid, 0), 2), ROUND(v_booking.total_amount, 2);
    END IF;

    -- Record verified payment
    INSERT INTO public.payments (
        booking_id, booking_reference, amount_expected, amount_paid, currency, method,
        utr_reference, status, notes, submitted_by, verified_by, verified_at
    ) VALUES (
        v_booking.id, v_booking.reference, v_booking.total_amount, ROUND(p_amount_paid, 2), 'INR', 'UPI',
        v_clean_utr, 'PAID', p_notes, 'admin', v_admin_email, timezone('utc'::text, now())
    )
    RETURNING * INTO v_payment;

    -- Update booking
    UPDATE public.bookings
    SET payment_status = 'PAID',
        is_paid = TRUE,
        verified_utr = v_clean_utr,
        amount_paid = ROUND(p_amount_paid, 2),
        paid_at = timezone('utc'::text, now()),
        verified_by = v_admin_email,
        payment_rejection_reason = NULL,
        status = CASE WHEN status = 'Pending' THEN 'Confirmed' ELSE status END,
        internal_notes = COALESCE(NULLIF(TRIM(p_notes), ''), internal_notes)
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;

    -- Generate atomic unique invoice number
    SELECT value INTO v_cfg FROM public.site_settings WHERE key = 'payment_config';
    IF v_cfg IS NOT NULL AND COALESCE(v_cfg ->> 'invoice_prefix', '') <> '' THEN
        v_prefix := UPPER(TRIM(v_cfg ->> 'invoice_prefix'));
    END IF;

    INSERT INTO public.invoice_counters (year, last_seq)
    VALUES (v_year, 1)
    ON CONFLICT (year) DO UPDATE SET last_seq = public.invoice_counters.last_seq + 1
    RETURNING last_seq INTO v_seq;

    v_inv_number := v_prefix || '-' || v_year::TEXT || '-' || lpad(v_seq::TEXT, 4, '0');
    v_end_time := public.minutes_to_slot(public.slot_to_minutes(v_booking.time_slot) + v_booking.duration_hours * 60);

    INSERT INTO public.invoices (
        invoice_number, booking_id, payment_id, booking_reference, invoice_date,
        customer_name, customer_phone, customer_email, service_name,
        session_date, session_time_slot, session_end_time,
        duration_hours, hourly_rate, subtotal_amount, tax_percent, tax_amount,
        total_amount, amount_paid, transaction_reference, payment_status, pdf_generated_at
    ) VALUES (
        v_inv_number, v_booking.id, v_payment.id, v_booking.reference, CURRENT_DATE,
        v_booking.customer_name, v_booking.customer_phone, v_booking.customer_email, v_booking.service,
        v_booking.booking_date, v_booking.time_slot, v_end_time,
        v_booking.duration_hours, v_booking.hourly_rate, v_booking.subtotal_amount,
        v_booking.tax_percent, v_booking.tax_amount, v_booking.total_amount,
        v_payment.amount_paid, v_clean_utr, 'PAID', timezone('utc'::text, now())
    )
    RETURNING * INTO v_invoice;

    RETURN jsonb_build_object(
        'already_verified', false,
        'booking', to_jsonb(v_booking),
        'payment', to_jsonb(v_payment),
        'invoice', to_jsonb(v_invoice)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- 8. RPC: ADMIN REJECT PAYMENT CLAIM
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reject_booking_payment(p_booking_id UUID, p_reason TEXT)
RETURNS JSONB AS $$
DECLARE
    v_admin_email TEXT;
    v_booking public.bookings%ROWTYPE;
BEGIN
    IF auth.role() <> 'authenticated' THEN
        RAISE EXCEPTION 'Administrator authentication required.';
    END IF;
    v_admin_email := COALESCE(auth.jwt() ->> 'email', 'admin');

    SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Booking not found.';
    END IF;
    IF v_booking.payment_status = 'PAID' THEN
        RAISE EXCEPTION 'Cannot reject an already verified PAID booking.';
    END IF;

    UPDATE public.bookings
    SET payment_status = 'PAYMENT_REJECTED',
        is_paid = FALSE,
        payment_rejection_reason = COALESCE(NULLIF(TRIM(p_reason), ''), 'Transaction reference could not be verified.'),
        verified_by = v_admin_email
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;

    INSERT INTO public.payments (
        booking_id, booking_reference, amount_expected, amount_paid, method,
        utr_reference, status, notes, submitted_by, verified_by, verified_at
    ) VALUES (
        v_booking.id, v_booking.reference, v_booking.total_amount, 0, 'UPI',
        v_booking.submitted_utr, 'PAYMENT_REJECTED', v_booking.payment_rejection_reason, 'admin', v_admin_email, timezone('utc'::text, now())
    );

    RETURN jsonb_build_object('ok', true, 'booking', to_jsonb(v_booking));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- 9. RLS POLICIES FOR NEW TABLES & PRIVATE INVOICE STORAGE BUCKET
-- --------------------------------------------------------------------
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage payments" ON public.payments;
CREATE POLICY "Admins manage payments" ON public.payments
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Admins manage invoices" ON public.invoices;
CREATE POLICY "Admins manage invoices" ON public.invoices
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Admins manage invoice counters" ON public.invoice_counters;
CREATE POLICY "Admins manage invoice counters" ON public.invoice_counters
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Public can view blocked slots" ON public.blocked_slots;
CREATE POLICY "Public can view blocked slots" ON public.blocked_slots
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Admins manage blocked slots" ON public.blocked_slots;
CREATE POLICY "Admins manage blocked slots" ON public.blocked_slots
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- Private storage bucket for PDF invoices (authenticated admin access only)
INSERT INTO storage.buckets (id, name, public)
VALUES ('invoices', 'invoices', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Admins upload invoices" ON storage.objects;
CREATE POLICY "Admins upload invoices" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'invoices');

DROP POLICY IF EXISTS "Admins read invoices" ON storage.objects;
CREATE POLICY "Admins read invoices" ON storage.objects
    FOR SELECT TO authenticated USING (bucket_id = 'invoices');

DROP POLICY IF EXISTS "Admins update invoices" ON storage.objects;
CREATE POLICY "Admins update invoices" ON storage.objects
    FOR UPDATE TO authenticated USING (bucket_id = 'invoices');

-- Seed default payment_config with studio business UPI ID
INSERT INTO public.site_settings (key, value, description)
VALUES (
  'payment_config',
  '{
    "upi_id": "7507726146@okbizaxis",
    "business_name": "Sharrix Studios",
    "hourly_rate": 1000,
    "tax_percent": 0,
    "gstin": "",
    "invoice_prefix": "SHX-INV"
  }'::jsonb,
  'UPI payment settings, hourly recording rate, optional tax, and invoice prefix'
)
ON CONFLICT (key) DO NOTHING;
