-- =============================================================================
-- CONFIGURAÇÃO DE STORAGE (AVATARES DE USUÁRIOS)
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Cria o Bucket 'avatars' se não existir
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Permite acesso público para VISUALIZAR avatares (SELECT)
CREATE POLICY "Public Access Avatars"
ON storage.objects FOR SELECT
USING ( bucket_id = 'avatars' );

-- 3. Permite que usuários autenticados façam UPLOAD (INSERT) de seus próprios avatares
CREATE POLICY "Authenticated Upload Avatars"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars' AND
  auth.role() = 'authenticated'
);

-- 4. Permite que usuários atualizem seus próprios arquivos
CREATE POLICY "Owner Update Avatars"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars' AND
  auth.uid() = owner
);

-- 5. Permite deletar arquivos próprios
CREATE POLICY "Owner Delete Avatars"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars' AND
  auth.uid() = owner
);