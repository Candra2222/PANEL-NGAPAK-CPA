/**
 * Client API iMonetizeIt (https://api.imonetizeit.com).
 *
 * - access_token diambil dari POST /v1/auth/session dan di-cache di memori
 *   (±55 menit) supaya setiap request tidak perlu login ulang.
 * - API key hanya dibaca di server; jangan pernah kirim ke client.
 * - Fail dengan pesan yang ramah (bukan stack trace mentah).
 */

const API_BASE = "https://api.imonetizeit.com";

export class ImonetizeitError extends Error {
  constructor(message, { status = 0, code = "", detail = "" } = {}) {
    super(message);
    this.name = "ImonetizeitError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

let tokenCache = { token: null, expiresAt: 0 };

export function isConfigured() {
  return Boolean(
    (process.env.IMONETIZEIT_CLIENT_ID || "").trim() &&
      (process.env.IMONETIZEIT_API_KEY || "").trim()
  );
}

/** URL postback yang disarankan untuk smartlink baru (placeholder iMonetizeIt). */
/**
 * Endpoint postback yang dipakai untuk smartlink iMonetizeIt.
 *
 * IMONETIZEIT_POSTBACK_BASE boleh berisi:
 * - URL lengkap endpoint:   https://xxx.supabase.co/functions/v1/postback
 * - root Edge Function:     https://xxx.supabase.co/functions/v1
 * - domain app:             https://domain-kamu.com  -> /api/postback
 * Tanpa env: https://REDIRECT_DOMAIN/api/postback, lalu origin request.
 */
function resolvePostbackEndpoint(origin = "") {
  const raw = (process.env.IMONETIZEIT_POSTBACK_BASE || "").trim().replace(/\/+$/, "");

  if (raw) {
    if (/\/postback$/i.test(raw)) return raw; // endpoint lengkap
    if (/\/functions\/v1$/i.test(raw)) return `${raw}/postback`; // root Edge Function
    if (/\/functions\/v1\//i.test(raw)) return raw; // path function lain
    return `${raw}/api/postback`; // domain / base app
  }

  const domain = (process.env.REDIRECT_DOMAIN || "").trim().replace(/\/+$/, "");
  if (domain) return `https://${domain}/api/postback`;

  const base = (origin || "").replace(/\/+$/, "");
  return base ? `${base}/api/postback` : "/api/postback";
}

export function postbackTemplate(origin = "") {
  const endpoint = resolvePostbackEndpoint(origin);
  const token = (process.env.POSTBACK_TOKEN || "").trim();
  const tokenParam = token ? `&token=${encodeURIComponent(token)}` : "";
  return `${endpoint}?network=iMonetizeIt&sub_id=<token_1>&earning=<payout>&country=<country>&click_id=<click_id>${tokenParam}`;
}

/** Nilai click_id disimpan/dikirim sebagai string pendek (maks. 120 karakter). */
export function normalizeClickId(value) {
  return typeof value === "string" ? value.trim().slice(0, 120) : "";
}

function parseJson(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function expiryFrom(value, fallbackMs) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return Date.now() + fallbackMs;
  if (n > 1e12) return n; // sudah milidetik
  if (n > 1e9) return n * 1000; // unix detik
  return Date.now() + Math.max(60, n) * 1000; // durasi detik
}

function flattenErrors(value, key = "") {
  if (value == null) return [];
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return [];
    return [key && key !== "message" ? `${key}: ${text}` : text];
  }
  if (Array.isArray(value)) return value.flatMap((item) => flattenErrors(item, key));
  if (typeof value === "object") {
    const out = [];
    for (const [childKey, childValue] of Object.entries(value)) {
      out.push(...flattenErrors(childValue, childKey));
    }
    return out;
  }
  return [String(value)];
}

function errorMessage(data, status) {
  if (data && typeof data === "object") {
    let text = "";
    if (data.message) text = String(data.message);
    else if (data.errors) text = flattenErrors(data.errors).join(" | ");
    else if (data.error) text = String(data.error);
    else if (data.name) text = String(data.name);
    if (text.trim()) return text.trim().slice(0, 500);
  }
  if (typeof data === "string" && data.trim()) return data.trim().slice(0, 300);
  if (status === 401) return "Kredensial iMonetizeIt tidak valid (401).";
  if (status === 403) return "Akses API iMonetizeIt ditolak (403).";
  if (status === 429) return "Rate limit iMonetizeIt tercapai. Coba beberapa saat lagi.";
  return `Permintaan ke iMonetizeIt gagal (HTTP ${status}).`;
}

async function getAccessToken(force = false) {
  if (!isConfigured()) {
    throw new ImonetizeitError(
      "API iMonetizeIt belum dikonfigurasi. Isi IMONETIZEIT_CLIENT_ID & IMONETIZEIT_API_KEY.",
      { code: "not_configured" }
    );
  }

  const now = Date.now();
  if (!force && tokenCache.token && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.token;
  }

  const clientIdRaw = process.env.IMONETIZEIT_CLIENT_ID.trim();
  const clientId = /^\d+$/.test(clientIdRaw) ? Number(clientIdRaw) : clientIdRaw;

  let res;
  try {
    res = await fetch(`${API_BASE}/v1/auth/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        api_key: process.env.IMONETIZEIT_API_KEY.trim(),
      }),
      cache: "no-store",
    });
  } catch {
    throw new ImonetizeitError("Tidak dapat menghubungi server iMonetizeIt.", {
      code: "network",
    });
  }

  const data = parseJson(await res.text());
  if (!res.ok || !data?.access_token) {
    throw new ImonetizeitError(errorMessage(data, res.status), {
      status: res.status,
      code: "auth_failed",
    });
  }

  tokenCache = {
    token: data.access_token,
    expiresAt: expiryFrom(data.expires_in, 55 * 60 * 1000),
  };
  return tokenCache.token;
}

async function request(path, { method = "GET", body, searchParams, retry = true } = {}) {
  const token = await getAccessToken();
  const url = new URL(`${API_BASE}${path}`);

  if (searchParams) {
    for (const [key, value] of Object.entries(searchParams)) {
      if (value === undefined || value === null || value === "") continue;
      if (Array.isArray(value)) {
        for (const item of value) url.searchParams.append(key, String(item));
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  }
  url.searchParams.set("access_token", token);

  let res;
  try {
    res = await fetch(url.toString(), {
      method,
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ImonetizeitError("Tidak dapat menghubungi server iMonetizeIt.", {
      code: "network",
    });
  }

  if (res.status === 401 && retry) {
    tokenCache = { token: null, expiresAt: 0 };
    return request(path, { method, body, searchParams, retry: false });
  }

  const raw = await res.text();
  const data = parseJson(raw);
  if (!res.ok) {
    const detail = String(raw || "").trim().slice(0, 800);
    // Terlihat di `wrangler tail` / log server untuk diagnosis error API.
    console.error(`[iMonetizeIt] ${method} ${path} -> ${res.status} ${detail}`);
    throw new ImonetizeitError(errorMessage(data, res.status), {
      status: res.status,
      detail,
    });
  }
  return data;
}

export async function getVerticals() {
  const data = await request("/v1/vertical");
  return Array.isArray(data) ? data : [];
}

export async function getSubverticals(verticalId) {
  if (!verticalId) return [];
  const data = await request(`/v1/vertical/${encodeURIComponent(verticalId)}/subverticals`);
  return Array.isArray(data) ? data : [];
}

export async function getDomains(verticalId, subverticalId) {
  if (!verticalId) return [];
  const v = encodeURIComponent(verticalId);
  const paths = [];
  if (subverticalId) {
    const s = encodeURIComponent(subverticalId);
    // Spesifikasi 1.0.4 memakai bentuk jamak; bentuk tunggal disimpan sebagai fallback.
    paths.push(`/v1/vertical/${v}/subverticals/${s}/domains`);
    paths.push(`/v1/vertical/${v}/subvertical/${s}/domains`);
  }
  paths.push(`/v1/vertical/${v}/domains`);

  let lastError = null;
  for (const path of paths) {
    try {
      const data = await request(path);
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.data)) return data.data;
      return [];
    } catch (err) {
      lastError = err;
      if (err.status && err.status !== 404) throw err;
    }
  }
  if (lastError && !lastError.status) throw lastError;
  return [];
}

export async function getSources() {
  const data = await request("/v1/smartlink/sources");
  return Array.isArray(data) ? data : [];
}

export async function createSmartlink(payload) {
  return request("/v1/smartlink", { method: "POST", body: payload });
}

export async function updateSmartlink(id, payload) {
  return request(`/v1/smartlink/${encodeURIComponent(id)}`, { method: "PUT", body: payload });
}

export async function getSmartlinkStats({
  from,
  to,
  segments = ["smartlink"],
  dateSegment = "day",
  timezone = "+00:00",
  limit = 1000,
  includeArchived = 0,
} = {}) {
  return request("/v1/statistics/sm", {
    searchParams: {
      start_date: from,
      end_date: to,
      "segments[]": segments,
      date_segment: dateSegment,
      timezone,
      limit,
      include_archived: includeArchived,
    },
  });
}
