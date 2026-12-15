"use client";

import { useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import Badge from "@/components/Badge";
import CopyButton from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { pushToast } from "@/components/ToastStack";
import { getAuthedData } from "@/lib/auth";
import { formatNumber, fullLink } from "@/lib/mock-data";
import { randomSubdomainPrefix, VIDEO_PRESETS, DEFAULT_VIDEO_URL } from "@/lib/links";
import { NETWORKS, DEFAULT_NETWORK, networkBadgeClass } from "@/lib/networks";
import { NetworkLogo } from "@/components/BrandLogo";

export default function PanelDashboard() {
  const session = getAuthedData("panel") || { sub_id: "—", domains: [] };
  const [links, setLinks] = useState([]);
  const [panelName, setPanelName] = useState(session.sub_id);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [imiAvailable, setImiAvailable] = useState(false);

  const domains = session.domains?.length ? session.domains : [typeof window !== "undefined" ? window.location.host : ""].filter(Boolean);
  const defaultDomain = domains[0];

  const [tab, setTab] = useState("img");
  const [preview, setPreview] = useState(null);
  const [ogPrompt, setOgPrompt] = useState(false);
  const [deleteAllPrompt, setDeleteAllPrompt] = useState(false);
  const [deleteOneTarget, setDeleteOneTarget] = useState(null);

  const [single, setSingle] = useState({
    slug: "",
    use_random_slug: true,
    domain: defaultDomain,
    redirect_mode: "direct",
    network: DEFAULT_NETWORK,
    video_url: DEFAULT_VIDEO_URL,
    og_title: "",
    og_description: "",
    og_image: "",
    use_subdomain: false,
    subdomain_prefix: "",
  });

  const [bulk, setBulk] = useState({
    count: 1,
    domain: defaultDomain,
    redirect_mode: "direct",
    network: DEFAULT_NETWORK,
    video_url: DEFAULT_VIDEO_URL,
    use_subdomain: false,
    subdomain_example: "",
  });

  const load = () => {
    return fetch("/api/panel/redirects")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Gagal memuat data."))))
      .then((d) => {
        setLinks(d.redirects || []);
        setPanelName(d.panel?.sub_id || panelName);
        setImiAvailable(d.panel?.imi_available === true);
      })
      .catch((e) => pushToast({ title: "Gagal memuat data", body: e.message, tone: "red" }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const api = async (url, options = {}) => {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
    return data;
  };

  const submitSingle = async (mode) => {
    setBusy(true);
    try {
      const data = await api("/api/panel/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "img",
          slug: single.use_random_slug ? undefined : single.slug,
          link_name: panelName,
          domain: single.domain,
          redirect_mode: mode,
          network: single.network,
          video_url: single.video_url,
          og_title: single.og_title,
          og_description: single.og_description,
          og_image: single.og_image,
          use_subdomain: single.use_subdomain,
          subdomain_prefix: single.use_subdomain ? single.subdomain_prefix : undefined,
        }),
      });
      const link = data.redirects[0];
      setLinks((prev) => [link, ...prev]);
      setPreview(link);
      pushToast({ title: "Link berhasil dibuat", body: fullLink(link.slug, link.domain || defaultDomain) });
      setSingle({ ...single, slug: "" });
    } catch (err) {
      pushToast({ title: "Gagal membuat", body: err.message, tone: "red" });
    } finally {
      setBusy(false);
    }
  };

  const createSingle = async (e) => {
    e.preventDefault();
    const ogEmpty = !single.og_title.trim() && !single.og_description.trim() && !single.og_image.trim();
    if (ogEmpty) {
      setOgPrompt(true);
      return;
    }
    submitSingle(single.redirect_mode);
  };

  const createBulk = async (e) => {
    e.preventDefault();
    const count = Math.max(1, parseInt(bulk.count, 10) || 0);
    if (count < 1) {
      pushToast({ title: "Jumlah link minimal 1", tone: "red" });
      return;
    }
    setBusy(true);
    try {
      const data = await api("/api/panel/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "bulk",
          count,
          domain: bulk.domain,
          redirect_mode: bulk.redirect_mode,
          network: bulk.network,
          video_url: bulk.video_url,
          use_subdomain: bulk.use_subdomain,
        }),
      });
      const created = data.redirects || [];
      setLinks((prev) => [...created, ...prev]);
      pushToast({ title: `${created.length} link berhasil dibuat`, body: "Sub ID & Smartlink otomatis tertanam." });
    } catch (err) {
      pushToast({ title: "Gagal membuat", body: err.message, tone: "red" });
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteLink = (l) => {
    setDeleteOneTarget(l);
  };

  const deleteLink = async () => {
    const l = deleteOneTarget;
    if (!l) return;
    setBusy(true);
    try {
      await api(`/api/panel/redirects/${l.id}`, { method: "DELETE" });
      setLinks((prev) => prev.filter((x) => x.id !== l.id));
      setDeleteOneTarget(null);
      pushToast({ title: "Link dihapus", body: fullLink(l.slug, l.domain || defaultDomain), tone: "red" });
    } catch (err) {
      pushToast({ title: "Gagal menghapus", body: err.message, tone: "red" });
    } finally {
      setBusy(false);
    }
  };

  const deleteAll = async () => {
    setBusy(true);
    try {
      await api("/api/panel/redirects", { method: "DELETE" });
      setLinks([]);
      setDeleteAllPrompt(false);
      pushToast({ title: "Semua link dihapus", body: "Daftar link kamu sekarang kosong.", tone: "red" });
    } catch (err) {
      pushToast({ title: "Gagal menghapus", body: err.message, tone: "red" });
    } finally {
      setBusy(false);
    }
  };

  const subId = session.sub_id;

  return (
    <div>
      <PageHeader
        title="Generate Link & Bulk"
        desc="Link img bisa diatur OG meta & mode redirect (langsung/spinner/live); bulk cukup set jumlah & domain lalu langsung generate — destinasi otomatis mengikuti sub id Smartlink."
        actions={
          <Badge tone="sky" dot>
            Sub ID: <span className="font-mono">{subId}</span>
          </Badge>
        }
      />

      <div className="bg-sky-500/10 border border-sky-500/30 rounded-xl px-4 py-3 mb-6 flex items-center gap-3 text-sm text-sky-300">
        <Icon name="shield" className="w-5 h-5 shrink-0" />
        <div>
          Sub ID <span className="font-mono font-bold">{subId}</span> full Access fitur. Setiap link sudah mengarah ke Smartlink.
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-4 mb-6">
        <div className="lg:col-span-2 bg-surface border border-line rounded-xl">
          <div className="flex border-b border-line">
            <button
              onClick={() => setTab("img")}
              className={`flex-1 py-3 text-sm font-bold transition-colors rounded-tl-xl ${tab === "img" ? "text-emerald bg-surface-2 border-b-2 border-emerald" : "text-muted hover:text-foreground"}`}
            >
              Img Generate
            </button>
            <button
              onClick={() => setTab("bulk")}
              className={`flex-1 py-3 text-sm font-bold transition-colors rounded-tr-xl ${tab === "bulk" ? "text-emerald bg-surface-2 border-b-2 border-emerald" : "text-muted hover:text-foreground"}`}
            >
              Bulk Generate
            </button>
          </div>

          <div className="p-5">
            <div className="mb-4 bg-navy border border-line rounded-lg px-3.5 py-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted shrink-0">Nama Link</span>
                <span className="text-sm font-bold text-right">{panelName}</span>
              </div>
            </div>

            <NetworkField
              value={tab === "img" ? single.network : bulk.network}
              onChange={(v) =>
                tab === "img"
                  ? setSingle({ ...single, network: v })
                  : setBulk({ ...bulk, network: v })
              }
              imiAvailable={imiAvailable}
            />

            {tab === "img" ? (
              <form onSubmit={createSingle} className="space-y-4">
                <div>
                  <label className="flex items-center gap-2 text-sm mb-2">
                    <input type="checkbox" checked={single.use_random_slug} onChange={(e) => setSingle({ ...single, use_random_slug: e.target.checked })} className="accent-emerald" />
                    Slug acak otomatis (6 karakter huruf & angka)
                  </label>
                </div>
                {!single.use_random_slug && (
                  <Field label="Slug Custom">
                    <input value={single.slug} onChange={(e) => setSingle({ ...single, slug: e.target.value })} placeholder="misal: promo-agustus" className={inputCls} />
                  </Field>
                )}
                <Field label="Pilih Domain">
                  <DomainSelect
                    value={single.domain}
                    onChange={(v) => setSingle({ ...single, domain: v })}
                    domains={domains}
                  />
                </Field>
                <p className="text-[11px] text-muted/70 -mt-3">
                  silahkan pilih domain manual atau random.
                </p>
                <SubdomainToggle
                  id="sd-single"
                  checked={single.use_subdomain}
                  onChange={(on) =>
                    setSingle({
                      ...single,
                      use_subdomain: on,
                      subdomain_prefix: on ? single.subdomain_prefix || randomSubdomainPrefix() : "",
                    })
                  }
                  onRandomize={() => setSingle({ ...single, subdomain_prefix: randomSubdomainPrefix() })}
                  prefix={single.use_subdomain ? single.subdomain_prefix : ""}
                  domain={single.use_subdomain ? single.domain : ""}
                  label="Img"
                />
                <RedirectModeField value={single.redirect_mode} onChange={(v) => setSingle({ ...single, redirect_mode: v })} />
                {(single.redirect_mode === "spinner" || single.redirect_mode === "live") && (
                  <VideoPicker value={single.video_url} onChange={(v) => setSingle({ ...single, video_url: v })} />
                )}
                <Field
                  label="OG Title"
                  right={<span className="text-[10px] text-muted/70">{single.og_title.length}/200</span>}
                >
                  <input value={single.og_title} onChange={(e) => setSingle({ ...single, og_title: e.target.value })} maxLength={200} placeholder="Judul preview saat dibagikan" className={inputCls} />
                </Field>
                <Field
                  label="OG Description"
                  right={<span className="text-[10px] text-muted/70">{single.og_description.length}/500</span>}
                >
                  <textarea value={single.og_description} onChange={(e) => setSingle({ ...single, og_description: e.target.value })} maxLength={500} className={`${inputCls} resize-none`} rows={2} placeholder="Deskripsi preview" />
                </Field>
                <Field
                  label="OG Image URL"
                  right={<span className="text-[10px] text-muted/70">{single.og_image.length}/1000</span>}
                >
                  <input value={single.og_image} onChange={(e) => setSingle({ ...single, og_image: e.target.value })} maxLength={1000} placeholder="https://...gambar.jpg" className={inputCls} />
                </Field>
                <OgPreview
                  title={single.og_title}
                  description={single.og_description}
                  image={single.og_image}
                  domain={single.domain}
                  slug={single.use_random_slug ? "" : single.slug}
                />
                <button type="submit" disabled={busy} className="w-full py-2.5 rounded-lg bg-emerald text-navy text-sm font-bold hover:bg-emerald-dim transition-colors disabled:opacity-60">
                  {busy ? "Membuat..." : "Buat Link"}
                </button>
              </form>
            ) : (
              <form onSubmit={createBulk} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Jumlah Link">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={bulk.count}
                      onChange={(e) => setBulk({ ...bulk, count: e.target.value })}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Pilih Domain">
                    <DomainSelect
                      value={bulk.domain}
                      onChange={(v) => setBulk({ ...bulk, domain: v })}
                      domains={domains}
                    />
                  </Field>
                </div>
                <p className="text-[11px] text-muted/70 -mt-2">
                  silahkan pilih domain manual atau random.
                </p>
                <SubdomainToggle
                  id="sd-bulk"
                  checked={bulk.use_subdomain}
                  onChange={(on) =>
                    setBulk({
                      ...bulk,
                      use_subdomain: on,
                      subdomain_example: on ? bulk.subdomain_example || randomSubdomainPrefix() : "",
                    })
                  }
                  onRandomize={() => setBulk({ ...bulk, subdomain_example: randomSubdomainPrefix() })}
                  prefix={bulk.use_subdomain ? bulk.subdomain_example : ""}
                  domain={bulk.use_subdomain ? bulk.domain : ""}
                  label="Bulk"
                />
                <RedirectModeField value={bulk.redirect_mode} onChange={(v) => setBulk({ ...bulk, redirect_mode: v })} />
                {(bulk.redirect_mode === "spinner" || bulk.redirect_mode === "live") && (
                  <VideoPicker value={bulk.video_url} onChange={(v) => setBulk({ ...bulk, video_url: v })} />
                )}
                <p className="text-xs text-muted -mt-1">
                  Cukup set jumlah link & pilih domain — {Math.max(1, parseInt(bulk.count, 10) || 1)} link langsung dibuat dengan slug acak, Sub ID & Smartlink otomatis tertanam.
                </p>
                <button type="submit" disabled={busy} className="w-full py-2.5 rounded-lg bg-emerald text-navy text-sm font-bold hover:bg-emerald-dim transition-colors disabled:opacity-60">
                  {busy ? "Membuat..." : `Generate ${Math.max(1, parseInt(bulk.count, 10) || 1)} Link`}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="lg:col-span-3 bg-surface border border-line rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h2 className="font-bold">Daftar Link Kamu</h2>
            <div className="flex items-center gap-2.5">
              {!loading && links.length > 0 && (
                <button
                  onClick={() => setDeleteAllPrompt(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-red-400 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 transition-colors"
                  title="Hapus semua link"
                >
                  <Icon name="trash" className="w-3.5 h-3.5" />
                  Hapus Semua
                </button>
              )}
              <span className="text-xs text-muted">{loading ? "Memuat..." : `${links.length} link`}</span>
            </div>
          </div>
          <div className="cpa-table-wrap">
            <table className="w-full text-sm cpa-table">
              <thead className="sticky top-0 bg-surface">
                <tr className="text-left text-xs text-muted uppercase tracking-wide border-b border-line">
                  <th className="px-5 py-3 font-semibold">Nama</th>
                  <th className="px-5 py-3 font-semibold">Link Siap Sebar</th>
                  <th className="px-5 py-3 font-semibold">Jenis Link</th>
                  <th className="px-5 py-3 font-semibold text-right">Klik</th>
                  <th className="px-5 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {links.map((l) => (
                  <tr key={l.id} className="border-b border-line/50 last:border-0 hover:bg-surface-2/50">
                    <td className="px-5 py-3">
                      <div className="font-semibold font-mono text-xs text-emerald">{l.sub_id}</div>
                      {l.redirect_mode === "spinner" && (
                        <div className="text-[10px] text-amber-300 mt-0.5">spinner 3s · {videoLabel(l.video_url)}</div>
                      )}
                      {l.redirect_mode === "live" && (
                        <div className="text-[10px] text-sky-300 mt-0.5">live stream · {videoLabel(l.video_url)}</div>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <code
                        className="flex-1 text-xs text-emerald break-all truncate max-w-[240px]"
                        title={fullLink(l.slug, l.domain || defaultDomain)}
                      >
                        {fullLink(l.slug, l.domain || defaultDomain)}
                      </code>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`inline-flex items-center justify-center px-2 py-1 rounded-full border ${networkBadgeClass(l.network_name)}`}>
                          <NetworkLogo network={l.network_name || "Trafee"} size={14} />
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${l.link_type === "bulk" ? "bg-sky-500/15 text-sky-300" : "bg-emerald-500/15 text-emerald-300"}`}>
                          {l.link_type || "img"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{formatNumber(l.clicks)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <CopyButton text={fullLink(l.slug, l.domain || defaultDomain)} />
                        <button onClick={() => setPreview(l)} className="p-1.5 rounded-lg text-muted hover:text-emerald hover:bg-emerald/10 transition-colors" title="Lihat">
                          <Icon name="eye" className="w-4 h-4" />
                        </button>
                        <button onClick={() => confirmDeleteLink(l)} className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors" title="Hapus">
                          <Icon name="trash" className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && links.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-muted">
                      Belum ada link. Buat link pertama kamu di kolom sebelah kiri.
                    </td>
                  </tr>
                )}
                {loading && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-muted">Memuat...</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {ogPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOgPrompt(false)} />
          <div className="relative w-full max-w-md bg-surface border border-line rounded-2xl p-6 animate-toast-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">OG Meta Belum Diisi</h3>
              <button onClick={() => setOgPrompt(false)} className="text-muted hover:text-foreground" aria-label="Tutup">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-3.5 py-3 text-sm text-amber-300 mb-5">
              Mohon isi terlebih dahulu kolom <span className="font-semibold">OG Title</span>, <span className="font-semibold">OG Description</span>, dan <span className="font-semibold">OG Image URL</span> sebelum membuat link. Link tidak dibuat sampai semua field OG terisi.
            </div>
            <button onClick={() => setOgPrompt(false)} className="w-full py-2.5 rounded-lg bg-emerald text-navy text-sm font-bold hover:bg-emerald-dim transition-colors">
              Mengerti
            </button>
          </div>
        </div>
      )}

      {deleteOneTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDeleteOneTarget(null)} />
          <div className="relative w-full max-w-md bg-surface border border-line rounded-2xl p-6 animate-toast-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Hapus Link</h3>
              <button onClick={() => setDeleteOneTarget(null)} className="text-muted hover:text-foreground" aria-label="Tutup">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3.5 py-3 text-sm text-red-300 mb-5">
              Kamu akan menghapus link <span className="font-mono font-semibold text-red-200">/{deleteOneTarget.slug}</span>. Tindakan ini tidak bisa dibatalkan. Yakin mau lanjut?
            </div>
            <div className="flex gap-2">
              <button onClick={() => setDeleteOneTarget(null)} className="flex-1 py-2.5 rounded-lg border border-line text-sm font-semibold text-muted hover:text-foreground transition-colors">
                Batal
              </button>
              <button onClick={deleteLink} disabled={busy} className="flex-1 py-2.5 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors disabled:opacity-60">
                {busy ? "Menghapus..." : "Hapus Link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteAllPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setDeleteAllPrompt(false)} />
          <div className="relative w-full max-w-md bg-surface border border-line rounded-2xl p-6 animate-toast-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Hapus Semua Link</h3>
              <button onClick={() => setDeleteAllPrompt(false)} className="text-muted hover:text-foreground" aria-label="Tutup">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-3.5 py-3 text-sm text-red-300 mb-5">
              Kamu akan menghapus <span className="font-bold">{links.length}</span> link sekaligus. Tindakan ini tidak bisa dibatalkan. Yakin mau lanjut?
            </div>
            <div className="flex gap-2">
              <button onClick={() => setDeleteAllPrompt(false)} className="flex-1 py-2.5 rounded-lg border border-line text-sm font-semibold text-muted hover:text-foreground transition-colors">
                Batal
              </button>
              <button onClick={deleteAll} disabled={busy} className="flex-1 py-2.5 rounded-lg bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-colors disabled:opacity-60">
                {busy ? "Menghapus..." : "Hapus Semua"}
              </button>
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setPreview(null)} />
          <div className="relative w-full max-w-md bg-surface border border-line rounded-2xl p-6 animate-toast-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg">Link Siap Dipakai</h3>
              <button onClick={() => setPreview(null)} className="text-muted hover:text-foreground" aria-label="Tutup">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-navy border border-emerald/30 rounded-lg p-4 space-y-2.5">
              <Row label="Nama" value={preview.link_name} />
              <Row label="Sub ID" value={preview.sub_id} mono />
              <Row label="Network" value={preview.network_name || "Trafee"} />
              <Row label="Mode Redirect" value={preview.redirect_mode === "spinner" ? "Spinner 3 detik" : preview.redirect_mode === "live" ? "Live Stream" : "Langsung redirect"} />
              {(preview.redirect_mode === "spinner" || preview.redirect_mode === "live") && (
                <Row label="Video Redirect" value={videoLabel(preview.video_url)} />
              )}
              <div>
                <div className="text-xs text-muted mb-1">Link</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs text-emerald break-all">{fullLink(preview.slug, preview.domain || defaultDomain)}</code>
                  <CopyButton text={fullLink(preview.slug, preview.domain || defaultDomain)} />
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setPreview(null)} className="flex-1 py-2.5 rounded-lg bg-emerald text-navy text-sm font-bold hover:bg-emerald-dim transition-colors">
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "w-full bg-navy border border-line rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald/60 focus:ring-2 focus:ring-emerald/20";

function NetworkField({ value, onChange, imiAvailable }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wide">Network</label>
      <div className="flex rounded-lg border border-line overflow-hidden">
        {NETWORKS.map((network) => {
          const disabled = network.key === "iMonetizeIt" && !imiAvailable;
          return (
            <button
              key={network.key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(network.key)}
              title={disabled ? "Admin belum membuatkan smartlink iMonetizeIt untuk akun ini" : undefined}
              className={`flex-1 py-2 px-2 text-[11px] font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                value === network.key ? "bg-emerald text-navy" : "bg-surface-2 text-muted hover:text-foreground"
              }`}
            >
              {network.label}
            </button>
          );
        })}
      </div>
      {!imiAvailable && (
        <p className="text-[11px] text-muted mt-1.5">
          Pilihan iMonetizeIt aktif setelah admin membuat smartlink untuk Sub ID kamu.
        </p>
      )}
    </div>
  );
}

function RedirectModeField({ value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wide">Mode Redirect</label>
      <div className="flex rounded-lg border border-line overflow-hidden">
        <button
          type="button"
          onClick={() => onChange("direct")}
          className={`flex-1 py-2 px-2 text-[11px] font-bold transition-colors ${value === "direct" ? "bg-emerald text-navy" : "bg-surface-2 text-muted hover:text-foreground"}`}
        >
          Langsung
        </button>
        <button
          type="button"
          onClick={() => onChange("spinner")}
          className={`flex-1 py-2 px-2 text-[11px] font-bold transition-colors ${value === "spinner" ? "bg-emerald text-navy" : "bg-surface-2 text-muted hover:text-foreground"}`}
        >
          Spinner
        </button>
        <button
          type="button"
          onClick={() => onChange("live")}
          className={`flex-1 py-2 px-2 text-[11px] font-bold transition-colors ${value === "live" ? "bg-emerald text-navy" : "bg-surface-2 text-muted hover:text-foreground"}`}
        >
          Live Stream
        </button>
      </div>
      {value === "spinner" && (
        <p className="text-[11px] text-amber-300 mt-1.5">
          Aman diposting di FB, IG, Threads &amp; aplikasi lain — video BG + &quot;Mencari pasangan&quot; + kota dari IP visitor. Multi bahasa otomatis.
        </p>
      )}
      {value === "live" && (
        <p className="text-[11px] text-sky-300 mt-1.5">
          Link akan menampilkan halaman live stream sebelum redirect ke smartlink. Cocok untuk CPL &amp; CPA offer.
        </p>
      )}
    </div>
  );
}

function videoLabel(url) {
  const preset = VIDEO_PRESETS.find((p) => p.url === url);
  if (preset) return preset.label;
  if (url) return "Custom";
  return "Video 6 (default)";
}

function VideoPicker({ value, onChange }) {
  const [customMode, setCustomMode] = useState(() => !VIDEO_PRESETS.some((p) => p.url === value));

  return (
    <div>
      <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wide">Video Redirect</label>
      <div className="grid grid-cols-3 gap-2">
        {VIDEO_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => {
              setCustomMode(false);
              onChange(p.url);
            }}
            title={`Pakai ${p.label}`}
            className={`rounded-lg border overflow-hidden transition-colors ${
              !customMode && value === p.url ? "border-emerald ring-2 ring-emerald/20" : "border-line hover:border-emerald/40"
            }`}
          >
            <video
              src={p.url}
              muted
              loop
              playsInline
              preload="metadata"
              className="w-full h-16 object-cover bg-navy pointer-events-none"
              aria-hidden="true"
            />
            <span className="block py-1.5 text-[11px] font-bold bg-surface-2">{p.label}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setCustomMode(true)}
        className={`mt-2 w-full py-2 px-2 rounded-lg border text-[11px] font-bold transition-colors ${
          customMode ? "border-emerald text-emerald bg-emerald/10" : "border-line text-muted hover:text-foreground"
        }`}
      >
        Custom URL
      </button>
      {customMode && (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://...video.mp4 atau /direck/5.mp4"
          className={`${inputCls} mt-2`}
        />
      )}
      <p className="text-[11px] text-muted/70 mt-1.5">
        Dipakai di halaman spinner &amp; live. Kosong = Video 6 (default).
      </p>
    </div>
  );
}

function OgPreview({ title, description, image, domain, slug }) {
  const [failedImage, setFailedImage] = useState("");
  const safeTitle = String(title || "").trim();
  const safeDescription = String(description || "").trim();
  const safeImage = String(image || "").trim();
  const showImage = safeImage && failedImage !== safeImage;
  const cleanDomain = String(domain || "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "");
  const safeSlug = String(slug || "").trim();

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="block text-xs font-semibold text-muted uppercase tracking-wide">Preview OG</label>
        <span className="text-[10px] text-muted/70">tampilan saat link dibagikan</span>
      </div>
      <div className="rounded-xl border border-line bg-surface-2 overflow-hidden">
        <div className="aspect-[1.91/1] bg-navy relative overflow-hidden">
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={safeImage}
              alt="Preview OG"
              className="w-full h-full object-cover"
              onError={() => setFailedImage(safeImage)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted/60">
              <Icon name="eye" className="w-6 h-6" />
              <span className="text-[10px] px-3 text-center">
                {safeImage ? "Gambar gagal dimuat — cek URL" : "OG Image belum diisi"}
              </span>
            </div>
          )}
        </div>
        <div className="px-3.5 py-3 space-y-1">
          <div className="text-[10px] text-muted/70 truncate">
            <span className="uppercase tracking-wide">{cleanDomain || "domain"}</span>
            {safeSlug ? <span>/{safeSlug}</span> : null}
          </div>
          <div className={`text-sm font-bold leading-snug line-clamp-2 ${safeTitle ? "text-foreground" : "text-muted/60 italic font-normal"}`}>
            {safeTitle || "Judul preview belum diisi"}
          </div>
          <div className={`text-xs leading-snug line-clamp-2 ${safeDescription ? "text-muted" : "text-muted/50 italic"}`}>
            {safeDescription || "Deskripsi preview belum diisi"}
          </div>
        </div>
      </div>
      {!safeTitle && !safeDescription && !safeImage && (
        <p className="text-[11px] text-amber-300 mt-1.5">
          Isi OG Title, OG Description, dan OG Image URL agar preview tampil.
        </p>
      )}
    </div>
  );
}

function Field({ label, children, right }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="block text-xs font-semibold text-muted uppercase tracking-wide">{label}</label>
        {right}
      </div>
      {children}
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs text-muted">{label}</span>
      <span className={`text-sm font-bold ${mono ? "font-mono text-emerald" : ""}`}>{value}</span>
    </div>
  );
}

function SubdomainToggle({ id, checked, onChange, onRandomize, prefix, domain, label }) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm mb-1.5 cursor-pointer">
        <input type="checkbox" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-emerald" />
        Subdomain acak <span className="text-muted">(nama cewek eropa + kode)</span>
      </label>
      {checked && (
        <div className="bg-navy border border-line rounded-lg px-3.5 py-2.5 space-y-1">
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs text-emerald break-all">
              https://{prefix || "..."}.{domain}/slug
            </code>
            <button
              type="button"
              onClick={onRandomize}
              className="shrink-0 text-xs font-semibold text-muted hover:text-emerald transition-colors"
            >
              Acak
            </button>
          </div>
          <p className="text-[11px] text-muted/70">
            {label === "Bulk"
              ? "Contoh di atas — tiap link mendapat subdomain berbeda otomatis."
              : "Subdomain acak dipakai untuk link ini."}
          </p>
        </div>
      )}
    </div>
  );
}

function DomainSelect({ value, onChange, domains }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-navy border border-line rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald/60 focus:ring-2 focus:ring-emerald/20"
    >
      {domains.map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  );
}
