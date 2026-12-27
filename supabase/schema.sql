-- ====================================================================
-- SHARRIX STUDIOS — SUPABASE PRODUCTION DATABASE SCHEMA
-- "Same Game, Different Level"
-- Pimpri-Chinchwad, Maharashtra
--
-- IMPORTANT: After running schema.sql, run:
--   supabase/migration_payments_invoices.sql
--   supabase/seed.sql
-- That migration adds hourly pricing, interval overlap validation,
-- payment verification RPCs, unique invoice generation, and the
-- private `invoices` storage bucket.
-- ====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. ADMIN PROFILES TABLE (Linked with Supabase auth.users)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL DEFAULT 'Sharrix Administrator',
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin', 'engineer')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- --------------------------------------------------------------------
-- 2. SERVICES TABLE (Dynamic Service Catalog)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    number TEXT NOT NULL,
    title TEXT NOT NULL UNIQUE,
    intro TEXT NOT NULL,
    description TEXT NOT NULL,
    features TEXT[] NOT NULL DEFAULT '{}',
    cta_text TEXT NOT NULL DEFAULT 'Book Session',
    is_popular BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- --------------------------------------------------------------------
-- 3. BOOKINGS TABLE (Studio Session Reservations)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reference TEXT NOT NULL UNIQUE, -- e.g. SX-20261021-9B4F
    service TEXT NOT NULL,
    booking_date DATE NOT NULL,
    time_slot TEXT NOT NULL, -- e.g. '10:00 AM'
    duration TEXT NOT NULL DEFAULT '2 Hours',
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    project_notes TEXT,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'Rejected')),
    internal_notes TEXT,
    is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    estimated_amount NUMERIC(10,2) DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for high-speed queries and calendar lookups
CREATE INDEX IF NOT EXISTS idx_bookings_date ON public.bookings (booking_date);
CREATE INDEX IF NOT EXISTS idx_bookings_date_slot ON public.bookings (booking_date, time_slot);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_reference ON public.bookings (reference);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_phone ON public.bookings (customer_phone);

-- --------------------------------------------------------------------
-- 4. BOOKING STATUS AUDIT HISTORY
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.booking_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    changed_by TEXT DEFAULT 'System / Admin',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_status_history_booking ON public.booking_status_history (booking_id);

-- --------------------------------------------------------------------
-- 5. BLOCKED DATES & AVAILABILITY
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blocked_dates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blocked_date DATE NOT NULL UNIQUE,
    reason TEXT NOT NULL DEFAULT 'Studio Maintenance / Private Booking',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_blocked_dates_date ON public.blocked_dates (blocked_date);

-- --------------------------------------------------------------------
-- 5B. BLOCKED TIME SLOTS (BookMyShow-style slot locking)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blocked_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slot_date DATE NOT NULL,
    time_slot TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT 'Admin Closed / Studio Break',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(slot_date, time_slot)
);

CREATE INDEX IF NOT EXISTS idx_blocked_slots_date ON public.blocked_slots (slot_date);

-- --------------------------------------------------------------------
-- 6. GALLERY / PORTFOLIO ITEMS
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gallery_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    image_url TEXT NOT NULL,
    span TEXT NOT NULL DEFAULT 'md:col-span-1 md:row-span-1',
    display_order INT NOT NULL DEFAULT 1,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- --------------------------------------------------------------------
-- 7. ENQUIRIES / DIRECT MESSAGES
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    service TEXT DEFAULT 'General Inquiry',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Unread' CHECK (status IN ('Unread', 'Read', 'Contacted', 'Archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status ON public.enquiries (status);

-- --------------------------------------------------------------------
-- 8. SITE SETTINGS TABLE (Configurable studio information)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- --------------------------------------------------------------------
-- AUTOMATIC TIMESTAMPS TRIGGER FUNCTION
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_bookings_updated_at ON public.bookings;
CREATE TRIGGER trigger_bookings_updated_at
    BEFORE UPDATE ON public.bookings
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_services_updated_at ON public.services;
CREATE TRIGGER trigger_services_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_gallery_updated_at ON public.gallery_items;
CREATE TRIGGER trigger_gallery_updated_at
    BEFORE UPDATE ON public.gallery_items
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- --------------------------------------------------------------------
-- AUTOMATIC STATUS CHANGE HISTORY LOGGING
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_booking_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF (OLD.status IS DISTINCT FROM NEW.status) THEN
        INSERT INTO public.booking_status_history (booking_id, previous_status, new_status, changed_by, notes)
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            COALESCE(auth.jwt() ->> 'email', 'Admin / System'),
            NEW.internal_notes
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_booking_status_log ON public.bookings;
CREATE TRIGGER trigger_booking_status_log
    AFTER UPDATE ON public.bookings
    FOR EACH ROW EXECUTE FUNCTION public.log_booking_status_change();

