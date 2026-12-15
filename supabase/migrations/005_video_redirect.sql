-- Migration 005: tambah kolom video_url ke redirects
-- Menyimpan pilihan video background halaman spinner & live per link.
-- Kosong = pakai default /direck/6.mp4 (perilaku lama).

begin;

alter table public.redirects
  add column if not exists video_url text not null default '';

comment on column public.redirects.video_url is
  'Video background spinner & live: kosong = /direck/6.mp4, atau /direck/4.mp4, /direck/5.mp4, URL http(s), dll';

commit;
