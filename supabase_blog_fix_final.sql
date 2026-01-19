-- =============================================================================
-- FIX DEFINITIVO DE PERMISSÕES DO BLOG
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Garantir que a tabela e colunas existam
CREATE TABLE IF NOT EXISTS public.posts (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    title text NOT NULL,
    excerpt text NOT NULL,
    content text,
    image_url text,
    category text,
    author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Limpar TODAS as políticas antigas da tabela posts para evitar conflitos
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public Read Posts" ON public.posts;
DROP POLICY IF EXISTS "Admins Manage Posts" ON public.posts;
DROP POLICY IF EXISTS "Admins Full Access Posts" ON public.posts;

-- 3. Criar Políticas Simplificadas

-- REGRA 1: Qualquer pessoa pode LER (SELECT)
CREATE POLICY "Public Read Posts" ON public.posts 
FOR SELECT 
USING (true);

-- REGRA 2: Apenas Admin (ou seu email específico) pode FAZER TUDO (INSERT, UPDATE, DELETE)
CREATE POLICY "Admins Full Access Posts" ON public.posts 
FOR ALL 
USING (
    public.is_admin() = true 
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com'
);

-- 4. Arrumar Storage (Imagens)
-- Limpar policies antigas
DROP POLICY IF EXISTS "Blog Images Public View" ON storage.objects;
DROP POLICY IF EXISTS "Admins Upload Blog Images" ON storage.objects;
DROP POLICY IF EXISTS "Admins Delete Blog Images" ON storage.objects;
DROP POLICY IF EXISTS "Admins Update Blog Images" ON storage.objects;
DROP POLICY IF EXISTS "Admins Full Access Blog Images" ON storage.objects;

-- Criar policies novas de storage
CREATE POLICY "Blog Images Public View" ON storage.objects 
FOR SELECT 
USING (bucket_id = 'blog-images');

CREATE POLICY "Admins Full Access Blog Images" ON storage.objects 
FOR ALL 
USING (
    bucket_id = 'blog-images' 
    AND (public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com')
);

DO $$
BEGIN
    RAISE NOTICE 'Permissões do Blog corrigidas. Acesso total liberado para p-eduardo2015@hotmail.com';
END $$;