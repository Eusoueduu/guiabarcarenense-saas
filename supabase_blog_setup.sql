-- =============================================================================
-- CONFIGURAÇÃO DO BLOG (TABELAS E STORAGE)
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Tabela de Posts
CREATE TABLE IF NOT EXISTS public.posts (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    title text NOT NULL,
    excerpt text NOT NULL, -- Descrição curta
    content text, -- Conteúdo completo (opcional por enquanto)
    image_url text,
    category text, -- A "Tag"
    author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Segurança (RLS) para Tabela Posts
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- Qualquer um pode ler os posts
CREATE POLICY "Public Read Posts" ON public.posts FOR SELECT USING (true);

-- Apenas Admin pode criar, editar ou deletar
CREATE POLICY "Admins Manage Posts" ON public.posts 
FOR ALL 
USING ( public.is_admin() = true );

-- 3. Configuração de Storage para Imagens do Blog
INSERT INTO storage.buckets (id, name, public) 
VALUES ('blog-images', 'blog-images', true) 
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage para blog-images
CREATE POLICY "Blog Images Public View" ON storage.objects 
FOR SELECT USING (bucket_id = 'blog-images');

CREATE POLICY "Admins Upload Blog Images" ON storage.objects 
FOR INSERT 
WITH CHECK (
    bucket_id = 'blog-images' 
    AND (public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com')
);

CREATE POLICY "Admins Delete Blog Images" ON storage.objects 
FOR DELETE 
USING (
    bucket_id = 'blog-images' 
    AND (public.is_admin() = true OR auth.jwt()->>'email' = 'p-eduardo2015@hotmail.com')
);

DO $$
BEGIN
    RAISE NOTICE 'Blog setup concluído com sucesso.';
END $$;