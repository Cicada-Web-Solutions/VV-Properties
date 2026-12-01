-- V.V Properties — Complete Supabase PostgreSQL Schema & RLS Policies
-- Run this migration in the Supabase SQL Editor or via Supabase CLI (`supabase db push`).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES & ADMIN ROLE HELPER
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Automatically create a profile row when a new Supabase Auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 2. UPDATED_AT TRIGGER HELPER
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 3. PROPERTIES & PROPERTY IMAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  short_description TEXT NOT NULL DEFAULT '',
  property_type TEXT NOT NULL CHECK (
    property_type IN (
      'Residential Plot',
      'House',
      'Villa',
      'Apartment',
      'Commercial Property',
      'Farmland',
      'Agricultural Land',
      'Other'
    )
  ),
  location TEXT NOT NULL,
  micro_location TEXT,
  price NUMERIC(14, 2),
  price_label TEXT,
  price_on_request BOOLEAN NOT NULL DEFAULT FALSE,
  area_value NUMERIC(12, 2),
  area_unit TEXT NOT NULL DEFAULT 'sq ft',
  plot_dimensions TEXT,
  availability_status TEXT NOT NULL DEFAULT 'Available' CHECK (
    availability_status IN ('Available', 'Booked', 'Sold')
  ),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  amenities TEXT[] NOT NULL DEFAULT '{}',
  nearby_landmarks TEXT[] NOT NULL DEFAULT '{}',
  approval_details TEXT,
  map_url TEXT,
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  cover_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_properties_published_featured
  ON public.properties (is_published, is_featured, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_properties_location
  ON public.properties (location);
CREATE INDEX IF NOT EXISTS idx_properties_type
  ON public.properties (property_type);
CREATE INDEX IF NOT EXISTS idx_properties_status
  ON public.properties (availability_status);
CREATE INDEX IF NOT EXISTS idx_properties_price
  ON public.properties (price);

DROP TRIGGER IF EXISTS trg_properties_updated_at ON public.properties;
CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.property_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_property_images_property
  ON public.property_images (property_id, display_order ASC);

-- ============================================================================
-- 4. REELS / VIDEO TOURS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (
    category IN (
      'Property Tour',
      'Site Walkthrough',
      'Customer Testimonial',
      'Location Highlight',
      'Latest Update'
    )
  ),
  location TEXT,
  source_type TEXT NOT NULL DEFAULT 'instagram' CHECK (
    source_type IN ('instagram', 'hosted_video', 'uploaded_video')
  ),
  instagram_url TEXT,
  video_url TEXT,
  thumbnail_url TEXT NOT NULL,
  duration_label TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reels_published_order
  ON public.reels (is_published, display_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS trg_reels_updated_at ON public.reels;
CREATE TRIGGER trg_reels_updated_at
  BEFORE UPDATE ON public.reels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. ENQUIRIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  property_title TEXT,
  interested_property_type TEXT,
  preferred_location TEXT,
  budget_range TEXT,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (
    status IN ('New', 'Contacted', 'Qualified', 'Closed')
  ),
  internal_notes TEXT NOT NULL DEFAULT '',
  source_page TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status_created
  ON public.enquiries (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_enquiries_updated_at ON public.enquiries;
CREATE TRIGGER trg_enquiries_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. SITE SETTINGS (SINGLETON)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name TEXT NOT NULL DEFAULT 'V.V Properties',
  logo_url TEXT NOT NULL DEFAULT '/assets/logo.png',
  hero_images TEXT[] NOT NULL DEFAULT ARRAY[
    '/images/hero-villa.jpg',
    '/images/villa-duplex.jpg',
    '/images/intro-courtyard.jpg',
    '/images/independent-house.jpg',
    '/images/plot-layout.jpg',
    '/images/commercial-hub.jpg',
    '/images/cta-twilight.jpg'
  ],
  phone TEXT NOT NULL DEFAULT '',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  office_address TEXT NOT NULL DEFAULT 'Gandhinagar, Saibaba Colony, Coimbatore, Tamil Nadu 641043',
  business_hours TEXT NOT NULL DEFAULT '9:00 AM - 9:00 PM Daily',
  google_business_url TEXT NOT NULL DEFAULT 'https://share.google/fDOmLb0wC5DmyDlMF',
  google_place_id TEXT NOT NULL DEFAULT '',
  google_maps_embed_url TEXT NOT NULL DEFAULT 'https://www.google.com/maps?q=11.0337893,76.9532122&z=16&output=embed',
  instagram_url TEXT NOT NULL DEFAULT '',
  instagram_handle TEXT NOT NULL DEFAULT '',
  facebook_url TEXT NOT NULL DEFAULT '',
  youtube_url TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  x_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Admins can manage profiles"
  ON public.profiles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Properties
CREATE POLICY "Public can read published properties"
  ON public.properties FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "Admins can insert properties"
  ON public.properties FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update properties"
  ON public.properties FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete properties"
  ON public.properties FOR DELETE
  USING (public.is_admin());

-- Property images
CREATE POLICY "Public can read images of published properties"
  ON public.property_images FOR SELECT
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND p.is_published = TRUE
    )
  );

CREATE POLICY "Admins can manage property images"
  ON public.property_images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Reels
CREATE POLICY "Public can read published reels"
  ON public.reels FOR SELECT
  USING (is_published = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage reels"
  ON public.reels FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Enquiries (Public can INSERT enquiries; only Admins can SELECT/UPDATE/DELETE)
CREATE POLICY "Public can submit enquiries"
  ON public.enquiries FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "Admins can read and manage enquiries"
  ON public.enquiries FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can update enquiries"
  ON public.enquiries FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete enquiries"
  ON public.enquiries FOR DELETE
  USING (public.is_admin());

-- Site settings
CREATE POLICY "Public can read site settings"
  ON public.site_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins can update site settings"
  ON public.site_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 8. SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('property-images', 'property-images', TRUE),
  ('reels-media', 'reels-media', TRUE),
  ('brand-assets', 'brand-assets', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for media buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('property-images', 'reels-media', 'brand-assets'));

CREATE POLICY "Admins can upload to media buckets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('property-images', 'reels-media', 'brand-assets')
    AND public.is_admin()
  );

CREATE POLICY "Admins can update media buckets"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('property-images', 'reels-media', 'brand-assets')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('property-images', 'reels-media', 'brand-assets')
    AND public.is_admin()
  );

CREATE POLICY "Admins can delete from media buckets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('property-images', 'reels-media', 'brand-assets')
    AND public.is_admin()
  );
