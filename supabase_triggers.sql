-- =============================================================================
-- TRIGGERS PARA AVALIAÇÕES (MÉDIA AUTOMÁTICA)
-- Rode este script no SQL Editor do Supabase
-- =============================================================================

-- Função que calcula a média
CREATE OR REPLACE FUNCTION update_business_rating()
RETURNS TRIGGER AS $$
DECLARE
    _avg_rating numeric;
    _count integer;
BEGIN
    -- Calcula nova média e total
    SELECT AVG(rating), COUNT(*)
    INTO _avg_rating, _count
    FROM public.reviews
    WHERE business_id = (CASE WHEN TG_OP = 'DELETE' THEN OLD.business_id ELSE NEW.business_id END);

    -- Atualiza a tabela businesses
    UPDATE public.businesses
    SET 
        average_rating = COALESCE(ROUND(_avg_rating, 1), 0.0),
        updated_at = NOW()
    WHERE id = (CASE WHEN TG_OP = 'DELETE' THEN OLD.business_id ELSE NEW.business_id END);

    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Cria o trigger
DROP TRIGGER IF EXISTS on_review_change ON public.reviews;
CREATE TRIGGER on_review_change
    AFTER INSERT OR UPDATE OR DELETE ON public.reviews
    FOR EACH ROW EXECUTE PROCEDURE update_business_rating();