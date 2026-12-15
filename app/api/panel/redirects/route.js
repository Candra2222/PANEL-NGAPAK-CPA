import { error, json, requireSession } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isValidUrl, normalizeVideoUrl, randomSlug, randomSubdomainPrefix, redirectDomain, SUBDOMAIN_PREFIX_RE } from "@/lib/links";
import { countSumWhere } from "@/lib/aggregate";
import { normalizeNetwork } from "@/lib/networks";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LEN = 64;

const PANEL_COLS = "id, sub_id, panel_name, smartlink_url, imi_smartlink_url, is_active";
const PANEL_COLS_FALLBACK = "id, sub_id, panel_name, smartlink_url, is_active";
const REDIRECT_COLS_BASE =
  "id, sub_id, slug, link_name, og_title, og_description, og_image, domain, redirect_mode, landing_page, link_type, clicks, created_at";
const REDIRECT_COLS = `${REDIRECT_COLS_BASE}, network_name, video_url`;
const REDIRECT_COLS_NO_VIDEO = `${REDIRECT_COLS_BASE}, network_name`;

/** Ambil redirects dengan fallback kalau migration 003/005 belum dijalankan. */
async function loadRedirects(supabase, panelId) {
  let lastError = null;
  for (const cols of [REDIRECT_COLS, REDIRECT_COLS_NO_VIDEO, REDIRECT_COLS_BASE]) {
    const res = await supabase
      .from("redirects")
      .select(cols)
      .eq("panel_id", panelId)
      .order("created_at", { ascending: false });
    if (!res.error) return res;
    lastError = res.error;
    if (!/video_url|network_name/i.test(res.error.message || "")) break;
  }
  return { data: null, error: lastError };
}

function stripColumn(rows, column) {
  return rows.map((row) => {
    const copy = { ...row };
    delete copy[column];
    return copy;
  });
}

/** Ambil panel; fallback kalau kolom imi_smartlink_url belum ada (migration 003 belum dijalankan). */
async function loadPanel(supabase, id) {
  let res = await supabase.from("panels").select(PANEL_COLS).eq("id", id).maybeSingle();
  if (res.error) res = await supabase.from("panels").select(PANEL_COLS_FALLBACK).eq("id", id).maybeSingle();
  return res;
}

