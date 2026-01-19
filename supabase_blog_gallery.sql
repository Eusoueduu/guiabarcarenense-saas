-- =============================================================================
-- ATUALIZAÇÃO BLOG: SUPORTE A GALERIA (CARROSSEL)
-- =============================================================================

-- 1. Adicionar coluna de galeria (Array de texto) na tabela posts
ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS gallery text[];

-- 2. Garantir que as permissões de Storage continuam funcionando
-- (As policies criadas anteriormente para 'blog-images' já cobrem uploads múltiplos)

DO $$
BEGIN
    RAISE NOTICE 'Coluna gallery adicionada com sucesso à tabela posts.';
END $$;