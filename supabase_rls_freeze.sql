-- =============================================================================
-- ATUALIZAÇÃO DE VISIBILIDADE (CONGELAMENTO POR FALTA DE PAGAMENTO)
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Remove a política antiga que permitia ver tudo
DROP POLICY IF EXISTS "Public Businesses" ON public.businesses;

-- 2. Cria a nova política de visibilidade inteligente
-- Regra:
-- - Se for Admin: Vê tudo.
-- - Se for Dono: Vê a sua própria (mesmo que devendo).
-- - Se for Público/Outros: Só vê se status for 'active' ou 'trial'.
CREATE POLICY "Public Businesses" ON public.businesses 
FOR SELECT USING (
  (subscription_status IN ('active', 'trial')) -- Público vê apenas ativos
  OR 
  (auth.uid() = owner_id) -- Dono vê sua empresa (mesmo congelada)
  OR 
  (public.is_admin()) -- Admin vê tudo
);

-- 3. Atualizar status de teste para garantir funcionamento
-- (Opcional) Define algumas empresas como past_due para testar a ocultação se necessário
-- UPDATE public.businesses SET subscription_status = 'past_due' WHERE name LIKE '%Teste Inadimplente%';
