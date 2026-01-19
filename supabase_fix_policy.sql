-- =============================================================================
-- FIX PARA ERRO DE RECURSÃO INFINITA EM POLICIES
-- Rode este script no SQL Editor do Supabase para corrigir o acesso de Admin
-- =============================================================================

-- 1. Cria uma função segura para verificar se é admin
-- SECURITY DEFINER: Roda com permissões de superusuário, ignorando o RLS da tabela profiles ao fazer a checagem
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

-- 2. Recria a política de PERFIS usando a função segura
DROP POLICY IF EXISTS "Admins can do everything on profiles" ON public.profiles;

CREATE POLICY "Admins can do everything on profiles" 
ON public.profiles 
FOR ALL 
USING (
  -- Permite se for o e-mail mestre OU se a função retornar true
  auth.jwt() ->> 'email' = 'p-eduardo2015@hotmail.com' 
  OR public.is_admin()
);

-- 3. Recria a política de EMPRESAS usando a função segura
DROP POLICY IF EXISTS "Admins can do everything on businesses" ON public.businesses;

CREATE POLICY "Admins can do everything on businesses" 
ON public.businesses 
FOR ALL 
USING (
  auth.jwt() ->> 'email' = 'p-eduardo2015@hotmail.com' 
  OR public.is_admin()
);

-- 4. Confirmação (Opcional, apenas para log)
DO $$
BEGIN
    RAISE NOTICE 'Políticas de Admin corrigidas com sucesso.';
END $$;
