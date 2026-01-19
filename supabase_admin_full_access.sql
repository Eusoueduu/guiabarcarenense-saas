-- =============================================================================
-- PERMISSÕES TOTAIS PARA ADMIN (EXCLUIR E CONGELAR)
-- Rode este script no SQL Editor do Supabase.
-- =============================================================================
-- Este script garante que o Admin possa fazer DELETE e UPDATE em tudo,
-- funcionando em conjunto com as regras de visibilidade pública (SELECT) já criadas.

-- 1. GARANTIR A FUNÇÃO IS_ADMIN (Segurança)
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

-- 2. TABELA PROFILES (Usuários)
-- Remove políticas antigas de admin para evitar duplicidade/conflito
DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins System Access Profiles" ON public.profiles;

-- Cria política MESTRE para perfis (Permite SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Admins System Access Profiles" ON public.profiles
FOR ALL
USING (
    public.is_admin() 
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com' -- Seu email de fallback
);

-- 3. TABELA BUSINESSES (Empresas)
-- Remove políticas antigas de admin
DROP POLICY IF EXISTS "Admins can do everything on businesses" ON public.businesses;
DROP POLICY IF EXISTS "Admins System Access Businesses" ON public.businesses;

-- Cria política MESTRE para empresas (Permite Congelar e Excluir)
CREATE POLICY "Admins System Access Businesses" ON public.businesses
FOR ALL
USING (
    public.is_admin() 
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);

-- 4. TABELA REVIEWS (Avaliações)
-- Garante que o admin possa apagar avaliações impróprias
DROP POLICY IF EXISTS "Admins System Access Reviews" ON public.reviews;

CREATE POLICY "Admins System Access Reviews" ON public.reviews
FOR ALL
USING (
    public.is_admin() 
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);

-- 5. TABELA BUSINESS_PHOTOS (Fotos)
-- Garante que o admin possa apagar fotos impróprias
DROP POLICY IF EXISTS "Admins System Access Photos" ON public.business_photos;

CREATE POLICY "Admins System Access Photos" ON public.business_photos
FOR ALL
USING (
    public.is_admin() 
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);
