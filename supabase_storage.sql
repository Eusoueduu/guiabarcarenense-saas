-- =============================================================================
-- CONFIGURAÇÃO DE STORAGE (ARMAZENAMENTO DE IMAGENS)
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- 1. Cria o Bucket 'business-images' se não existir
INSERT INTO storage.buckets (id, name, public)
VALUES ('business-images', 'business-images', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Permite acesso público para VISUALIZAR imagens (SELECT)
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'business-images' );

-- 3. Permite que usuários autenticados façam UPLOAD (INSERT)
CREATE POLICY "Authenticated Upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'business-images' AND
  auth.role() = 'authenticated'
);

-- 4. Permite que usuários atualizem seus próprios arquivos
CREATE POLICY "Owner Update"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'business-images' AND
  auth.uid() = owner
);

-- 5. Permite deletar arquivos (opcional, mas útil)
CREATE POLICY "Owner Delete"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'business-images' AND
  auth.uid() = owner
);