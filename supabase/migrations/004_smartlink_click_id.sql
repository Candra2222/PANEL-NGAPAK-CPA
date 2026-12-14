-- ============================================================
-- 004 — Click ID untuk smartlink iMonetizeIt (additive)
-- Jalankan sekali di Supabase Dashboard -> SQL Editor.
--
-- click_id dipakai iMonetizeIt untuk atribusi per click:
-- dikirim saat create/update smartlink & diteruskan balik lewat
-- placeholder <click_id> pada postback_urls.
-- ============================================================

begin;

-- Nilai click_id default milik tiap smartlink (opsional).
alter table public.imi_smartlinks
  add column if not exists click_id text;

-- Click ID yang dikirim iMonetizeIt pada postback (untuk atribusi).
alter table public.conversions
  add column if not exists click_id text;

create index if not exists idx_conversions_click_id on public.conversions(click_id);

-- Supabase/PostgREST: muat ulang schema cache agar kolom baru langsung dikenali.
notify pgrst, 'reload schema';

commit;