function cleanSlug(value) {
  return (value || "").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export async function GET() {
  const { session } = await requireSession("panel");
  if (!session) return error("Unauthorized.", 401);

  const supabase = supabaseAdmin();

  const { data: panel, error: panelError } = await loadPanel(supabase, session.panel_id);
  if (panelError) return error("Gagal memuat member.", 500);
  if (!panel || !panel.is_active) return error("Akun member dinonaktifkan.", 403);

  const redirectsRes = await loadRedirects(supabase, session.panel_id);

  const [statsAgg] = await Promise.all([
    countSumWhere("conversions", "earning", (q) => q.eq("panel_id", session.panel_id)),
  ]);
  if (redirectsRes.error) {
    return error("Gagal memuat daftar link.", 500, { detail: redirectsRes.error.message });
  }

  const redirects = (redirectsRes.data || []).map((r) => ({
    ...r,
    network_name: r.network_name || "Trafee",
  }));
  const clicks = redirects.reduce((s, r) => s + (r.clicks || 0), 0);
  const earning = statsAgg.sum || 0;

  return json({
    redirects,
    stats: {
      links: redirects.length,
      clicks,
      conversions: statsAgg.count || 0,
      earning: parseFloat(earning.toFixed(2)),
    },
    panel: {
      panel_name: panel.panel_name,
      sub_id: panel.sub_id,
      imi_available: Boolean(panel.imi_smartlink_url),
    },
  });
}

export async function POST(request) {
  const { session } = await requireSession("panel");
  if (!session) return error("Unauthorized.", 401);

  const body = await request.json().catch(() => ({}));
  const type = body.type === "bulk" ? "bulk" : "img";
  const count = Math.min(100, Math.max(1, parseInt(body.count, 10) || 1));
  const network = normalizeNetwork(body.network) === "iMonetizeIt" ? "iMonetizeIt" : "Trafee";

  const domain = typeof body.domain === "string" && body.domain.trim() ? body.domain.trim() : "";
  const useSubdomain = body.use_subdomain === true || body.use_subdomain === "true";
  const requestedPrefix =
    typeof body.subdomain_prefix === "string" && SUBDOMAIN_PREFIX_RE.test(body.subdomain_prefix.trim())
      ? body.subdomain_prefix.trim()
      : "";
  const baseDomain = domain || redirectDomain();
  const redirectMode = body.redirect_mode === "spinner" ? "spinner" : body.redirect_mode === "live" ? "live" : "direct";
  const videoUrl = normalizeVideoUrl(body.video_url);
  if (typeof body.video_url === "string" && body.video_url.trim() && !videoUrl) {
    return error(
      "URL video tidak valid. Gunakan Video 4/5/6, path /direck/5.mp4, atau URL http(s) berekstensi video.",
      400
    );
  }
  const ogTitle = typeof body.og_title === "string" ? body.og_title.trim().slice(0, 200) : "";
  const ogDescription = typeof body.og_description === "string" ? body.og_description.trim().slice(0, 500) : "";
  const ogImage = typeof body.og_image === "string" ? body.og_image.trim().slice(0, 1000) : "";

  const supabase = supabaseAdmin();
  const { data: panel, error: panelError } = await loadPanel(supabase, session.panel_id);
  if (panelError) return error("Gagal memuat member.", 500);
  if (!panel || !panel.is_active) return error("Akun member dinonaktifkan.", 403);

  const destination =
    network === "iMonetizeIt" ? panel.imi_smartlink_url || "" : panel.smartlink_url || "";
  if (!destination || !isValidUrl(destination)) {
    return error(
      network === "iMonetizeIt"
        ? "Smartlink iMonetizeIt untuk akun ini belum dibuat admin."
        : "Smartlink member belum diatur oleh admin.",
      400
    );
  }

  // Ambil slug yang sudah terpakai untuk hindari duplikasi.
  const { data: existing } = await supabase.from("redirects").select("slug");
  const used = new Set((existing || []).map((r) => r.slug));

  const rows = [];
  for (let i = 0; i < count; i++) {
    let slug = "";
    if (type === "img" && body.slug) {
      slug = cleanSlug(body.slug);
      if (slug.length > MAX_SLUG_LEN) return error("Slug terlalu panjang (maks. 64 karakter).", 400);
      if (!SLUG_RE.test(slug)) return error("Slug hanya boleh huruf kecil, angka, dan tanda strip.", 400);
    } else {
      slug = randomSlug(6);
      while (used.has(slug)) slug = randomSlug(6);
    }
    if (used.has(slug)) return error(`Slug "${slug}" sudah dipakai.`, 409);
    used.add(slug);

    let rowDomain = domain;
    if (useSubdomain) {
      const prefix = i === 0 && requestedPrefix ? requestedPrefix : randomSubdomainPrefix();
      rowDomain = `${prefix}.${baseDomain}`;
    }

    rows.push({
      panel_id: panel.id,
      sub_id: panel.sub_id,
      slug,
      destination_url: destination,
      link_name: type === "bulk" ? `${panel.sub_id} ${i + 1}`.trim() : (body.link_name || panel.sub_id),
      og_title: ogTitle,
      og_description: ogDescription,
      og_image: ogImage,
      domain: rowDomain,
      redirect_mode: redirectMode,
      landing_page: redirectMode === "live" ? "live" : "",
      video_url: videoUrl,
      link_type: type,
      network_name: network,
    });
  }

  let insertRows = rows;
  let selectCols =
    "id, sub_id, slug, link_name, domain, redirect_mode, landing_page, link_type, network_name, video_url, clicks, created_at";
  let created = null;
  let insertError = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await supabase.from("redirects").insert(insertRows).select(selectCols);
    if (!res.error) {
      created = res.data;
      insertError = null;
      break;
    }
    insertError = res.error;
    const msg = insertError.message || "";
    let stripped = false;
    if (/video_url/i.test(msg)) {
      insertRows = stripColumn(insertRows, "video_url");
      selectCols = selectCols.replace(", video_url", "");
      stripped = true;
    }
    if (/network_name/i.test(msg)) {
      insertRows = stripColumn(insertRows, "network_name");
      selectCols = selectCols.replace(", network_name", "");
      stripped = true;
    }
    if (!stripped) break;
  }
  if (insertError) return error("Gagal membuat link.", 500, { detail: insertError.message });

  return json({
    ok: true,
    redirects: (created || []).map((r) => ({ ...r, network_name: r.network_name || network })),
  });
}

export async function DELETE() {
  const { session } = await requireSession("panel");
  if (!session) return error("Unauthorized.", 401);

  const supabase = supabaseAdmin();

  const { data: panel, error: panelError } = await supabase
    .from("panels")
    .select("id, is_active")
    .eq("id", session.panel_id)
    .maybeSingle();
  if (panelError) return error("Gagal memuat member.", 500);
  if (!panel || !panel.is_active) return error("Akun member dinonaktifkan.", 403);

  const { error: deleteError } = await supabase
    .from("redirects")
    .delete()
    .eq("panel_id", session.panel_id);
  if (deleteError) return error("Gagal menghapus semua link.", 500, { detail: deleteError.message });

  return json({ ok: true });
}
