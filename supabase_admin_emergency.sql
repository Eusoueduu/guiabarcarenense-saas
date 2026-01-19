
-- =============================================================================
-- SCRIPT DE EMERGÊNCIA: LIBERAÇÃO TOTAL PARA O ADMIN
-- Rode este script no SQL Editor do Supabase IMEDIATAMENTE.
-- =============================================================================

-- 1. Garante que seu usuário É admin
UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'p-eduardo2015@hotmail.com';

-- 2. Remove TODAS as políticas complexas que podem estar falhando na tabela de empresas
DROP POLICY IF EXISTS "Public Businesses" ON public.businesses;
DROP POLICY IF EXISTS "Public Businesses Visibility" ON public.businesses;
DROP POLICY IF EXISTS "Admins Full Access Businesses" ON public.businesses;
DROP POLICY IF EXISTS "Owners update business" ON public.businesses;
DROP POLICY IF EXISTS "Auth create business" ON public.businesses;
DROP POLICY IF EXISTS "Admins System Access Businesses" ON public.businesses;
DROP POLICY IF EXISTS "Public Read" ON public.businesses;
DROP POLICY IF EXISTS "Admin Full Access" ON public.businesses;
DROP POLICY IF EXISTS "Owner Update" ON public.businesses;

-- 3. Cria novas políticas LIMPAS e DIRETA

-- Política 1: Visibilidade (Público vê ativos, Dono vê tudo dele, Admin vê tudo)
CREATE POLICY "Unified Visibility" ON public.businesses 
FOR SELECT 
USING (
  subscription_status IN ('active', 'trial') 
  OR auth.uid() = owner_id
  OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
  OR auth.jwt() ->> 'email' = 'p-eduardo2015@hotmail.com'
);

-- Política 2: Admin FAZ TUDO (Bypass duro pelo e-mail para garantir)
CREATE POLICY "Admin Super Access" ON public.businesses 
FOR ALL 
USING (
  auth.jwt() ->> 'email' = 'p-eduardo2015@hotmail.com' 
  OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
);

-- Política 3: Dono pode Editar a própria empresa
CREATE POLICY "Owner Edit Own" ON public.businesses 
FOR UPDATE 
USING (auth.uid() = owner_id);

-- Política 4: Usuário logado pode Criar empresa
CREATE POLICY "User Create" ON public.businesses 
FOR INSERT 
WITH CHECK (auth.uid() = owner_id);

-- Confirmação
DO $$
BEGIN
    RAISE NOTICE 'Permissões de emergência aplicadas. O usuário p-eduardo2015@hotmail.com tem controle total.';
END $$;
