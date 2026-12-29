-- FinAi BIST Watchlist (Favoriler & Takip Merkezi) Migration
-- Creates user_watchlist_groups, user_watchlist_items, RLS policies,
-- and an atomic trigger that removes a symbol from watchlist when purchased into user_portfolios.

CREATE TABLE IF NOT EXISTS public.user_watchlist_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 40),
    color TEXT NOT NULL DEFAULT '#004BFA',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_user_watchlist_group_name UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_watchlist_groups_user_id ON public.user_watchlist_groups(user_id);

CREATE TABLE IF NOT EXISTS public.user_watchlist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    group_id UUID REFERENCES public.user_watchlist_groups(id) ON DELETE SET NULL,
    symbol TEXT NOT NULL CHECK (char_length(trim(symbol)) BETWEEN 1 AND 20),
    display_name TEXT,
    added_price NUMERIC(14, 4),
    target_buy_price NUMERIC(14, 4),
    target_buy_low NUMERIC(14, 4),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
    thesis_tags TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
    note TEXT CHECK (note IS NULL OR char_length(note) <= 500),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_user_watchlist_symbol UNIQUE (user_id, symbol)
);

CREATE INDEX IF NOT EXISTS idx_watchlist_items_user_id ON public.user_watchlist_items(user_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_items_group_id ON public.user_watchlist_items(group_id);
CREATE INDEX IF NOT EXISTS idx_watchlist_items_symbol ON public.user_watchlist_items(symbol);

-- Row Level Security (RLS)
ALTER TABLE public.user_watchlist_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_watchlist_items ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'user_watchlist_groups'
          AND policyname = 'Users can manage own watchlist groups'
    ) THEN
        CREATE POLICY "Users can manage own watchlist groups"
            ON public.user_watchlist_groups
            FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'user_watchlist_items'
          AND policyname = 'Users can manage own watchlist items'
    ) THEN
        CREATE POLICY "Users can manage own watchlist items"
            ON public.user_watchlist_items
            FOR ALL
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

-- Auto-update updated_at timestamps
CREATE OR REPLACE FUNCTION public.touch_watchlist_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_touch_watchlist_groups_updated_at ON public.user_watchlist_groups;
CREATE TRIGGER trg_touch_watchlist_groups_updated_at
    BEFORE UPDATE ON public.user_watchlist_groups
    FOR EACH ROW
    EXECUTE FUNCTION public.touch_watchlist_updated_at();

DROP TRIGGER IF EXISTS trg_touch_watchlist_items_updated_at ON public.user_watchlist_items;
CREATE TRIGGER trg_touch_watchlist_items_updated_at
    BEFORE UPDATE ON public.user_watchlist_items
    FOR EACH ROW
    EXECUTE FUNCTION public.touch_watchlist_updated_at();

-- Strict Portfolio Separation Trigger:
-- Whenever a user buys/adds a non-cash asset with quantity > 0 into user_portfolios,
-- automatically remove the matching BIST symbol from user_watchlist_items.
CREATE OR REPLACE FUNCTION public.remove_watchlist_item_on_portfolio_entry()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    clean_sym TEXT;
BEGIN
    IF COALESCE(NEW.quantity, 0) > 0 AND UPPER(COALESCE(NEW.asset_type, '')) <> 'CASH' THEN
        clean_sym := UPPER(REGEXP_REPLACE(TRIM(COALESCE(NEW.symbol, '')), '\.IS$', '', 'i'));
        IF clean_sym <> '' AND clean_sym <> 'NAKİT' AND clean_sym <> 'TRY_CASH' THEN
            DELETE FROM public.user_watchlist_items
            WHERE user_id = NEW.user_id
              AND UPPER(REGEXP_REPLACE(TRIM(symbol), '\.IS$', '', 'i')) = clean_sym;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_remove_watchlist_on_portfolio_entry ON public.user_portfolios;
CREATE TRIGGER trg_remove_watchlist_on_portfolio_entry
    AFTER INSERT OR UPDATE OF quantity ON public.user_portfolios
    FOR EACH ROW
    EXECUTE FUNCTION public.remove_watchlist_item_on_portfolio_entry();
