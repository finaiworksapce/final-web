-- Allow portfolio BIST stocks to coexist with user_watchlist_items
-- Drops the legacy trigger that auto-deleted a watchlist symbol when purchased into user_portfolios.

DROP TRIGGER IF EXISTS trg_remove_watchlist_on_portfolio_entry ON public.user_portfolios;
DROP FUNCTION IF EXISTS public.remove_watchlist_item_on_portfolio_entry();
