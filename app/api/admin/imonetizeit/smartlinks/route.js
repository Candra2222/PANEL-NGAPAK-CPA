import { error, json, requireSession } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isConfigured, createSmartlink, updateSmartlink, postbackTemplate, normalizeClickId } from "@/lib/imonetizeit";

export const dynamic = "force-dynamic";

const SELECT_COLS =
  "id, imi_id, name, url, token1, token2, click_id, vertical_id, subvertical_id, domain_id, source_id, panel_id, postback_url, is_active, created_at, panels(sub_id, panel_name)";
// Fallback bila migration 004 (kolom click_id) belum dijalankan.
const SELECT_COLS_BASE =
  "id, imi_id, name, url, token1, token2, vertical_id, subvertical_id, domain_id, source_id, panel_id, postback_url, is_active, created_at, panels(sub_id, panel_name)";

const FLAG_KEYS = [
  "back_button_redirect",
  "enter_popup",
  "exit_popup",
  "redirect_by_time",
  "push",
  "direct_traffic",
  "lp",
];

function normalizeFlags(input) {
  const flags = {};
  if (!input || typeof input !== "object") return flags;
  for (const key of FLAG_KEYS) {
    if (input[key] === true || input[key] === 1 || input[key] === "1") flags[key] = 1;
  }
  return flags;
}

function mapRow(row) {
  return {
    id: row.id,
    imi_id: row.imi_id,
    name: row.name,
    url: row.url,
    token1: row.token1,
    token2: row.token2,
    click_id: row.click_id || null,
    vertical_id: row.vertical_id,
    subvertical_id: row.subvertical_id,
    domain_id: row.domain_id,
    source_id: row.source_id,
    panel_id: row.panel_id,
    sub_id: row.panels?.sub_id || null,
    panel_name: row.panels?.panel_name || null,
    postback_url: row.postback_url,
    is_active: row.is_active,
    created_at: row.created_at,
    source: row.imi_id ? "api" : "manual",
  };
}

/** URL smartlink harus http(s) dan tidak kepanjangan. */
function parseSmartlinkUrl(value) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return { url: "", error: "URL smartlink wajib diisi." };
  if (raw.length > 1500) return { url: "", error: "URL smartlink terlalu panjang." };
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
    return { url: raw, error: "" };
  } catch {
    return { url: "", error: "URL smartlink tidak valid (harus http/https)." };
  }
}

/** Ambil click_id dari query URL smartlink yang di-paste (bila ada). */
function clickIdFromUrl(url) {
  try {
    const parsed = new URL(url);
    return normalizeClickId(parsed.searchParams.get("click_id") || parsed.searchParams.get("clickid") || "");
  } catch {
    return "";
  }
}

/** Nama default untuk smartlink manual: segmen terakhir path URL. */
function defaultSmartlinkName(url, subId) {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const last = (parts[parts.length - 1] || "").replace(/\.[a-z0-9]{1,6}$/i, "");
    if (last) return last.slice(0, 100);
  } catch {
    // abaikan
  }
  return (subId || "smartlink").slice(0, 100);
}

/** Insert baris smartlink; fallback tanpa click_id bila migration 004 belum jalan. */
async function insertSmartlink(supabase, row) {
  let res = await supabase.from("imi_smartlinks").insert(row).select(SELECT_COLS).single();
  if (res.error && /click_id/i.test(res.error.message || "")) {
    const { click_id: _clickId, ...rest } = row;
    res = await supabase.from("imi_smartlinks").insert(rest).select(SELECT_COLS_BASE).single();
  }
  return res;
}

/** Satu Sub ID hanya boleh punya satu smartlink aktif (selain baris `keepId`). */
async function detachOtherSmartlinks(supabase, panelId, keepId) {
  if (!panelId) return;
  await supabase
    .from("imi_smartlinks")
    .update({ panel_id: null })
    .eq("panel_id", panelId)
    .neq("id", keepId);
}

