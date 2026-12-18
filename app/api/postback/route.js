import { NextRequest } from "next/server";
import { json } from "@/lib/api";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { normalizeNetwork } from "@/lib/networks";

/**
 * Endpoint postback dari Trafee / iMonetizeIt (GET maupun POST).
 * Jika sub_id cocok dengan salah satu panel, panel_id ikut dicatat.
 * Jika tidak cocok, tetap disimpan sebagai "Unmatched" untuk dicek admin.
 * Parameter opsional `network` (default: Trafee) menentukan asal konversi.
 */
export async function handler(request) {
  const supabase = supabaseAdmin();

  let subId = null;
  let earning = 0;
  let country = null;
  let ip = null;
  let browser = null;
  let os = null;
  let app = null;
  let network = null;
  let clickId = null;

  if (request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json().catch(() => ({}));
      subId = body.sub_id || body.subid || body.sub || body.token_1 || body.token1 || null;
      earning = Number(body.earning || body.payout || body.commission || 0);
      country = body.country || body.country_code || body.geo || body.cc || null;
      ip = body.ip || body.ip_address || null;
      browser = body.browser || body.browser_app || null;
      os = body.os || body.os_device || null;
      app = body.app || body.app_name || null;
      network = body.network || body.network_name || null;
      clickId = body.click_id || body.clickid || null;
    } else {
      const form = await request.formData().catch(() => new FormData());
      subId = form.get("sub_id") || form.get("subid") || form.get("sub") || form.get("token_1") || form.get("token1") || null;
      earning = Number(form.get("earning") || form.get("payout") || form.get("commission") || 0);
      country = form.get("country") || form.get("country_code") || form.get("geo") || form.get("cc") || null;
      ip = form.get("ip") || form.get("ip_address") || null;
      browser = form.get("browser") || form.get("browser_app") || null;
      os = form.get("os") || form.get("os_device") || null;
      app = form.get("app") || form.get("app_name") || null;
      network = form.get("network") || form.get("network_name") || null;
      clickId = form.get("click_id") || form.get("clickid") || null;
    }
  } else {
    const q = request.nextUrl.searchParams;
    subId = q.get("sub_id") || q.get("subid") || q.get("sub") || q.get("token_1") || q.get("token1") || null;
    earning = Number(q.get("earning") || q.get("payout") || q.get("commission") || 0);
    country = q.get("country") || q.get("country_code") || q.get("geo") || q.get("cc") || null;
    ip = q.get("ip") || q.get("ip_address") || null;
    browser = q.get("browser") || q.get("browser_app") || null;
    os = q.get("os") || q.get("os_device") || null;
    app = q.get("app") || q.get("app_name") || null;
    network = q.get("network") || q.get("network_name") || null;
    clickId = q.get("click_id") || q.get("clickid") || null;
  }

  const normalizeCountry = (value) => {
    const raw = value == null ? "" : String(value).trim().replace(/\s+/g, " ");
    if (!raw) return null;
    const upper = raw.toUpperCase();
    const alias = { UK: "GB", UKM: "GB" }[upper];
    const code = alias || (/^[A-Z]{2}$/.test(upper) ? upper : "");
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

  subId = subId == null ? null : String(subId).trim();
  clickId = clickId == null ? null : String(clickId).trim().slice(0, 120) || null;
  country = normalizeCountry(country);

  if (!subId) return json({ ok: false, error: "sub_id wajib." }, { status: 400 });

  const requestIp = clientIp(request);
  const limit = await checkRateLimit(`postback:${requestIp}`, 60, 60);
  if (!limit.ok) {
    return json({ ok: false, error: "Rate limited." }, { status: 429 });
  }

  const token = process.env.POSTBACK_TOKEN;
  if (token) {
    const provided = request.headers.get("x-postback-token") || request.nextUrl.searchParams.get("token");
    if (provided !== token) {
      return json({ ok: false, error: "Token tidak valid." }, { status: 401 });
    }
  }

  // Cari panel dari sub_id (samakan dengan Edge Function: exact -> token1 smartlink).
  const { data: panel, error: panelError } = await supabase
    .from("panels")
    .select("id")
    .eq("sub_id", subId)
    .maybeSingle();
  if (panelError) {
    return json({ ok: false, error: "Gagal memuat panel." }, { status: 500 });
  }

  let panelId = panel?.id || null;
  if (!panelId) {
    const { data: byToken } = await supabase
      .from("imi_smartlinks")
      .select("panel_id")
      .eq("token1", subId)
      .not("panel_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    panelId = byToken?.panel_id || null;
  }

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

  const insert = {
    panel_id: panelId,
    sub_id: subId,
    network_name: normalizeNetwork(network),
    country: country || null,
    earning: isFinite(earning) && earning > 0 ? earning : 0,
    click_id: clickId,
    ip_address: ip || lastTraffic?.ip_address || null,
    browser_app: browser || lastTraffic?.browser_app || null,
    os_device: os || lastTraffic?.os_device || null,
    app: app || lastTraffic?.app || null,
  };

  // Fallback bertingkat: kolom click_id (migration 004) / app bisa belum ada.
  const omit = (row, key) => {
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
    ({ error: insertError } = await supabase.from("conversions").insert(row));
    if (!insertError) break;
  }

  if (insertError) {
    return json({ ok: false, error: "Gagal menyimpan konversi." }, { status: 500 });
  }

  return json({
    ok: true,
    matched: !!panelId,
    sub_id: subId,
    network: insert.network_name,
    click_id: clickId,
  });
}

export { handler as GET, handler as POST };
