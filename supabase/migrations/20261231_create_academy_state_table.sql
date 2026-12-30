-- FinAi Akademi Persistent User State Migration
-- Replaces auth user_metadata blobs with a dedicated, RLS-protected JSONB table
-- and an atomic per-week merge RPC so Weeks 1-12 (and future units) never bloat JWTs
-- and never overwrite each other across concurrent tabs or devices.

CREATE TABLE IF NOT EXISTS public.user_academy_state (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    schema_version INTEGER NOT NULL DEFAULT 1,
    -- Unit 1 haftalık verileri ("1-1" .. "1-12")
    unit1_weeks JSONB NOT NULL DEFAULT '{}'::jsonb,
    -- Hızlı ilerleme haritası: {"1-1": true, "1-2": true, ...}
    completed_topics JSONB NOT NULL DEFAULT '{}'::jsonb,
    -- Haftalar arası hesaplanmış güncel finansal profil özeti (ileriki üniteler & AI için)
    living_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
    -- 2. Ünite, 3. Ünite vb. gelecek üniteler için hazır JSONB alanı
    extra_units JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_user_academy_state_updated_at
    ON public.user_academy_state(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_academy_state_completed_topics_gin
    ON public.user_academy_state USING GIN (completed_topics);

-- Row Level Security (RLS): Her kullanıcı yalnızca kendi akademi verisini okuyup yazabilir
ALTER TABLE public.user_academy_state ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'user_academy_state'
          AND policyname = 'Users can manage own academy state'
    ) THEN
        CREATE POLICY "Users can manage own academy state"
            ON public.user_academy_state
            FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

-- Otomatik updated_at güncelleme tetikleyicisi
CREATE OR REPLACE FUNCTION public.touch_academy_state_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_user_academy_state_updated_at ON public.user_academy_state;
CREATE TRIGGER trg_touch_user_academy_state_updated_at
    BEFORE UPDATE ON public.user_academy_state
    FOR EACH ROW
    EXECUTE FUNCTION public.touch_academy_state_updated_at();

-- Atomik Haftalık Birleştirme RPC'si:
-- Yalnızca ilgili haftanın anahtarını (örn. "1-5") ve tamamlanma durumunu günceller;
-- diğer haftaların verilerine kesinlikle dokunmaz (paralel sekme / canlı borç şeridi koruması).
CREATE OR REPLACE FUNCTION public.upsert_academy_week_state(
    p_topic_id TEXT,
    p_payload JSONB,
    p_is_completed BOOLEAN DEFAULT FALSE,
    p_living_profile JSONB DEFAULT NULL
)
RETURNS public.user_academy_state
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_clean_topic TEXT := TRIM(COALESCE(p_topic_id, ''));
    v_safe_payload JSONB := COALESCE(p_payload, '{}'::jsonb);
    v_is_unit1 BOOLEAN;
    v_row public.user_academy_state;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required to save academy state';
    END IF;

    IF v_clean_topic = '' OR char_length(v_clean_topic) > 32 THEN
        RAISE EXCEPTION 'Invalid academy topic_id: %', p_topic_id;
    END IF;

    v_is_unit1 := (v_clean_topic LIKE '1-%');

    INSERT INTO public.user_academy_state (
        user_id,
        unit1_weeks,
        completed_topics,
        living_profile,
        extra_units
    )
    VALUES (
        v_uid,
        CASE WHEN v_is_unit1 THEN jsonb_build_object(v_clean_topic, v_safe_payload) ELSE '{}'::jsonb END,
        jsonb_build_object(v_clean_topic, COALESCE(p_is_completed, FALSE)),
        COALESCE(p_living_profile, '{}'::jsonb),
        CASE WHEN v_is_unit1 THEN '{}'::jsonb ELSE jsonb_build_object(v_clean_topic, v_safe_payload) END
    )
    ON CONFLICT (user_id) DO UPDATE
    SET
        unit1_weeks = CASE
            WHEN v_is_unit1 THEN
                COALESCE(public.user_academy_state.unit1_weeks, '{}'::jsonb)
                || jsonb_build_object(v_clean_topic, v_safe_payload)
            ELSE public.user_academy_state.unit1_weeks
        END,
        extra_units = CASE
            WHEN NOT v_is_unit1 THEN
                COALESCE(public.user_academy_state.extra_units, '{}'::jsonb)
                || jsonb_build_object(v_clean_topic, v_safe_payload)
            ELSE public.user_academy_state.extra_units
        END,
        completed_topics = COALESCE(public.user_academy_state.completed_topics, '{}'::jsonb)
            || jsonb_build_object(v_clean_topic, COALESCE(p_is_completed, FALSE)),
        living_profile = CASE
            WHEN p_living_profile IS NOT NULL THEN p_living_profile
            ELSE public.user_academy_state.living_profile
        END,
        updated_at = timezone('utc'::text, now())
    RETURNING * INTO v_row;

    RETURN v_row;
END;
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_academy_state TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_academy_week_state(TEXT, JSONB, BOOLEAN, JSONB) TO authenticated;
