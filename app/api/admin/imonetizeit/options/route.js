import { error, json, requireSession } from "@/lib/api";
import {
  isConfigured,
  getVerticals,
  getSubverticals,
  getDomains,
  getSources,
  postbackTemplate,
} from "@/lib/imonetizeit";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session } = await requireSession("admin");
  if (!session) return error("Unauthorized.", 401);

  const configured = isConfigured();
  const postback = postbackTemplate(request.nextUrl.origin);

  if (!configured) {
    return json({
      configured: false,
      postback_template: postback,
      verticals: [],
      subverticals: [],
      domains: [],
      sources: [],
    });
  }

  const q = request.nextUrl.searchParams;
  const verticalId = Number(q.get("vertical_id")) || null;
  const subverticalId = Number(q.get("subvertical_id")) || 0;

  try {
    const [verticals, sources] = await Promise.all([getVerticals(), getSources()]);

    let subverticals = [];
    let domains = [];
    if (verticalId) {
      const [subs, doms] = await Promise.all([
        getSubverticals(verticalId).catch(() => []),
        getDomains(verticalId, subverticalId).catch(() => []),
      ]);
      subverticals = subs;
      domains = doms;
    }

    return json({
      configured: true,
      postback_template: postback,
      verticals,
      subverticals,
      domains,
      sources,
    });
  } catch (err) {
    return error(err.message || "Gagal memuat opsi iMonetizeIt.", err.status || 502);
  }
}
