-- Migration 002: tambah kolom landing_page ke redirects
-- Digunakan untuk menyimpan jenis landing page (misal: "live" untuk live stream)

begin;

alter table public.redirects
  add column if not exists landing_page text not null default '';

comment on column public.redirects.landing_page is 'Jenis landing page: kosong = tidak ada, "live" = live stream landing';

commit;
