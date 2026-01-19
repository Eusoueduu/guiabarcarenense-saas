-- =============================================================================
-- FIX DEFINITIVO DE PERMISSÕES (ADMIN FULL ACCESS)
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Função Segura para verificar Admin
-- (Usamos SECURITY DEFINER para que ela rode com permissão máxima e não seja bloqueada pelo próprio RLS)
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

-- =============================================================================
-- TABELA PROFILES (Usuários)
-- =============================================================================
-- Remove TODAS as policies antigas para evitar conflitos
DROP POLICY IF EXISTS "Public Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins System Access Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;

-- Recria Policies
-- 1. Leitura Pública
CREATE POLICY "Public Profiles" ON public.profiles FOR SELECT USING (true);
-- 2. Usuário edita a si mesmo
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
-- 3. ADMIN: Permissão TOTAL (Select, Insert, Update, Delete)
CREATE POLICY "Admins Full Access Profiles" ON public.profiles
FOR ALL
USING (
    public.is_admin() = true
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com' -- Seu email mestre como fallback
);

-- =============================================================================
-- TABELA BUSINESSES (Empresas)
-- =============================================================================
DROP POLICY IF EXISTS "Public Businesses" ON public.businesses;
DROP POLICY IF EXISTS "Owners update business" ON public.businesses;
DROP POLICY IF EXISTS "Auth create business" ON public.businesses;
DROP POLICY IF EXISTS "Admins System Access Businesses" ON public.businesses;
DROP POLICY IF EXISTS "Admins can do everything on businesses" ON public.businesses;

-- Recria Policies
-- 1. Visibilidade: Admin e Dono veem tudo. Público vê apenas ativos.
CREATE POLICY "Public Businesses Visibility" ON public.businesses 
FOR SELECT USING (
  (subscription_status IN ('active', 'trial')) 
  OR (auth.uid() = owner_id)
  OR (public.is_admin() = true)
);
-- 2. Dono edita sua empresa
CREATE POLICY "Owners update business" ON public.businesses FOR UPDATE USING (auth.uid() = owner_id);
-- 3. Usuário autenticado cria empresa
CREATE POLICY "Auth create business" ON public.businesses FOR INSERT WITH CHECK (auth.uid() = owner_id);
-- 4. ADMIN: Permissão TOTAL (Congelar, Excluir, Editar)
CREATE POLICY "Admins Full Access Businesses" ON public.businesses
FOR ALL
USING (
    public.is_admin() = true
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);

-- =============================================================================
-- TABELA REVIEWS & PHOTOS (Garante que Admin pode moderar)
-- =============================================================================
DROP POLICY IF EXISTS "Admins Full Access Reviews" ON public.reviews;
CREATE POLICY "Admins Full Access Reviews" ON public.reviews FOR ALL USING (
    public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);

DROP POLICY IF EXISTS "Admins Full Access Photos" ON public.business_photos;
CREATE POLICY "Admins Full Access Photos" ON public.business_photos FOR ALL USING (
    public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);

-- =============================================================================
-- FINALIZAÇÃO
-- =============================================================================
-- Garante que o RLS está ativo
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    RAISE NOTICE 'Permissões de Admin resetadas e aplicadas com sucesso.';
END $$;
