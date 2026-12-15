# CPA Link Panel

Sistem 3 panel (Admin / Generate Link & Bulk / Realtime Monitor) berbasis **Next.js 16 (App Router) + Tailwind CSS + Supabase (Postgres + Realtime)**. Semua panel login hanya dengan password (tanpa username/email).

| # | Panel | Password diatur oleh | Fungsi |
|---|---|---|---|
| 1 | `/admin` | Admin (awal via env, bisa diganti di panel) | Kelola Sub ID, buat/reset password Panel 2, atur password Panel 3 |
| 2 | `/panel` | Admin (per Sub ID) | Generate link single & bulk, Sub ID otomatis tertanam |
| 3 | `/monitor` | Admin (1 password bersama) | Monitor realtime semua traffic & konversi |

Detail lengkap: lihat [rdp.md](./rdp.md).

---

## 1. Prasyarat

- Node.js 20+ & npm
- Project Supabase (bisa pakai akun gratis)

## 2. Setup Database Supabase

1. Buka **Supabase Dashboard** → proyek kamu.
2. Masuk ke **SQL Editor**.
3. Jalankan skrip **`supabase/schema.sql`** (buat semua tabel, trigger, RLS, dan publish Realtime).
4. Opsional: jalankan **`supabase/seed.sql`** untuk data contoh, atau biarkan kosong (password awal dibuat otomatis dari env).
5. Jika database sudah lebih dulu ada (upgrade), jalankan file di **`supabase/migrations/`** berurutan — mis. `003_imonetizeit.sql` untuk kolom `network_name`, `panels.imi_smartlink_url`, dan tabel `imi_smartlinks`, `004_smartlink_click_id.sql` untuk kolom `click_id`, lalu `005_video_redirect.sql` untuk kolom `redirects.video_url`.

## 3. Konfigurasi Environment

```bash
cp .env.example .env.local
```

Isi `.env.local`:

| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (Dashboard → Settings → API) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (khusus server, jangan bocor) |
| `AUTH_SECRET` | String acak panjang untuk JWT, mis. `openssl rand -base64 32` |
| `INITIAL_ADMIN_PASSWORD` | Password awal Panel 1 (dipakai saat tabel `admin_access` masih kosong) |
| `INITIAL_MONITOR_PASSWORD` | Password awal Panel 3 (dipakai saat tabel `monitor_access` masih kosong) |
| `REDIRECT_DOMAIN` | Domain redirect, mis. `fumifun.sbs` |
| `REDIRECT_DOMAINS` | (opsional) Daftar domain dipisah koma untuk opsi pilihan member |
| `IMONETIZEIT_CLIENT_ID` | (opsional) Client ID / user ID akun iMonetizeIt untuk integrasi API |
| `IMONETIZEIT_API_KEY` | (opsional) API key iMonetizeIt (menu profil member) |
| `IMONETIZEIT_POSTBACK_BASE` | (opsional) Endpoint postback iMonetizeIt; default `https://REDIRECT_DOMAIN/api/postback` |
| `POSTBACK_TOKEN` | (opsional) Token pengaman endpoint postback |

> Jangan pernah commit `.env.local`. File tersebut sudah dikecualikan di `.gitignore`.

**Cara password awal bekerja**: saat pertama login Panel 1, jika tabel `admin_access` masih kosong, sistem otomatis menulis hash dari `INITIAL_ADMIN_PASSWORD`. Hal yang sama berlaku untuk `monitor_access` (Panel 3) dan Panel 2 di-generate saat admin membuat Sub ID.

## 4. Menjalankan

```bash
npm install
npm run dev        # development
npm run build      # production build
npm start          # production server
```

## 5. Endpoint Penting

### Postback dari Trafee

Kirim konversi ke endpoint postback (GET atau POST):

```
POST /api/postback
Content-Type: application/json

{ "sub_id": "trafee_001", "earning": 3.5, "country": "ID", "ip": "1.2.3.4" }
```

- Jika `POSTBACK_TOKEN` diset, sertakan header `x-postback-token: <token>`.
- `sub_id` dicocokkan ke tabel `panels`; jika tidak cocok tetap disimpan dengan `panel_id = null` (Unmatched) untuk dicek admin.
- Rate limit: 60 request/menit per IP.

