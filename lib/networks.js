/** Daftar network CPA yang didukung panel. */
export const NETWORKS = [
  { key: "Trafee", label: "Trafee" },
  { key: "iMonetizeIt", label: "iMonetizeIt" },
];

export const DEFAULT_NETWORK = "Trafee";

/** Normalisasi input network dari form/query/postback. */
export function normalizeNetwork(value) {
  const raw = String(value || "").trim();
  if (!raw) return DEFAULT_NETWORK;
  const lower = raw.toLowerCase();
  if (["imonetizeit", "imoney", "imi", "imonetiseit"].includes(lower)) return "iMonetizeIt";
  if (lower === "trafee") return "Trafee";
  return raw.slice(0, 40);
}

export function networkBadgeClass(network) {
  if (network === "iMonetizeIt") return "bg-sky-500/15 text-sky-300 border-sky-500/30";
  if (network === "Trafee") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  return "bg-surface-2 text-muted border-line";
}
