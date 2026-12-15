export const SUB_ID_PARAM_KEYS = [
  "sub_id", "subid", "sub", "sub1", "sub2", "s1", "s2", "sid",
  "aff_sub", "aff_sub1", "aff_sub2", "af_sub", "af_sub1",
  "clickid", "click_id", "ext_click_id", "traffic_source",
  "subsource", "sub_source", "track", "track_id", "trk",
  "cid", "adv_sub", "publisher_id", "pid", "utm_source", "utm_content",
];

export function detectSubIdParams(url) {
  if (!url) return [];
  try {
    const u = new URL(url.trim());
    const found = [];
    for (const key of SUB_ID_PARAM_KEYS) {
      const val = u.searchParams.get(key);
      if (val && val.trim()) found.push({ key, value: val.trim() });
    }
    if (found.length === 0) {
      for (const [key, val] of u.searchParams) {
        if (val && val.trim()) found.push({ key, value: val.trim() });
      }
    }
    const segments = u.pathname.split("/").filter(Boolean);
    if (segments.length) found.push({ key: "path", value: decodeURIComponent(segments[segments.length - 1]) });
    return found;
  } catch {
    return [];
  }
}

export function extractSubIdFromUrl(url) {
  const params = detectSubIdParams(url);
  return params.length ? params[0].value : null;
}

export function isValidUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function randomSlug(len = 6) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/** Pilihan video background untuk halaman spinner & live. */
export const VIDEO_PRESETS = [
  { key: "4", label: "Video 4", url: "/direck/4.mp4" },
  { key: "5", label: "Video 5", url: "/direck/5.mp4" },
  { key: "6", label: "Video 6", url: "/direck/6.mp4" },
];

export const DEFAULT_VIDEO_URL = "/direck/6.mp4";

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|ogv|m4v|mov)$/i;

/**
 * Validasi pilihan video redirect. Kosong = pakai video default (6.mp4).
 * Menerima preset /direck/*.mp4, path root-relative berekstensi video,
 * atau URL absolut http(s).
 */
export function normalizeVideoUrl(value) {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (!v || v.length > 1000) return "";

  if (VIDEO_PRESETS.some((p) => p.url === v)) return v;

  if (/^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      return v;
    } catch {
      return "";
    }
  }

  if (v.startsWith("/") && !v.startsWith("//")) {
    if (/[\s<>"'`\\]/.test(v)) return "";
    const path = v.split(/[?#]/)[0];
    if (VIDEO_EXT_RE.test(path)) return v;
  }

  return "";
}

export function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/** Nama cewek eropa (huruf kecil, tanpa aksen) untuk prefix subdomain acak. */
export const SUBDOMAIN_NAMES = [
  "emma", "sophia", "olivia", "ava", "isabella", "mia", "charlotte", "amelia",
  "luna", "ella", "scarlett", "grace", "chloe", "camila", "victoria", "hannah",
  "layla", "zoe", "violet", "elena", "alice", "julia", "sophie", "emily",
  "isabelle", "lucy", "eva", "nora", "sofia", "alexa", "elise", "clara",
  "lara", "lea", "sarah", "lena", "anna", "marie", "annette", "giselle",
  "helene", "ines", "janine", "karin", "lotte", "maren", "noemi", "paula",
  "ronja", "thea", "ursula", "yvonne",
];

export const SUBDOMAIN_PREFIX_RE = /^[a-z]{2,20}-[a-z0-9]{4}$/;

/** Prefix subdomain acak: nama cewek eropa + kode unik 4 karakter (misal emma-k7x2). */
export function randomSubdomainPrefix() {
  const name = SUBDOMAIN_NAMES[Math.floor(Math.random() * SUBDOMAIN_NAMES.length)];
  return `${name}-${randomSlug(4)}`;
}

/** Domain redirect untuk link member (env REDIRECT_DOMAIN; kosong = ikut host request). */
export function redirectDomain() {
  return process.env.REDIRECT_DOMAIN || "";
}

export function fullLink(slug, domain = redirectDomain()) {
  return domain ? `https://${domain}/${slug}` : `/${slug}`;
}
