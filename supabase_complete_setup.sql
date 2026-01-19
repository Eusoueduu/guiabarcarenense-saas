-- =============================================================================
-- GUIA LOCAL - SETUP COMPLETO (SCHEMA + STORAGE + POLICIES)
-- Rode este script no SQL Editor do Supabase para configurar todo o backend.
-- =============================================================================

-- 1. EXTENSÕES E TIPOS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('user', 'business', 'admin');
    CREATE TYPE plan_type AS ENUM ('basic', 'professional', 'premium');
    CREATE TYPE sub_status AS ENUM ('active', 'canceled', 'past_due', 'trial');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. TABELAS PRINCIPAIS

-- Tabela de Perfis
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email text UNIQUE NOT NULL,
    full_name text,
    avatar_url text,
    role user_role DEFAULT 'user'::user_role,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Estabelecimentos (Com campos Premium)
CREATE TABLE IF NOT EXISTS public.businesses (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    slug text UNIQUE,
    description text,
    category text NOT NULL, 
    plan plan_type DEFAULT 'basic'::plan_type,
    subscription_status sub_status DEFAULT 'active'::sub_status,
    -- Endereço
    address_text text,
    city text DEFAULT 'São Paulo',
    state text DEFAULT 'SP',
    lat double precision,
    lng double precision,
    -- Contato
    phone text,
    whatsapp text,
    email_contact text,
    website text,
    instagram text,
    facebook text,
    -- Detalhes
    payment_methods text[],
    amenities text[],
    business_hours jsonb,
    image_url text,
    -- Métricas
    total_views integer DEFAULT 0,
    average_rating numeric(3,1) DEFAULT 0.0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Fotos da Galeria
CREATE TABLE IF NOT EXISTS public.business_photos (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    url text NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Avaliações
CREATE TABLE IF NOT EXISTS public.reviews (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    rating integer CHECK (rating >= 1 AND rating <= 5),
    comment text,
    response text, -- Resposta do dono
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_id, user_id)
);

-- Tabela de Likes
CREATE TABLE IF NOT EXISTS public.likes (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(business_id, user_id)
);

-- Tabela de Categorias
CREATE TABLE IF NOT EXISTS public.categories (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL UNIQUE,
    slug text UNIQUE NOT NULL,
    icon_key text,
    color_theme text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. STORAGE (BUCKETS E POLÍTICAS DE ARQUIVO)

-- Bucket: avatars
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatars Public View" ON storage.objects;
CREATE POLICY "Avatars Public View" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Avatars Upload Own" ON storage.objects;
CREATE POLICY "Avatars Upload Own" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Avatars Update Own" ON storage.objects;
CREATE POLICY "Avatars Update Own" ON storage.objects FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Avatars Delete Own" ON storage.objects;
CREATE POLICY "Avatars Delete Own" ON storage.objects FOR DELETE USING (bucket_id = 'avatars' AND auth.uid() = owner);

-- Bucket: business-images
INSERT INTO storage.buckets (id, name, public) VALUES ('business-images', 'business-images', true) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Business Img Public View" ON storage.objects;
CREATE POLICY "Business Img Public View" ON storage.objects FOR SELECT USING (bucket_id = 'business-images');

DROP POLICY IF EXISTS "Business Img Upload Auth" ON storage.objects;
CREATE POLICY "Business Img Upload Auth" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'business-images' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Business Img Update Own" ON storage.objects;
CREATE POLICY "Business Img Update Own" ON storage.objects FOR UPDATE USING (bucket_id = 'business-images' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Business Img Delete Own" ON storage.objects;
CREATE POLICY "Business Img Delete Own" ON storage.objects FOR DELETE USING (bucket_id = 'business-images' AND auth.uid() = owner);

-- 4. ROW LEVEL SECURITY (RLS) - Permissões de Dados

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

-- Limpar policies antigas para recriar (Tabelas)
DROP POLICY IF EXISTS "Public Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;

DROP POLICY IF EXISTS "Public Businesses" ON public.businesses;
DROP POLICY IF EXISTS "Owners update business" ON public.businesses;
DROP POLICY IF EXISTS "Auth create business" ON public.businesses;
DROP POLICY IF EXISTS "Admins can do everything on businesses" ON public.businesses;

DROP POLICY IF EXISTS "Public Photos" ON public.business_photos;
DROP POLICY IF EXISTS "Owners manage photos" ON public.business_photos;
DROP POLICY IF EXISTS "Owners insert photos" ON public.business_photos;
DROP POLICY IF EXISTS "Public Reviews" ON public.reviews;
DROP POLICY IF EXISTS "Auth create review" ON public.reviews;
DROP POLICY IF EXISTS "Owner delete review" ON public.reviews;
DROP POLICY IF EXISTS "Owner reply review" ON public.reviews;
DROP POLICY IF EXISTS "Public Likes" ON public.likes;
DROP POLICY IF EXISTS "Auth manage likes" ON public.likes;

-- 4.1 FUNÇÃO DE HELPER PARA ADMIN (SECURITY DEFINER)
-- Evita recursão infinita ao checar role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid()
    AND role = 'admin'
  );
$$;

-- Profiles
CREATE POLICY "Public Profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
-- Admin Profile Policy
CREATE POLICY "Admins can do everything on profiles" ON public.profiles FOR ALL USING (
    auth.jwt() ->> 'email' = 'p-eduardo2015@hotmail.com' OR public.is_admin()
);

-- Businesses
CREATE POLICY "Public Businesses" ON public.businesses FOR SELECT USING (true);
CREATE POLICY "Owners update business" ON public.businesses FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Auth create business" ON public.businesses FOR INSERT WITH CHECK (auth.uid() = owner_id);
-- Admin Business Policy
CREATE POLICY "Admins can do everything on businesses" ON public.businesses FOR ALL USING (
    auth.jwt() ->> 'email' = 'p-eduardo2015@hotmail.com' OR public.is_admin()
);

-- Business Photos
CREATE POLICY "Public Photos" ON public.business_photos FOR SELECT USING (true);
CREATE POLICY "Owners manage photos" ON public.business_photos FOR ALL USING (
    auth.uid() IN (SELECT owner_id FROM public.businesses WHERE id = business_photos.business_id)
);
CREATE POLICY "Owners insert photos" ON public.business_photos FOR INSERT WITH CHECK (
    auth.uid() IN (SELECT owner_id FROM public.businesses WHERE id = business_id)
);

-- Reviews (INCLUINDO A FUNCIONALIDADE PREMIUM DE DELETAR/RESPONDER)
CREATE POLICY "Public Reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Auth create review" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy crítica: Permite ao DONO do estabelecimento apagar qualquer review no seu estabelecimento
CREATE POLICY "Owner delete review" ON public.reviews FOR DELETE USING (
    auth.uid() IN (SELECT owner_id FROM public.businesses WHERE id = reviews.business_id)
    OR auth.uid() = user_id -- O próprio autor também pode apagar
);

-- Policy crítica: Permite ao DONO responder (Update na coluna response)
CREATE POLICY "Owner reply review" ON public.reviews FOR UPDATE USING (
    auth.uid() IN (SELECT owner_id FROM public.businesses WHERE id = reviews.business_id)
);

-- Likes
CREATE POLICY "Public Likes" ON public.likes FOR SELECT USING (true);
CREATE POLICY "Auth manage likes" ON public.likes FOR ALL USING (auth.uid() = user_id);

-- 5. FUNÇÕES E TRIGGERS

-- Trigger para criar perfil automaticamente ao cadastrar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER SECURITY DEFINER SET search_path = public
LANGUAGE plpgsql AS $$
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Trigger para atualizar média de notas automaticamente
CREATE OR REPLACE FUNCTION update_business_rating()
RETURNS TRIGGER AS $$
DECLARE
    _avg_rating numeric;
BEGIN
    SELECT AVG(rating) INTO _avg_rating FROM public.reviews
    WHERE business_id = (CASE WHEN TG_OP = 'DELETE' THEN OLD.business_id ELSE NEW.business_id END);

    UPDATE public.businesses
    SET average_rating = COALESCE(ROUND(_avg_rating, 1), 0.0)
    WHERE id = (CASE WHEN TG_OP = 'DELETE' THEN OLD.business_id ELSE NEW.business_id END);
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_review_change ON public.reviews;
CREATE TRIGGER on_review_change
    AFTER INSERT OR UPDATE OR DELETE ON public.reviews
    FOR EACH ROW EXECUTE PROCEDURE update_business_rating();
