import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function collectParams(req) {
  const params = new URLSearchParams();
  const q = new URL(req.url).searchParams;
  for (const [k, v] of q) params.set(k, v);

  if (req.method === "POST") {
    const ct = req.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        const body = await req.json();
        for (const [k, v] of Object.entries(body || {})) {
          if (v !== null && v !== undefined) params.set(k, String(v));
        }
      } else {
        const form = await req.formData();
        for (const [k, v] of form) params.set(k, String(v));
      }
    } catch {
      // abaikan body tak valid
    }
  }
  return params;
}

const pick = (params, names) => {
  for (const n of names) {
    const v = params.get(n);
    if (v) return v;
  }
  return null;
};

const toNum = (v) => {
  const n = Number(v);
  return isFinite(n) && n > 0 ? n : 0;
};

/** Samakan nama network: "imonetizeit"/"imi" -> "iMonetizeIt", kosong -> "Trafee". */
function normalizeNetwork(value) {
  const raw = String(value || "").trim();
  if (!raw) return "Trafee";
  const lower = raw.toLowerCase();
  if (["imonetizeit", "imoney", "imi", "imonetiseit"].includes(lower)) return "iMonetizeIt";
  if (lower === "trafee") return "Trafee";
  return raw.slice(0, 40);
}

/** Guard token opsional: aktif hanya bila secret POSTBACK_TOKEN di-set. */
function tokenValid(req, params) {
  const expected = (Deno.env.get("POSTBACK_TOKEN") || "").trim();
  if (!expected) return true;
  const provided = req.headers.get("x-postback-token") || params.get("token") || "";
  return provided === expected;
}

async function rateLimited(key) {
  const now = new Date();
  const windowMs = 60 * 1000;
  const { data: row } = await supabase.from("rate_limits").select("count, window_start").eq("key", key).maybeSingle();
  if (row) {
    const windowStart = new Date(row.window_start);
    if (now.getTime() - windowStart.getTime() > windowMs) {
      await supabase.from("rate_limits").update({ count: 1, window_start: now.toISOString(), updated_at: now.toISOString() }).eq("key", key);
      return false;
    }
    if (row.count >= 60) return true;
    await supabase.from("rate_limits").update({ count: Number(row.count) + 1, updated_at: now.toISOString() }).eq("key", key);
    return false;
  }
  await supabase.from("rate_limits").insert({ key, count: 1, window_start: now.toISOString() });
  return false;
}

/**
 * Cocokkan Sub ID ke panel:
 * 1) exact match pada panels.sub_id
 * 2) fallback token1 pada imi_smartlinks (bila token1 berbeda dari Sub ID)
 * 3) fallback case-insensitive (spasi sudah di-trim di pemanggil)
 */
async function findPanel(subId: string) {
  const exact = await supabase.from("panels").select("id").eq("sub_id", subId).maybeSingle();
  if (exact.data) return exact.data;

  const byToken = await supabase
    .from("imi_smartlinks")
    .select("panel_id")
    .eq("token1", subId)
    .not("panel_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (byToken.data?.panel_id) return { id: byToken.data.panel_id };

  const escaped = subId.replace(/[%_\\]/g, "\\$&");
  const byLike = await supabase.from("panels").select("id").ilike("sub_id", escaped).limit(1).maybeSingle();
  return byLike.data || null;
}

Deno.serve(async (req) => {
  const params = await collectParams(req);

  const subIdRaw = pick(params, ["sub_id", "subid", "sub", "token_1", "token1", "subsource", "sub_source"]);
  const subId = String(subIdRaw || "").trim();
  if (!subId) return json({ ok: false, error: "sub_id wajib." }, 400);

  if (!tokenValid(req, params)) return json({ ok: false, error: "Token tidak valid." }, 401);

  const clientIp = (req.headers.get("x-forwarded-for") || "").split(",")[0]?.trim() || "unknown";
  if (await rateLimited(`postback:${clientIp}`)) {
    return json({ ok: false, error: "Rate limited." }, 429);
  }

  const panel = await findPanel(subId);
  const clickId = String(pick(params, ["click_id", "clickid"]) || "").trim().slice(0, 120) || null;

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: trafficLogs } = await supabase
    .from("traffic_logs")
    .select("app, browser_app, os_device, ip_address, created_at")
    .eq("sub_id", subId)
    .gte("created_at", oneHourAgo)
    .order("created_at", { ascending: false });

  const nowTs = Date.now();
  const lastTraffic = trafficLogs?.length
    ? trafficLogs.reduce((best, row) => {
        const diff = Math.abs(nowTs - new Date(row.created_at).getTime());
        return diff < best.diff ? { row, diff } : best;
      }, { row: trafficLogs[0], diff: Infinity }).row
    : null;

  const normalizeCountry = (value: unknown) => {
    const raw = value == null ? "" : String(value).trim().replace(/\s+/g, " ");
    if (!raw) return null;
    const upper = raw.toUpperCase();
    const alias: Record<string, string> = { UK: "GB", UKM: "GB" };
    const code = alias[upper] || (/^[A-Z]{2}$/.test(upper) ? upper : "");
    if (code) {
      try {
        const name = new Intl.DisplayNames(["en"], { type: "region" }).of(code);
        if (name && typeof name === "string" && name !== code) return name;
      } catch {}
      return code;
    }
    // Nama negara penuh -> kapital di awal tiap kata (bukan ALL CAPS / bukan ISO-2)
    return raw
      .toLowerCase()
      .replace(/(^|[\s\-('])([a-z])/g, (m, sep, c) => sep + c.toUpperCase())
      .slice(0, 64);
  };

  const rawCountry = pick(params, ["country", "country_code", "geo", "cc"]);
  const country = normalizeCountry(rawCountry);

  const insert = {
    panel_id: panel?.id || null,
    sub_id: subId,
    network_name: normalizeNetwork(pick(params, ["network", "network_name"])),
    country,
    earning: toNum(pick(params, ["earning", "payout", "sum", "commission"])),
    click_id: clickId,
    ip_address: pick(params, ["ip", "ip_address"]) || lastTraffic?.ip_address || null,
    browser_app: pick(params, ["browser", "browser_app"]) || lastTraffic?.browser_app || null,
    os_device: pick(params, ["os", "os_device"]) || lastTraffic?.os_device || null,
    app: pick(params, ["app", "app_name"]) || lastTraffic?.app || null,
  };

  // Fallback bertingkat: kolom click_id (migration 004) / app bisa belum ada.
  const omit = (row: Record<string, unknown>, key: string) => {
    const { [key]: _omit, ...rest } = row;
    return rest;
  };
  const candidates = [
    insert,
    omit(insert, "click_id"),
    omit(insert, "app"),
    omit(omit(insert, "click_id"), "app"),
  ];

  let insertError = null;
  for (const row of candidates) {
    const res = await supabase.from("conversions").insert(row);
    insertError = res.error;
    if (!insertError) break;
  }

  if (insertError) return json({ ok: false, error: "Gagal menyimpan konversi." }, 500);

  return json({ ok: true, matched: !!panel, sub_id: subId, network: insert.network_name, click_id: clickId });
});
