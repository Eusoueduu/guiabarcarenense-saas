
-- =============================================================================
-- REFORÇO DE SCHEMA PARA UPGRADES (SEGURO - NÃO APAGA DADOS)
-- =============================================================================

-- 1. Garante que o ENUM de planos existe (Adiciona apenas se faltar)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'plan_type') THEN
        CREATE TYPE plan_type AS ENUM ('basic', 'professional', 'premium');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Garante que o ENUM de status existe
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sub_status') THEN
        CREATE TYPE sub_status AS ENUM ('active', 'canceled', 'past_due', 'trial');
    END IF;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Adiciona as colunas necessárias na tabela de empresas se elas não existirem
ALTER TABLE public.businesses 
    ADD COLUMN IF NOT EXISTS plan plan_type DEFAULT 'basic'::plan_type,
    ADD COLUMN IF NOT EXISTS subscription_status sub_status DEFAULT 'active'::sub_status;

-- 4. Atualiza a política de segurança (RLS)
-- Isso permite que o dono altere o plano (Necessário para a simulação de checkout)
DROP POLICY IF EXISTS "Owners update business" ON public.businesses;
CREATE POLICY "Owners update business" ON public.businesses 
FOR UPDATE USING (auth.uid() = owner_id);

-- 5. Garante que o Admin também tenha acesso total (incluindo deletar)
DROP POLICY IF EXISTS "Admins Full Access Businesses" ON public.businesses;
CREATE POLICY "Admins Full Access Businesses" ON public.businesses
FOR ALL USING ( public.is_admin() = true );

DO $$
BEGIN
    RAISE NOTICE 'Schema de upgrade validado com sucesso. Nenhuma alteração destrutiva foi realizada.';
END $$;
