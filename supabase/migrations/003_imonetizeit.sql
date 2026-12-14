-- ============================================================
-- 003 — Integrasi iMonetizeIt (additive, aman untuk data lama)
-- Jalankan sekali di Supabase Dashboard -> SQL Editor.
--
-- Semua baris lama otomatis memakai network_name = 'Trafee',
-- jadi laporan & link yang sudah ada tidak berubah.
-- ============================================================

begin;

-- URL smartlink iMonetizeIt milik tiap member (token1 = sub_id).
alter table public.panels
  add column if not exists imi_smartlink_url text not null default '';

-- Network per link & per kunjungan (untuk filter monitor).
alter table public.redirects
  add column if not exists network_name text not null default 'Trafee';

alter table public.traffic_logs
  add column if not exists network_name text not null default 'Trafee';

-- Riwayat smartlink yang dibuat lewat API iMonetizeIt.
-- (API tidak menyediakan endpoint list/hapus, jadi URL disimpan di sini.)
create table if not exists public.imi_smartlinks (
  id uuid primary key default gen_random_uuid(),
  imi_id bigint,
  name text not null,
  url text not null,
  token1 text,
  token2 text,
  vertical_id integer,
  subvertical_id integer,
  domain_id text,
  source_id integer,
  panel_id uuid references public.panels(id) on delete set null,
  postback_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.imi_smartlinks enable row level security;

create index if not exists idx_imi_smartlinks_panel on public.imi_smartlinks(panel_id);
create index if not exists idx_imi_smartlinks_created on public.imi_smartlinks(created_at desc);
create index if not exists idx_redirects_network on public.redirects(network_name);
create index if not exists idx_traffic_network on public.traffic_logs(network_name);
create index if not exists idx_traffic_network_created on public.traffic_logs(network_name, created_at desc);
create index if not exists idx_conversions_network on public.conversions(network_name);
create index if not exists idx_conversions_network_created on public.conversions(network_name, created_at desc);

-- Supabase/PostgREST: muat ulang schema cache agar kolom baru langsung dikenali.
notify pgrst, 'reload schema';

commit;