export async function GET() {
  const { session } = await requireSession("admin");
  if (!session) return error("Unauthorized.", 401);

  const supabase = supabaseAdmin();
  let { data, error: dbError } = await supabase
    .from("imi_smartlinks")
    .select(SELECT_COLS)
    .order("created_at", { ascending: false });
  if (dbError && /click_id/i.test(dbError.message || "")) {
    ({ data, error: dbError } = await supabase
      .from("imi_smartlinks")
      .select(SELECT_COLS_BASE)
      .order("created_at", { ascending: false }));
  }
  if (dbError) {
    return error(
      "Gagal memuat smartlink. Pastikan migration 003_imonetizeit.sql sudah dijalankan.",
      500,
      { detail: dbError.message }
    );
  }

  return json({
    configured: isConfigured(),
    smartlinks: (data || []).map(mapRow),
  });
}

export async function POST(request) {
  const { session } = await requireSession("admin");
  if (!session) return error("Unauthorized.", 401);

  const body = await request.json().catch(() => ({}));
  const mode = body.mode === "manual" ? "manual" : "api";
  const panelId = body.panel_id ? String(body.panel_id) : null;

  const supabase = supabaseAdmin();

  let panel = null;
  if (panelId) {
    const { data, error: panelError } = await supabase
      .from("panels")
      .select("id, sub_id")
      .eq("id", panelId)
      .maybeSingle();
    if (panelError) return error("Gagal memuat member.", 500);
    if (!data) return error("Member tidak ditemukan.", 404);
    panel = data;
  }

  const token1 =
    typeof body.token1 === "string" && body.token1.trim()
      ? body.token1.trim().slice(0, 120)
      : panel?.sub_id || "";
  const token2 = typeof body.token2 === "string" ? body.token2.trim().slice(0, 120) : "";

  let postbackUrl =
    typeof body.postback_url === "string" && body.postback_url.trim()
      ? body.postback_url.trim()
      : postbackTemplate(request.nextUrl.origin);
  try {
    const u = new URL(postbackUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error();
  } catch {
    return error("Postback URL tidak valid.", 400);
  }

  // --- Mode manual: simpan smartlink yang sudah dibuat di dashboard iMonetizeIt ---
  // Tidak memanggil API, jadi tetap bisa dipakai walau POST /v1/smartlink gagal.
  if (mode === "manual") {
    const { url, error: urlError } = parseSmartlinkUrl(body.url);
    if (urlError) return error(urlError, 400);

    const clickId = normalizeClickId(body.click_id) || clickIdFromUrl(url);
    const name =
      (typeof body.name === "string" && body.name.trim().slice(0, 100)) ||
      defaultSmartlinkName(url, panel?.sub_id);

    const { data: saved, error: insertError } = await insertSmartlink(supabase, {
      imi_id: null,
      name,
      url,
      token1,
      token2,
      click_id: clickId || null,
      panel_id: panel?.id || null,
      postback_url: postbackUrl,
    });

    if (insertError) {
      return error(
        "Gagal menyimpan smartlink manual. Pastikan migration 003 (dan 004 untuk click_id) sudah dijalankan.",
        500,
        { detail: insertError.message, url }
      );
    }

    if (panel) {
      await supabase.from("panels").update({ imi_smartlink_url: url }).eq("id", panel.id);
      await detachOtherSmartlinks(supabase, panel.id, saved.id);
    }

    return json({ ok: true, mode, smartlink: mapRow(saved), url, imi_id: null });
  }

  // --- Mode API: buat smartlink baru lewat iMonetizeIt ---
  if (!isConfigured()) {
    return error(
      "API iMonetizeIt belum dikonfigurasi. Isi IMONETIZEIT_CLIENT_ID & IMONETIZEIT_API_KEY.",
      400
    );
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
  const verticalId = Number(body.vertical_id) || 0;
  const subverticalId = Number(body.subvertical_id) || 0;
  const domainId = body.domain_id != null ? String(body.domain_id).trim() : "";
  const sourceId = Number(body.source_id) || 0;
  const clickId = normalizeClickId(body.click_id);

  if (!name) return error("Nama smartlink wajib diisi.", 400);
  if (!verticalId) return error("Vertical wajib dipilih.", 400);
  if (!domainId) return error("Domain wajib dipilih.", 400);
  if (!sourceId) return error("Source wajib dipilih.", 400);

  let result;
  try {
    result = await createSmartlink({
      vertical_id: verticalId,
      subvertical_id: subverticalId || undefined,
      name,
      domain_id: domainId,
      source_id: sourceId,
      token1,
      token2,
      ...(clickId ? { click_id: clickId } : {}),
      postback_urls: [postbackUrl],
      ...normalizeFlags(body.flags),
    });
  } catch (err) {
    return error(err.message || "Gagal membuat smartlink di iMonetizeIt.", err.status || 502, {
      detail: err.detail || "",
    });
  }

  if (!result?.url) {
    return error("iMonetizeIt tidak mengembalikan URL smartlink.", 502);
  }

  const { data: saved, error: insertError } = await insertSmartlink(supabase, {
    imi_id: Number(result.id) || null,
    name,
    url: result.url,
    token1,
    token2,
    click_id: clickId || clickIdFromUrl(result.url) || null,
    vertical_id: verticalId,
    subvertical_id: subverticalId || null,
    domain_id: domainId,
    source_id: sourceId,
    panel_id: panel?.id || null,
    postback_url: postbackUrl,
  });

  if (insertError) {
    return error(
      "Smartlink berhasil dibuat di iMonetizeIt, tetapi gagal disimpan ke database. Jalankan migration 003 (dan 004 untuk click_id) lalu salin URL berikut.",
      500,
      { detail: insertError.message, url: result.url, imi_id: result.id }
    );
  }

  if (panel) {
    await supabase
      .from("panels")
      .update({ imi_smartlink_url: result.url })
      .eq("id", panel.id);
    await detachOtherSmartlinks(supabase, panel.id, saved.id);
  }

  return json({ ok: true, mode, smartlink: mapRow(saved), url: result.url, imi_id: result.id });
}

export async function PATCH(request) {
  const { session } = await requireSession("admin");
  if (!session) return error("Unauthorized.", 401);

  const body = await request.json().catch(() => ({}));
  const id = body.id ? String(body.id) : "";
  if (!id) return error("ID smartlink wajib diisi.", 400);

  const supabase = supabaseAdmin();
  const { data: smartlink, error: loadError } = await supabase
    .from("imi_smartlinks")
    .select("id, url, panel_id")
    .eq("id", id)
    .maybeSingle();
  if (loadError) return error("Gagal memuat smartlink.", 500, { detail: loadError.message });
  if (!smartlink) return error("Smartlink tidak ditemukan.", 404);

  const hasPanel = Object.prototype.hasOwnProperty.call(body, "panel_id");
  const hasUrl = typeof body.url === "string";
  const hasClickId = typeof body.click_id === "string";
  if (!hasPanel && !hasUrl && !hasClickId) {
    return error("Tidak ada perubahan yang dikirim.", 400);
  }

  let nextUrl = smartlink.url;
  if (hasUrl) {
    const parsed = parseSmartlinkUrl(body.url);
    if (parsed.error) return error(parsed.error, 400);
    nextUrl = parsed.url;
  }

  const panelId = hasPanel && body.panel_id ? String(body.panel_id) : null;
  let panel = null;
  if (panelId) {
    const { data } = await supabase
      .from("panels")
      .select("id, sub_id")
      .eq("id", panelId)
      .maybeSingle();
    if (!data) return error("Member tidak ditemukan.", 404);
    panel = data;
  }

  const finalPanelId = hasPanel ? panel?.id || null : smartlink.panel_id || null;
  const update = {};
  if (hasPanel) update.panel_id = finalPanelId;
  if (hasUrl) update.url = nextUrl;
  if (hasClickId) update.click_id = normalizeClickId(body.click_id) || null;

  let { error: updateError } = await supabase.from("imi_smartlinks").update(update).eq("id", id);
  if (updateError && /click_id/i.test(updateError.message || "")) {
    // Fallback bila migration 004 (kolom click_id) belum dijalankan.
    const { click_id: _clickId, ...fallback } = update;
    ({ error: updateError } = await supabase.from("imi_smartlinks").update(fallback).eq("id", id));
  }
  if (updateError) {
    return error("Gagal menyimpan perubahan smartlink.", 500, { detail: updateError.message });
  }

  const oldPanelId = smartlink.panel_id || null;
  const oldUrl = smartlink.url;
  const urlChanged = nextUrl !== oldUrl;

  // Sinkronkan URL iMonetizeIt di panel member.
  if (oldPanelId) {
    if (finalPanelId !== oldPanelId) {
      await supabase
        .from("panels")
        .update({ imi_smartlink_url: "" })
        .eq("id", oldPanelId)
        .eq("imi_smartlink_url", oldUrl);
    } else if (urlChanged) {
      await supabase
        .from("panels")
        .update({ imi_smartlink_url: nextUrl })
        .eq("id", oldPanelId)
        .eq("imi_smartlink_url", oldUrl);
    }
  }

  if (finalPanelId) {
    await supabase
      .from("panels")
      .update({ imi_smartlink_url: nextUrl })
      .eq("id", finalPanelId);
    await detachOtherSmartlinks(supabase, finalPanelId, id);
  }

  let warning = "";
  // Sinkronkan click_id ke smartlink asli bila baris ini dibuat lewat API.
  if (hasClickId && update.click_id && isConfigured()) {
    const { data: apiRow } = await supabase
      .from("imi_smartlinks")
      .select("imi_id")
      .eq("id", id)
      .maybeSingle();
    if (apiRow?.imi_id) {
      try {
        await updateSmartlink(apiRow.imi_id, { click_id: update.click_id });
      } catch (err) {
        warning = `Click ID tersimpan di panel, tetapi gagal diperbarui di iMonetizeIt: ${
          err.message || "error tidak diketahui"
        }`;
      }
    }
  }

  let { data: saved } = await supabase
    .from("imi_smartlinks")
    .select(SELECT_COLS)
    .eq("id", id)
    .maybeSingle();
  if (!saved) {
    ({ data: saved } = await supabase
      .from("imi_smartlinks")
      .select(SELECT_COLS_BASE)
      .eq("id", id)
      .maybeSingle());
  }

  const payload = { ok: true };
  if (hasPanel) {
    payload.panel_id = finalPanelId;
    payload.sub_id = panel?.sub_id || null;
  }
  if (warning) payload.warning = warning;
  if (saved) payload.smartlink = mapRow(saved);
  return json(payload);
}

export async function DELETE(request) {
  const { session } = await requireSession("admin");
  if (!session) return error("Unauthorized.", 401);

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return error("ID smartlink wajib diisi.", 400);

  const supabase = supabaseAdmin();
  const { data: smartlink } = await supabase
    .from("imi_smartlinks")
    .select("url, panel_id")
    .eq("id", id)
    .maybeSingle();

  const { error: deleteError } = await supabase.from("imi_smartlinks").delete().eq("id", id);
  if (deleteError) return error("Gagal menghapus smartlink.", 500, { detail: deleteError.message });

  if (smartlink?.panel_id) {
    await supabase
      .from("panels")
      .update({ imi_smartlink_url: "" })
      .eq("id", smartlink.panel_id)
      .eq("imi_smartlink_url", smartlink.url);
  }

  return json({ ok: true });
}