### Postback dari iMonetizeIt

Smartlink iMonetizeIt memakai `token1 = Sub ID` dan postback URL yang dibuat otomatis dari panel admin:

```
GET /api/postback?network=iMonetizeIt&sub_id=<token_1>&earning=<payout>&country=<country>&click_id=<click_id>
```

- Parameter `network` (default `Trafee`) menentukan kolom `network_name` pada konversi, dipakai filter di halaman Monitor.
- Endpoint menerima `sub_id`, `token_1`, atau `token1` sebagai Sub ID.
- Parameter `click_id` (opsional) disimpan di `conversions.click_id` untuk atribusi per click.

Endpoint juga bisa diarahkan ke **Supabase Edge Function** `supabase/functions/postback` (set `IMONETIZEIT_POSTBACK_BASE` ke URL function). Contoh URL yang dipakai smartlink:

```
https://nnrjaxykyjxkuggbogri.supabase.co/functions/v1/postback?network=iMonetizeIt&sub_id=<token_1>&earning=<payout>&country=<country>&click_id=<click_id>
```

### Smartlink iMonetizeIt

Menu **Admin → Smartlink iMonetizeIt** punya dua cara memasang smartlink ke member:

1. **Paste URL** — salin smartlink yang sudah dibuat di dashboard iMonetizeIt. Tidak memanggil API, jadi tetap bisa dipakai walaupun `POST /v1/smartlink` gagal. Click ID otomatis diambil dari parameter `?click_id=` pada URL bila field dikosongkan.
2. **Buat via API** — panel memanggil `POST /v1/smartlink`, menyimpan URL hasilnya, lalu memasangnya ke member.

Keduanya mendukung **Click ID** (field `click_id` di API iMonetizeIt) yang dikirim saat create/update, disimpan di `imi_smartlinks.click_id`, ditampilkan di tabel admin, dan diteruskan ke postback lewat placeholder `<click_id>`. Tombol edit di tabel bisa mengubah URL/Click ID; URL baru otomatis disinkronkan ke `panels.imi_smartlink_url`.

Anggota panel baru bisa memilih network iMonetizeIt saat generate link setelah admin memasang smartlink untuk Sub ID tersebut.

### Redirect Link

```
GET /[slug]     (mis. https://fumifun.sbs/penawaran-agustus)
```

- Bot/crawler/preview → HTML dengan meta OG.
- Browser manusia → catat `traffic_logs` lalu redirect 302 (atau mode spinner bila diatur).
- Mode `spinner` = tampil halaman spinner 0.2 detik sebelum pindah (untuk angka klik yang lebih akurat).
- Mode `spinner` & `live` memakai video background yang bisa dipilih saat generate link di Panel 2 (**Video 4 / 5 / 6** atau **Custom URL**). Pilihan disimpan di `redirects.video_url`; link lama/kosong otomatis memakai `/direck/6.mp4`. Custom URL harus `http(s)://...` atau path root seperti `/direck/5.mp4`.

## 6. Alur Setup Baru (Admin)

1. Jalankan schema + set env password awal.
2. Login `/admin/login` → buat Sub ID di menu **Panels** (munculkan password Panel 2 sekali, simpan baik-baik).
3. Bagikan password Panel 2 ke member masing-masing → member login `/panel/login`, generate link, dan sebar link `https://domain-redirect/slug`.
4. Atur password Panel 3 di menu **Monitor Access** → bagikan ke semua member agar bisa pantau bersama di `/monitor/login`.

## 7. Keamanan

- **RLS deny-by-default** di semua tabel; semua akses lewat API Route dengan `service_role key` (server-side).
- Password disimpan **bcrypt hash**, tidak pernah dikirim plaintext ke client (kecuali sekali saat dibuat/reset oleh admin).
- Session **JWT httpOnly cookie** (12 jam) untuk ketiga panel.
- **Rate limit** di semua halaman login (8 percobaan/menit/IP) dan postback (60/menit/IP), berbasis DB.
- Token postback opsional (`POSTBACK_TOKEN`) untuk memfilter sumber yang boleh mengirim konversi.
