-- ====================================================================
-- SHARRIX STUDIOS — SEED DATA
-- Default services, gallery items, and initial studio configuration
-- ====================================================================

-- 1. SEED SERVICES
INSERT INTO public.services (number, title, intro, description, features, cta_text, is_popular, is_active, display_order)
VALUES
(
    '01',
    'Recording Sessions',
    '₹1,000 / hour — Neumann TLM 103 vocal & instrument tracking.',
    'Reserve our acoustically treated recording suite by the hour with transparent pricing. Ideal for singles, covers, voiceovers, podcasts, and guided vocal performances.',
    ARRAY['₹1,000 per hour flat rate', 'Neumann TLM 103 condenser mic', 'Acoustically isolated vocal booth', '24-bit / 96kHz WAV exports'],
    'Book Recording Session',
    TRUE,
    TRUE,
    1
),
(
    '02',
    'Music Production',
    'Turning your ideas into professional, release-ready songs.',
    'From lyrics, melodies, or simple voice notes, we produce full professional tracks with modern sound design, arrangements, beatmaking, and industry-standard quality ready for release across all streaming platforms.',
    ARRAY['Custom Beat & Arrangement', 'Modern Sound Design & Synths', 'Song Structure & Composition', 'Full Multi-track Stems Export'],
    'Enquire for Production',
    FALSE,
    TRUE,
    2
),
(
    '03',
    'Mix & Master',
    'Industry Standard Sound Balance & Polish.',
    'Balance, enhance, and polish your raw tracks into powerful, clean, streaming-ready sound across Spotify, Apple Music, YouTube, and club audio systems with precise EQ, compression, and loudness mastering.',
    ARRAY['Surgical EQ & Dynamic Compression', 'Vocal Cleaning & Pitch Correction', 'Stereo Imaging & Spatial Width', 'Streaming Loudness Optimization (LUFS)'],
    'Book Mix & Master',
    FALSE,
    TRUE,
    3
)
ON CONFLICT (title) DO NOTHING;

-- 2. SEED GALLERY
INSERT INTO public.gallery_items (title, category, image_url, span, display_order, is_published)
VALUES
('Control Room Atmosphere', 'Studio A', '/assets/hero.png', 'md:col-span-2 md:row-span-2', 1, TRUE),
('Mixing Console & Outboard Gear', 'Audio Desk', '/assets/console.png', 'md:col-span-1 md:row-span-1', 2, TRUE),
('Acoustic Vocal Booth', 'Neumann TLM 103 Suite', '/assets/booth.png', 'md:col-span-1 md:row-span-1', 3, TRUE),
('Sound Design & Production Suite', 'Production Room', '/assets/album1.png', 'md:col-span-2 md:row-span-1', 4, TRUE)
ON CONFLICT DO NOTHING;

-- 3. SEED SITE SETTINGS
INSERT INTO public.site_settings (key, value, description)
VALUES
('studio_info', '{
    "name": "Sharrix Studios",
    "tagline": "Same Game, Different Level",
    "subtagline": "All Your Music Needs, From Idea To Release, Under One Roof!",
    "founder": "Siddhant Kandalkar",
    "phone": "+91 7507726146",
    "whatsapp": "917507726146",
    "email": "contact@sharrixstudios.com",
    "instagram": "sharrixstudios",
    "instagram_url": "https://instagram.com/sharrixstudios",
    "address_line1": "Ground Floor, Shri Hari Niwas, RNB School Road",
    "address_line2": "Pawar Nagar, Samarth Colony, Thergaon",
    "city": "Pimpri-Chinchwad",
    "state": "Maharashtra",
    "pincode": "411033",
    "maps_url": "https://maps.google.com/?q=Sharrix+Studios+Thergaon+Pimpri-Chinchwad"
}'::jsonb, 'Studio core contact details and social links'),
('booking_config', '{
    "working_hours_start": "10:00 AM",
    "working_hours_end": "10:00 PM",
    "time_slots": ["10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM", "08:00 PM", "09:00 PM"],
    "durations": ["1 Hour", "2 Hours", "3 Hours", "4 Hours", "5 Hours", "6 Hours", "7 Hours", "8 Hours"],
    "max_advance_booking_days": 14,
    "require_deposit": true
}'::jsonb, 'Booking slot parameters and duration options'),
('payment_config', '{
    "upi_id": "7507726146@okbizaxis",
    "business_name": "Sharrix Studios",
    "hourly_rate": 1000,
    "tax_percent": 0,
    "gstin": "",
    "invoice_prefix": "SHX-INV"
}'::jsonb, 'Dynamic UPI payment link, hourly pricing, and invoice settings')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
