import { error, json, requireSession } from "@/lib/api";
import { getSmartlinkStats, isConfigured } from "@/lib/imonetizeit";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const isoDay = (d) => d.toISOString().slice(0, 10);

function defaultRange() {
  const to = new Date();
  const from = new Date(to.getTime() - 6 * 86400000);
  return { from: isoDay(from), to: isoDay(to) };
}

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** Samakan nama field dari API (beberapa versi memakai nama berbeda). */
function normalizeRow(row) {
  const src = row && typeof row === "object" ? row : {};
  return {
    date: String(src.date || src.day || src.stat_date || "").slice(0, 10),
    smartlink_id: src.smartlink_id ?? src.id ?? null,
    smartlink: src.smartlink || src.smartlink_name || src.name || "",
    country: src.country || src.country_code || "",
    token1: src.token1 || src.token_1 || "",
    clicks: num(src.clicks ?? src.hits),
    leads: num(src.leads ?? src.conversions ?? src.lead_count),
    payouts: num(src.payouts ?? src.payout ?? src.earning ?? src.revenue),
    visits: num(src.visits),
    unigue: num(src.unigue ?? src.unique),
  };
}

function groupRows(rows, keyFn, labelFn) {
  const map = new Map();
  for (const row of rows) {
    const key = keyFn(row);
    const current = map.get(key) || {
      key,
      label: labelFn(row),
      clicks: 0,
      leads: 0,
      payouts: 0,
      visits: 0,
      unigue: 0,
    };
    current.clicks += row.clicks;
    current.leads += row.leads;
    current.payouts += row.payouts;
    current.visits += row.visits;
    current.unigue += row.unigue;
    map.set(key, current);
  }
  return [...map.values()]
    .map((item) => ({
      ...item,
      payouts: parseFloat(item.payouts.toFixed(2)),
      cr: item.clicks > 0 ? parseFloat(((item.leads / item.clicks) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.payouts - a.payouts);
}

export async function GET(request) {
  const { session } = await requireSession("admin");
  if (!session) return error("Unauthorized.", 401);

  const q = request.nextUrl.searchParams;
  const range = defaultRange();
  const from = DATE_RE.test(q.get("from") || "") ? q.get("from") : range.from;
  const to = DATE_RE.test(q.get("to") || "") ? q.get("to") : range.to;
  const timezone = /^[+-]\d{2}:\d{2}$/.test(q.get("timezone") || "") ? q.get("timezone") : "+00:00";

  if (from > to) return error("Tanggal awal tidak boleh melebihi tanggal akhir.", 400);

  if (!isConfigured()) {
    return json({ configured: false, from, to, totals: null, chart: [], smartlinks: [], countries: [], tokens: [] });
  }

  let payload;
  try {
    payload = await getSmartlinkStats({
      from,
      to,
      segments: ["smartlink", "country", "token1"],
      dateSegment: "day",
      timezone,
      limit: 1000,
    });
  } catch (err) {
    return error(err.message || "Gagal mengambil statistik iMonetizeIt.", err.status || 502);
  }

  const rawRows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.data?.data)
        ? payload.data.data
        : [];
  const rows = rawRows.map(normalizeRow);

  const totals = rows.reduce(
    (acc, row) => {
      acc.clicks += row.clicks;
      acc.leads += row.leads;
      acc.payouts += row.payouts;
      acc.visits += row.visits;
      acc.unigue += row.unigue;
      return acc;
    },
    { clicks: 0, leads: 0, payouts: 0, visits: 0, unigue: 0 }
  );

  const dayMap = new Map();
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86400000)) {
    dayMap.set(isoDay(d), { day: isoDay(d), clicks: 0, leads: 0, earning: 0 });
  }
  for (const row of rows) {
    const entry = dayMap.get(row.date);
    if (!entry) continue;
    entry.clicks += row.clicks;
    entry.leads += row.leads;
    entry.earning += row.payouts;
  }

  const chart = [...dayMap.values()].map((item) => ({
    ...item,
    earning: parseFloat(item.earning.toFixed(2)),
  }));

  return json({
    configured: true,
    from,
    to,
    timezone,
    totals: {
      ...totals,
      payouts: parseFloat(totals.payouts.toFixed(2)),
      cr: totals.clicks > 0 ? parseFloat(((totals.leads / totals.clicks) * 100).toFixed(1)) : 0,
    },
    chart,
    smartlinks: groupRows(rows, (r) => r.smartlink_id ?? r.smartlink ?? "-", (r) => r.smartlink || "Tanpa nama").slice(0, 15),
    countries: groupRows(rows, (r) => r.country || "-", (r) => r.country || "Unknown").slice(0, 15),
    tokens: groupRows(rows, (r) => r.token1 || "-", (r) => r.token1 || "(kosong)").slice(0, 15),
  });
}
