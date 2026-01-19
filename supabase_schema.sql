-- =============================================================================
-- GUIA LOCAL - SCHEMA COMPLETO CORRIGIDO (VERSÃO FINAL)
-- =============================================================================

-- 1. LIMPEZA DE FUNÇÕES ANTIGAS (Para evitar conflitos)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user;

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TIPOS E ENUMS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('user', 'business', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE plan_type AS ENUM ('basic', 'professional', 'premium');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE sub_status AS ENUM ('active', 'canceled', 'past_due', 'trial');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. CRIAÇÃO DE TABELAS

-- 3.1 PERFIS
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email text UNIQUE NOT NULL,
    full_name text,
    avatar_url text,
    role user_role DEFAULT 'user'::user_role,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3.2 ESTABELECIMENTOS
CREATE TABLE IF NOT EXISTS public.businesses (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    slug text UNIQUE,
    description text,
    category text NOT NULL, 
    plan plan_type DEFAULT 'basic'::plan_type,
    subscription_status sub_status DEFAULT 'active'::sub_status,
    stripe_customer_id text,
    address_text text,
    city text DEFAULT 'São Paulo',
    state text DEFAULT 'SP',
    phone text,
    whatsapp text,
    email_contact text,
    website text,
    instagram text,
    facebook text,
    payment_methods text[],
    business_hours jsonb,
    image_url text,
    lat double precision,
    lng double precision,
    total_views integer DEFAULT 0,
    total_likes integer DEFAULT 0,
    average_rating numeric(3,1) DEFAULT 0.0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3.3 FOTOS
CREATE TABLE IF NOT EXISTS public.business_photos (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    url text NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3.4 AVALIAÇÕES
CREATE TABLE IF NOT EXISTS public.reviews (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    rating integer CHECK (rating >= 1 AND rating <= 5),
    comment text,
    response text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_id, user_id)
);

-- 3.5 LIKES
CREATE TABLE IF NOT EXISTS public.likes (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_id, user_id)
);

-- 3.6 ANALYTICS
CREATE TABLE IF NOT EXISTS public.daily_metrics (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    date date DEFAULT CURRENT_DATE,
    views_count integer DEFAULT 0,
    likes_count integer DEFAULT 0,
    UNIQUE(business_id, date)
);

-- 3.7 CATEGORIAS
CREATE TABLE IF NOT EXISTS public.categories (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL UNIQUE,
    slug text UNIQUE NOT NULL,
    icon_key text,
    color_theme text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. POLÍTICAS DE SEGURANÇA (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_metrics ENABLE ROW LEVEL SECURITY;

-- Reset policies
DROP POLICY IF EXISTS "Public Profiles" ON public.profiles;
CREATE POLICY "Public Profiles" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Public Businesses" ON public.businesses;
CREATE POLICY "Public Businesses" ON public.businesses FOR SELECT USING (true);

DROP POLICY IF EXISTS "Owners can update business" ON public.businesses;
CREATE POLICY "Owners can update business" ON public.businesses FOR ALL USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Authenticated can create business" ON public.businesses;
CREATE POLICY "Authenticated can create business" ON public.businesses FOR INSERT WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Public Reviews" ON public.reviews;
CREATE POLICY "Public Reviews" ON public.reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated can create review" ON public.reviews;
CREATE POLICY "Authenticated can create review" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public Likes" ON public.likes;
CREATE POLICY "Public Likes" ON public.likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated can manage likes" ON public.likes;
CREATE POLICY "Authenticated can manage likes" ON public.likes FOR ALL USING (auth.uid() = user_id);

-- 5. CORREÇÃO CRÍTICA DO TRIGGER (SECURITY DEFINER)
-- Isso corrige o "Database error saving new user"

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER -- Importante: Roda com permissões de admin
SET search_path = public -- Importante: Garante o schema correto
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, avatar_url)
    VALUES (
        new.id, 
        new.email, 
        COALESCE(new.raw_user_meta_data->>'full_name', 'Novo Usuário'),
        COALESCE((new.raw_user_meta_data->>'role')::user_role, 'user'::user_role),
        new.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role;
    RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. DADOS INICIAIS (Seeding Categorias)
-- Usamos ON CONFLICT (slug) para evitar erro se a categoria já existir com outro nome
INSERT INTO public.categories (name, slug, icon_key, color_theme) VALUES
('Restaurantes', 'restaurantes', 'Utensils', 'orange'),
('Cafeterias', 'cafeterias', 'Coffee', 'amber'),
('Mercados', 'mercados', 'ShoppingCart', 'green'),
('Serviços', 'servicos', 'Briefcase', 'blue'),
('Academias', 'academias', 'Dumbbell', 'red'),
('Beleza', 'beleza', 'Scissors', 'pink'),
('Automotivo', 'automotivo', 'Car', 'slate'),
('Lazer', 'lazer', 'Music', 'purple')
ON CONFLICT (slug) DO NOTHING;