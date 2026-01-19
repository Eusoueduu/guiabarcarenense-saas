-- =============================================================================
-- ATUALIZAÇÃO DE SCHEMA - NOVAS FUNCIONALIDADES
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Adicionar coluna para Comodidades (Amenities)
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS amenities text[];

-- 2. Garantir que as colunas do plano profissional existam (caso não tenham sido criadas)
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS whatsapp text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS instagram text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS facebook text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS website text;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS lat double precision;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS lng double precision;
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS payment_methods text[];
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS business_hours jsonb;

-- 3. Garantir tabela de fotos
CREATE TABLE IF NOT EXISTS public.business_photos (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
    url text NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Permissões de fotos (RLS)
ALTER TABLE public.business_photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Photos" ON public.business_photos;
CREATE POLICY "Public Photos" ON public.business_photos FOR SELECT USING (true);

DROP POLICY IF EXISTS "Owners manage photos" ON public.business_photos;
CREATE POLICY "Owners manage photos" ON public.business_photos FOR ALL USING (
    auth.uid() IN (
        SELECT owner_id FROM public.businesses WHERE id = business_photos.business_id
    )
);

-- 5. Política para INSERT de fotos (necessária para upload inicial onde a row ainda não existe para select)
DROP POLICY IF EXISTS "Owners insert photos" ON public.business_photos;
CREATE POLICY "Owners insert photos" ON public.business_photos FOR INSERT WITH CHECK (
    auth.uid() IN (
        SELECT owner_id FROM public.businesses WHERE id = business_id
    )
);