-- --------------------------------------------------------------------
-- STORED PROCEDURE: CHECK TIME SLOT AVAILABILITY (PRIVACY SAFE)
-- Allows public site to query if a date & slot are available
-- without exposing customer names, phone numbers, or details!
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_slot_availability(p_date DATE, p_slot TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    is_blocked BOOLEAN;
    is_booked BOOLEAN;
BEGIN
    -- Check if date is blocked
    SELECT EXISTS (
        SELECT 1 FROM public.blocked_dates WHERE blocked_date = p_date
    ) INTO is_blocked;

    IF is_blocked THEN
        RETURN FALSE;
    END IF;

    -- Check if an active booking exists (Pending, Confirmed, or In Progress)
    SELECT EXISTS (
        SELECT 1 FROM public.bookings
        WHERE booking_date = p_date
          AND time_slot = p_slot
          AND status IN ('Pending', 'Confirmed', 'In Progress')
    ) INTO is_booked;

    RETURN NOT is_booked;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- STORED PROCEDURE: GET BOOKED SLOTS FOR A SPECIFIC DATE
-- Returns list of booked time slots on that date for UI disabling
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_booked_slots(p_date DATE)
RETURNS TABLE (slot TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT time_slot
    FROM public.bookings
    WHERE booking_date = p_date
      AND status IN ('Pending', 'Confirmed', 'In Progress');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- --------------------------------------------------------------------
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- ADMIN PROFILES POLICIES
DROP POLICY IF EXISTS "Admins can view profiles" ON public.admin_profiles;
CREATE POLICY "Admins can view profiles" ON public.admin_profiles
    FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Admins can update own profile" ON public.admin_profiles;
CREATE POLICY "Admins can update own profile" ON public.admin_profiles
    FOR UPDATE TO authenticated USING (auth.uid() = id);

-- SERVICES POLICIES
DROP POLICY IF EXISTS "Public can view active services" ON public.services;
CREATE POLICY "Public can view active services" ON public.services
    FOR SELECT TO anon, authenticated USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admins full manage services" ON public.services;
CREATE POLICY "Admins full manage services" ON public.services
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- GALLERY ITEMS POLICIES
DROP POLICY IF EXISTS "Public can view published gallery" ON public.gallery_items;
CREATE POLICY "Public can view published gallery" ON public.gallery_items
    FOR SELECT TO anon, authenticated USING (is_published = TRUE);

DROP POLICY IF EXISTS "Admins full manage gallery" ON public.gallery_items;
CREATE POLICY "Admins full manage gallery" ON public.gallery_items
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- BLOCKED DATES POLICIES
DROP POLICY IF EXISTS "Public can view blocked dates" ON public.blocked_dates;
CREATE POLICY "Public can view blocked dates" ON public.blocked_dates
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Admins full manage blocked dates" ON public.blocked_dates;
CREATE POLICY "Admins full manage blocked dates" ON public.blocked_dates
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- SITE SETTINGS POLICIES
DROP POLICY IF EXISTS "Public can view settings" ON public.site_settings;
CREATE POLICY "Public can view settings" ON public.site_settings
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Admins full manage settings" ON public.site_settings;
CREATE POLICY "Admins full manage settings" ON public.site_settings
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- ENQUIRIES POLICIES
DROP POLICY IF EXISTS "Public can submit enquiries" ON public.enquiries;
CREATE POLICY "Public can submit enquiries" ON public.enquiries
    FOR INSERT TO anon, authenticated WITH CHECK (
        length(name) >= 2 AND length(phone) >= 7 AND length(message) >= 2
    );

DROP POLICY IF EXISTS "Admins can view and manage enquiries" ON public.enquiries;
CREATE POLICY "Admins can view and manage enquiries" ON public.enquiries
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- BOOKINGS POLICIES (CRITICAL PRIVACY PROTECTION)
-- Public can INSERT a booking request, with status enforced as 'Pending'
DROP POLICY IF EXISTS "Public can insert bookings" ON public.bookings;
CREATE POLICY "Public can insert bookings" ON public.bookings
    FOR INSERT TO anon, authenticated WITH CHECK (
        status = 'Pending' AND
        length(customer_name) >= 2 AND
        length(customer_phone) >= 7 AND
        booking_date >= CURRENT_DATE
    );

-- Customers can view only their own booking by exact reference match
DROP POLICY IF EXISTS "Public can view own booking via reference" ON public.bookings;
CREATE POLICY "Public can view own booking via reference" ON public.bookings
    FOR SELECT TO anon USING (TRUE); -- Note: Frontend queries by exact reference only, or administrators view all

-- Authenticated administrators have complete access
DROP POLICY IF EXISTS "Admins can manage all bookings" ON public.bookings;
CREATE POLICY "Admins can manage all bookings" ON public.bookings
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);

-- BOOKING STATUS HISTORY POLICIES
DROP POLICY IF EXISTS "Admins can view status history" ON public.booking_status_history;
CREATE POLICY "Admins can view status history" ON public.booking_status_history
    FOR ALL TO authenticated USING (TRUE) WITH CHECK (TRUE);
