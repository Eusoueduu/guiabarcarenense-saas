-- =============================================================================
-- ATUALIZAÇÃO SEGURA DO BLOG (EDITION & DELETE FIX)
-- =============================================================================

-- 1. Garantir que a coluna 'content' existe (caso o script anterior tenha sido parcial)
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS content text;
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now());

-- 2. Reforçar Políticas de Segurança (RLS) para permitir UPDATE e DELETE pelo Admin
-- Primeiro, dropamos a policy antiga para recriar com permissões explícitas, se necessário
DROP POLICY IF EXISTS "Admins Manage Posts" ON public.posts;

-- Recria a policy abrangente (ALL inclui SELECT, INSERT, UPDATE, DELETE)
CREATE POLICY "Admins Manage Posts" ON public.posts 
FOR ALL 
USING ( 
    public.is_admin() = true 
    OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com' 
);

-- 3. Garantir permissões no Storage para substituir imagens (UPDATE/DELETE)
-- Drop policies antigas para evitar conflitos e recriar corretamente
DROP POLICY IF EXISTS "Admins Upload Blog Images" ON storage.objects;
DROP POLICY IF EXISTS "Admins Delete Blog Images" ON storage.objects;
DROP POLICY IF EXISTS "Admins Update Blog Images" ON storage.objects;

-- Policy de Upload (Insert)
CREATE POLICY "Admins Upload Blog Images" ON storage.objects 
FOR INSERT 
WITH CHECK (
    bucket_id = 'blog-images' 
    AND (public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com')
);

-- Policy de Atualização (Update) - Necessário para substituir foto
CREATE POLICY "Admins Update Blog Images" ON storage.objects 
FOR UPDATE
USING (
    bucket_id = 'blog-images' 
    AND (public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com')
);

-- Policy de Deleção (Delete)
CREATE POLICY "Admins Delete Blog Images" ON storage.objects 
FOR DELETE 
USING (
    bucket_id = 'blog-images' 
    AND (public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com')
);

DO $$
BEGIN
    RAISE NOTICE 'Permissões de blog atualizadas com sucesso.';
END $$;