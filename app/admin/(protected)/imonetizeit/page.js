"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import Badge from "@/components/Badge";
import CopyButton from "@/components/CopyButton";
import { Icon } from "@/components/icons";
import { pushToast } from "@/components/ToastStack";
import { ImiEarningChart } from "@/components/imi-charts";
import { formatCurrency, formatNumber } from "@/lib/mock-data";

const inputCls =
  "w-full bg-navy border border-line rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted/60 focus:outline-none focus:border-emerald/60 focus:ring-2 focus:ring-emerald/20";

const isoDay = (date) => date.toISOString().slice(0, 10);
const todayISO = () => isoDay(new Date());
const daysAgoISO = (days) => isoDay(new Date(Date.now() - days * 86400000));

const EMPTY_FORM = {
  panel_id: "",
  name: "",
  url: "",
  vertical_id: "",
  subvertical_id: "",
  domain_id: "",
  source_id: "",
  token1: "",
  token2: "",
  click_id: "",
  postback_url: "",
  push: false,
  direct_traffic: false,
};

function apiError(data, fallback) {
  const err = new Error(data?.error || fallback);
  err.detail = data?.detail || "";
  err.url = data?.url || "";
  return err;
}

export default function ImonetizeitPage() {
  const [tab, setTab] = useState("smartlink");

  const [configured, setConfigured] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);

  const [verticals, setVerticals] = useState([]);
  const [subverticals, setSubverticals] = useState([]);
  const [domains, setDomains] = useState([]);
  const [sources, setSources] = useState([]);
  const [postbackTemplate, setPostbackTemplate] = useState("");

  const [panels, setPanels] = useState([]);
  const [smartlinks, setSmartlinks] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mode, setMode] = useState("manual");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editBusy, setEditBusy] = useState(false);
  const [errorDetail, setErrorDetail] = useState(null);

  const selectedPanel = useMemo(
    () => panels.find((p) => p.id === form.panel_id) || null,
    [panels, form.panel_id]
  );

  const applyOptions = useCallback((data) => {
    setConfigured(data.configured !== false);
    setVerticals(data.verticals || []);
    setSubverticals(data.subverticals || []);
    setDomains(data.domains || []);
    setSources(data.sources || []);
    if (data.postback_template) setPostbackTemplate(data.postback_template);
  }, []);

  const fetchOptions = useCallback(async (verticalId = "", subverticalId = "") => {
    const params = new URLSearchParams();
    if (verticalId) params.set("vertical_id", verticalId);
    if (subverticalId) params.set("subvertical_id", subverticalId);
    const res = await fetch(`/api/admin/imonetizeit/options?${params}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Gagal memuat opsi iMonetizeIt.");
    return data;
  }, []);

  const fetchSmartlinks = useCallback(async () => {
    const res = await fetch("/api/admin/imonetizeit/smartlinks");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Gagal memuat smartlink.");
    return data.smartlinks || [];
  }, []);

  const loadOptions = useCallback(
    async (verticalId = "", subverticalId = "") => {
      setOptionsLoading(true);
      try {
        applyOptions(await fetchOptions(verticalId, subverticalId));
      } catch (err) {
        pushToast({ title: "Gagal memuat opsi", body: err.message, tone: "red" });
      } finally {
        setOptionsLoading(false);
      }
    },
    [applyOptions, fetchOptions]
  );

  const loadSmartlinks = useCallback(async () => {
    setListLoading(true);
    try {
      setSmartlinks(await fetchSmartlinks());
    } catch (err) {
      pushToast({ title: "Gagal memuat smartlink", body: err.message, tone: "red" });
    } finally {
      setListLoading(false);
    }
  }, [fetchSmartlinks]);

  useEffect(() => {
    let active = true;

    fetchOptions()
      .then((data) => {
        if (active) applyOptions(data);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Gagal memuat opsi", body: err.message, tone: "red" });
      })
      .finally(() => {
        if (active) setOptionsLoading(false);
      });

    fetchSmartlinks()
      .then((list) => {
        if (active) setSmartlinks(list);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Gagal memuat smartlink", body: err.message, tone: "red" });
      })
      .finally(() => {
        if (active) setListLoading(false);
      });

    fetch("/api/admin/panels")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Gagal memuat member."))))
      .then((d) => active && setPanels(d.panels || []))
      .catch((e) => active && pushToast({ title: "Gagal memuat member", body: e.message, tone: "red" }));

    return () => {
      active = false;
    };
  }, [applyOptions, fetchOptions, fetchSmartlinks]);

  const changeVertical = async (value) => {
    setForm((f) => ({ ...f, vertical_id: value, subvertical_id: "", domain_id: "" }));
    setSubverticals([]);
    setDomains([]);
    if (value) await loadOptions(value, "");
  };

  const changeSubvertical = async (value) => {
    setForm((f) => ({ ...f, subvertical_id: value, domain_id: "" }));
    setDomains([]);
    if (form.vertical_id) await loadOptions(form.vertical_id, value);
  };

  const changePanel = (panelId) => {
    const panel = panels.find((p) => p.id === panelId);
    setForm((f) => ({
      ...f,
      panel_id: panelId,
      token1: panel ? panel.sub_id : f.token1,
      name: panel && !f.name.trim() ? panel.sub_id : f.name,
    }));
  };

  const changeManualUrl = (value) => {
    setForm((f) => {
      const next = { ...f, url: value };
      if (!f.click_id) {
        try {
          const parsed = new URL(value.trim());
          const detected = parsed.searchParams.get("click_id") || parsed.searchParams.get("clickid") || "";
          if (detected) next.click_id = detected;
        } catch {
          // URL belum lengkap; biarkan click_id apa adanya.
        }
      }
      return next;
    });
  };

  const createSmartlink = async (e) => {
    e.preventDefault();

    if (mode === "manual") {
      if (!form.url.trim()) {
        pushToast({ title: "URL smartlink belum diisi", body: "Paste URL dari dashboard iMonetizeIt.", tone: "red" });
        return;
      }
    } else {
      if (!form.vertical_id) {
        pushToast({ title: "Vertical belum dipilih", tone: "red" });
        return;
      }
      if (!form.domain_id) {
        pushToast({ title: "Domain belum dipilih", tone: "red" });
        return;
      }
      if (!form.source_id) {
        pushToast({ title: "Source belum dipilih", tone: "red" });
        return;
      }
    }

    setBusy(true);
    try {
      const payload =
        mode === "manual"
          ? {
              mode: "manual",
              url: form.url,
              panel_id: form.panel_id,
              name: form.name,
              token1: form.token1,
              token2: form.token2,
              click_id: form.click_id,
              postback_url: form.postback_url,
            }
          : {
              ...form,
              mode: "api",
              vertical_id: Number(form.vertical_id),
              subvertical_id: Number(form.subvertical_id) || 0,
              source_id: Number(form.source_id),
              flags: { push: form.push, direct_traffic: form.direct_traffic },
            };

      const res = await fetch("/api/admin/imonetizeit/smartlinks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw apiError(data, mode === "manual" ? "Gagal menyimpan smartlink." : "Gagal membuat smartlink.");
      setResult(data);
      setSmartlinks((prev) => [
        data.smartlink,
        ...prev.map((x) =>
          x.panel_id && data.smartlink?.panel_id && x.panel_id === data.smartlink.panel_id
            ? { ...x, panel_id: null, sub_id: null }
            : x
        ),
      ]);
      setForm((f) => ({
        ...f,
        url: "",
        name: "",
        token2: "",
        click_id: "",
        postback_url: "",
        push: false,
        direct_traffic: false,
      }));
      pushToast({
        title: mode === "manual" ? "Smartlink tersimpan" : "Smartlink berhasil dibuat",
        body: data.url,
      });
    } catch (err) {
      if (err.detail) {
        setErrorDetail({ title: "Gagal membuat smartlink", message: err.message, detail: err.detail, url: err.url });
      }
      pushToast({ title: "Gagal membuat smartlink", body: err.message, tone: "red" });
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (smartlink) => {
    setEditing({
      id: smartlink.id,
      name: smartlink.name,
      url: smartlink.url,
      click_id: smartlink.click_id || "",
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setEditBusy(true);
    try {
      const res = await fetch("/api/admin/imonetizeit/smartlinks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editing.id, url: editing.url, click_id: editing.click_id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw apiError(data, "Gagal menyimpan perubahan smartlink.");
      setSmartlinks((prev) =>
        prev.map((x) => (x.id === editing.id ? { ...x, ...(data.smartlink || {}), url: editing.url } : x))
      );
      setEditing(null);
      pushToast({
        title: "Smartlink diperbarui",
        body: data.warning || "URL & Click ID tersimpan.",
        tone: data.warning ? "amber" : "emerald",
      });
    } catch (err) {
      pushToast({ title: "Gagal menyimpan", body: err.message, tone: "red" });
      if (err.detail) setErrorDetail({ title: "Gagal menyimpan smartlink", message: err.message, detail: err.detail });
    } finally {
      setEditBusy(false);
    }
  };

  const deleteSmartlink = async (smartlink) => {
    if (typeof window !== "undefined" && !window.confirm(`Hapus catatan smartlink "${smartlink.name}"? Smartlink di iMonetizeIt tidak ikut terhapus.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/imonetizeit/smartlinks?id=${encodeURIComponent(smartlink.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal menghapus.");
      setSmartlinks((prev) => prev.filter((x) => x.id !== smartlink.id));
      pushToast({ title: "Catatan smartlink dihapus", tone: "red" });
    } catch (err) {
      pushToast({ title: "Gagal menghapus", body: err.message, tone: "red" });
    }
  };

  const assignSmartlink = async (smartlink, panelId) => {
    try {
      const res = await fetch("/api/admin/imonetizeit/smartlinks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: smartlink.id, panel_id: panelId || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Gagal memasang smartlink.");
      setSmartlinks((prev) =>
        prev.map((x) => {
          if (x.id === smartlink.id) {
            return { ...x, ...(data.smartlink || {}), panel_id: data.panel_id, sub_id: data.sub_id };
          }
          // Satu member hanya boleh terpasang ke satu smartlink.
          if (data.panel_id && x.panel_id === data.panel_id) {
            return { ...x, panel_id: null, sub_id: null };
          }
          return x;
        })
      );
      pushToast({
        title: data.sub_id ? "Smartlink dipasang ke member" : "Smartlink dilepas dari member",
        body: data.sub_id || undefined,
      });
    } catch (err) {
      pushToast({ title: "Gagal memasang", body: err.message, tone: "red" });
    }
  };

  return (
    <div>
      <PageHeader
        title="Smartlink iMonetizeIt"
        desc="Buat & kelola smartlink lewat API iMonetizeIt, lalu pantau statistiknya."
        actions={
          <div className="flex rounded-lg border border-line overflow-hidden">
            <button
              onClick={() => setTab("smartlink")}
              className={`px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === "smartlink" ? "bg-emerald text-navy" : "bg-surface text-muted hover:text-foreground"
              }`}
            >
              Smartlink
            </button>
            <button
              onClick={() => setTab("stats")}
              className={`px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === "stats" ? "bg-emerald text-navy" : "bg-surface text-muted hover:text-foreground"
              }`}
            >
              Statistik
            </button>
          </div>
        }
      />

      {!configured && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 mb-6 text-sm text-amber-300 flex items-start gap-3">
          <Icon name="key" className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">API iMonetizeIt belum dikonfigurasi</div>
            <div className="text-xs mt-0.5 text-amber-200/80">
              Isi <code>IMONETIZEIT_CLIENT_ID</code> dan <code>IMONETIZEIT_API_KEY</code> di environment
              (lokal: <code>.env.local</code>, produksi: <code>wrangler secret put</code>), lalu restart server.
            </div>
          </div>
        </div>
      )}

      {tab === "smartlink" ? (
        <div className="grid xl:grid-cols-5 gap-4">
          <form onSubmit={createSmartlink} className="xl:col-span-2 bg-surface border border-line rounded-xl p-5 space-y-4 h-fit">
            <div>
              <h2 className="font-bold">{mode === "manual" ? "Pakai Smartlink yang Sudah Ada" : "Buat Smartlink Baru"}</h2>
              <p className="text-xs text-muted mt-0.5">
                {mode === "manual"
                  ? "Paste URL smartlink dari dashboard iMonetizeIt, lalu pasang ke member."
                  : "Token1 otomatis memakai Sub ID member yang dipilih."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-navy border border-line">
              <button
                type="button"
                onClick={() => setMode("manual")}
                className={`px-3 py-2 rounded-md text-xs font-bold transition-colors ${
                  mode === "manual" ? "bg-emerald text-navy" : "text-muted hover:text-foreground"
                }`}
              >
                Paste URL
              </button>
              <button
                type="button"
                onClick={() => setMode("api")}
                className={`px-3 py-2 rounded-md text-xs font-bold transition-colors ${
                  mode === "api" ? "bg-emerald text-navy" : "text-muted hover:text-foreground"
                }`}
              >
                Buat via API
              </button>
            </div>

            <Field label="Sub ID Member (opsional)">
              <select value={form.panel_id} onChange={(e) => changePanel(e.target.value)} className={inputCls}>
                <option value="">— Tanpa member —</option>
                {panels.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sub_id} {p.is_active ? "" : "(nonaktif)"}
                  </option>
                ))}
              </select>
              {selectedPanel && (
                <p className="text-[11px] text-muted mt-1">
                  URL iMonetizeIt akan otomatis dipasang ke panel{" "}
                  <span className="font-mono text-emerald">{selectedPanel.sub_id}</span>.
                </p>
              )}
            </Field>

            {mode === "manual" ? (
              <>
                <Field label="URL Smartlink (paste)">
                  <textarea
                    value={form.url}
                    onChange={(e) => changeManualUrl(e.target.value)}
                    placeholder="https://smartlink-imonetizeit.com/..."
                    className={`${inputCls} resize-none font-mono text-xs`}
                    rows={3}
                  />
                  <p className="text-[11px] text-muted mt-1">
                    Salin URL smartlink yang sudah dibuat di dashboard iMonetizeIt. Tidak memanggil API, jadi tetap
                    bisa dipakai walau pembuatan via API gagal.
                  </p>
                </Field>

                <Field label="Nama Smartlink (opsional)">
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={selectedPanel ? selectedPanel.sub_id : "otomatis dari URL"}
                    className={inputCls}
                  />
                </Field>

                <Field label="Click ID (opsional)">
                  <input
                    value={form.click_id}
                    onChange={(e) => setForm({ ...form, click_id: e.target.value })}
                    placeholder="otomatis dari URL ?click_id="
                    className={inputCls}
                  />
                  <p className="text-[11px] text-muted mt-1">
                    Disimpan untuk atribusi & diteruskan ke postback lewat placeholder{" "}
                    <code>&lt;click_id&gt;</code>.
                  </p>
                </Field>
              </>
            ) : (
              <>
                <Field label="Nama Smartlink">
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={selectedPanel ? selectedPanel.sub_id : "misal: imi_emma-k7x2"}
                    className={inputCls}
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Vertical">
                    <select
                      value={form.vertical_id}
                      onChange={(e) => changeVertical(e.target.value)}
                      disabled={!configured}
                      className={inputCls}
                    >
                      <option value="">{optionsLoading ? "Memuat..." : "Pilih vertical"}</option>
                      {verticals.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Subvertical">
                    <select
                      value={form.subvertical_id}
                      onChange={(e) => changeSubvertical(e.target.value)}
                      disabled={!form.vertical_id || !subverticals.length}
                      className={inputCls}
                    >
                      <option value="">— Tidak ada —</option>
                      {subverticals.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field label="Domain">
                  <select
                    value={form.domain_id}
                    onChange={(e) => setForm({ ...form, domain_id: e.target.value })}
                    disabled={!domains.length}
                    className={inputCls}
                  >
                    <option value="">
                      {domains.length
                        ? "Pilih domain"
                        : !form.vertical_id
                          ? "Pilih vertical dulu"
                          : subverticals.length
                            ? "Pilih subvertical dulu"
                            : "Domain tidak tersedia"}
                    </option>
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.url || d.name || d.id}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Source">
                  <select
                    value={form.source_id}
                    onChange={(e) => setForm({ ...form, source_id: e.target.value })}
                    disabled={!sources.length}
                    className={inputCls}
                  >
                    <option value="">{sources.length ? "Pilih source" : "Memuat source..."}</option>
                    {sources.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Token 1 (Sub ID)">
                    <input
                      value={form.token1}
                      onChange={(e) => setForm({ ...form, token1: e.target.value })}
                      placeholder="sub_id member"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Token 2 (opsional)">
                    <input
                      value={form.token2}
                      onChange={(e) => setForm({ ...form, token2: e.target.value })}
                      placeholder="catatan internal"
                      className={inputCls}
                    />
                  </Field>
                </div>

                <Field label="Click ID (opsional)">
                  <input
                    value={form.click_id}
                    onChange={(e) => setForm({ ...form, click_id: e.target.value })}
                    placeholder="misal: fb_emma-k7x2"
                    className={inputCls}
                  />
                  <p className="text-[11px] text-muted mt-1">
                    Dikirim ke iMonetizeIt saat membuat smartlink dan diteruskan ke postback lewat placeholder{" "}
                    <code>&lt;click_id&gt;</code>.
                  </p>
                </Field>

                <Field label="Postback URL">
                  <textarea
                    value={form.postback_url}
                    onChange={(e) => setForm({ ...form, postback_url: e.target.value })}
                    placeholder={postbackTemplate || "https://domain-kamu.com/api/postback?..."}
                    className={`${inputCls} resize-none font-mono text-xs`}
                    rows={3}
                  />
                  <div className="flex items-center justify-between gap-2 mt-1.5">
                    <p className="text-[11px] text-muted">
                      Kosongkan untuk memakai URL default (network=iMonetizeIt).
                    </p>
                    {postbackTemplate && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, postback_url: postbackTemplate })}
                        className="text-[11px] font-semibold text-emerald hover:underline shrink-0"
                      >
                        Pakai default
                      </button>
                    )}
                  </div>
                </Field>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={form.direct_traffic}
                      onChange={(e) => setForm({ ...form, direct_traffic: e.target.checked })}
                      className="accent-emerald"
                    />
                    Direct traffic
                  </label>
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={form.push}
                      onChange={(e) => setForm({ ...form, push: e.target.checked })}
                      className="accent-emerald"
                    />
                    Push
                  </label>
                </div>
              </>
            )}

            {mode === "manual" && (
              <div className="bg-navy border border-line rounded-lg p-3">
                <div className="text-[11px] font-semibold text-muted uppercase tracking-wide mb-1">
                  Postback URL (atur di dashboard iMonetizeIt)
                </div>
                <code className="block text-[11px] text-sky-300 break-all">
                  {postbackTemplate || "Konfigurasi POSTBACK_TOKEN / IMONETIZEIT_POSTBACK_BASE dulu."}
                </code>
                {postbackTemplate && (
                  <div className="mt-2">
                    <CopyButton text={postbackTemplate} />
                  </div>
                )}
                <p className="text-[11px] text-muted mt-2">
                  Template sudah berisi network=iMonetizeIt dan placeholder <code>&lt;click_id&gt;</code>.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || (mode === "api" && !configured)}
              className="w-full py-2.5 rounded-lg bg-emerald text-navy text-sm font-bold hover:bg-emerald-dim transition-colors disabled:opacity-60"
            >
              {busy
                ? "Menyimpan..."
                : mode === "manual"
                  ? "Simpan Smartlink"
                  : "Buat Smartlink"}
            </button>
          </form>

          <div className="xl:col-span-3 bg-surface border border-line rounded-xl overflow-hidden h-fit">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="font-bold">Smartlink Tersimpan</h2>
                <p className="text-xs text-muted mt-0.5">Riwayat smartlink yang dibuat dari panel ini.</p>
              </div>
              <span className="text-xs text-muted">{listLoading ? "Memuat..." : `${smartlinks.length} smartlink`}</span>
            </div>
            <div className="cpa-table-wrap">
              <table className="w-full text-sm cpa-table">
                <thead>
                  <tr className="text-left text-xs text-muted uppercase tracking-wide border-b border-line">
                    <th className="px-5 py-3 font-semibold">Nama</th>
                    <th className="px-5 py-3 font-semibold">URL</th>
                    <th className="px-5 py-3 font-semibold">Dibuat</th>
                    <th className="px-5 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {smartlinks.map((sl) => (
                    <tr key={sl.id} className="border-b border-line/50 last:border-0 hover:bg-surface-2/50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">{sl.name}</span>
                          <Badge tone={sl.source === "manual" ? "violet" : "sky"}>
                            {sl.source === "manual" ? "Manual" : "API"}
                          </Badge>
                        </div>
                        {sl.sub_id ? (
                          <div className="font-mono text-[11px] text-emerald">{sl.sub_id}</div>
                        ) : (
                          <div className="text-[11px] text-muted">Belum dipasang ke member</div>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <code className="block max-w-[280px] truncate text-xs text-sky-300" title={sl.url}>
                          {sl.url}
                        </code>
                        {sl.click_id ? (
                          <div className="text-[11px] text-muted mt-1">
                            Click ID: <span className="font-mono text-violet-300">{sl.click_id}</span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-muted/70 mt-1">Tanpa Click ID</div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-muted whitespace-nowrap">
                        {new Date(sl.created_at).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <select
                            value={sl.panel_id || ""}
                            onChange={(e) => assignSmartlink(sl, e.target.value)}
                            className="bg-navy border border-line rounded-md px-2 py-1.5 text-[11px] font-semibold text-muted max-w-[130px]"
                            title="Pasang ke member"
                          >
                            <option value="">Pasang ke...</option>
                            {panels.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.sub_id}
                              </option>
                            ))}
                          </select>
                          <CopyButton text={sl.url} />
                          <button
                            onClick={() => openEdit(sl)}
                            className="p-1.5 rounded-lg text-muted hover:text-emerald hover:bg-emerald/10 transition-colors"
                            title="Ubah URL / Click ID"
                          >
                            <Icon name="edit" className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteSmartlink(sl)}
                            className="p-1.5 rounded-lg text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            title="Hapus catatan"
                          >
                            <Icon name="trash" className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!listLoading && smartlinks.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-muted">
                        Belum ada smartlink. Buat yang pertama di form sebelah kiri.
                      </td>
                    </tr>
                  )}
                  {listLoading && (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-muted">
                        Memuat smartlink...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <StatsTab configured={configured} />
      )}

      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setResult(null)} />
          <div className="relative w-full max-w-lg bg-surface border border-line rounded-2xl p-6 animate-toast-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">
                {result.mode === "manual" ? "Smartlink Tersimpan" : "Smartlink Berhasil Dibuat"}
              </h3>
              <button onClick={() => setResult(null)} className="text-muted hover:text-foreground" aria-label="Tutup">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="bg-navy border border-line rounded-lg p-3">
                <div className="text-[11px] uppercase tracking-wide text-muted mb-1">URL Smartlink</div>
                <code className="block text-xs text-sky-300 break-all">{result.url}</code>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <CopyButton text={result.url} />
                  {result.imi_id ? (
                    <Badge tone="sky">ID: {result.imi_id}</Badge>
                  ) : (
                    <Badge tone="violet">Manual</Badge>
                  )}
                  {result.smartlink?.click_id && (
                    <Badge tone="violet">Click ID: {result.smartlink.click_id}</Badge>
                  )}
                </div>
              </div>
              {result.smartlink?.sub_id && (
                <p className="text-xs text-muted">
                  Otomatis dipasang ke member{" "}
                  <span className="font-mono text-emerald">{result.smartlink.sub_id}</span>. Member sekarang bisa
                  memilih network iMonetizeIt saat generate link.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => {
              if (!editBusy) setEditing(null);
            }}
          />
          <form
            onSubmit={saveEdit}
            className="relative w-full max-w-lg bg-surface border border-line rounded-2xl p-6 animate-toast-in space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Ubah Smartlink</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-muted hover:text-foreground"
                aria-label="Tutup"
                disabled={editBusy}
              >
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-muted">
              <span className="font-semibold text-foreground">{editing.name}</span> — kalau URL diganti, link
              iMonetizeIt di member yang terpasang ikut diperbarui.
            </p>
            <Field label="URL Smartlink">
              <textarea
                value={editing.url}
                onChange={(e) => setEditing((cur) => ({ ...cur, url: e.target.value }))}
                className={`${inputCls} resize-none font-mono text-xs`}
                rows={3}
              />
            </Field>
            <Field label="Click ID">
              <input
                value={editing.click_id}
                onChange={(e) => setEditing((cur) => ({ ...cur, click_id: e.target.value }))}
                placeholder="opsional"
                className={inputCls}
              />
            </Field>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={editBusy}
                className="px-4 py-2 rounded-lg border border-line text-sm font-semibold text-muted hover:text-foreground"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={editBusy}
                className="px-4 py-2 rounded-lg bg-emerald text-navy text-sm font-bold hover:bg-emerald-dim disabled:opacity-60"
              >
                {editBusy ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {errorDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setErrorDetail(null)} />
          <div className="relative w-full max-w-lg bg-surface border border-line rounded-2xl p-6 animate-toast-in">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-lg text-red-300">{errorDetail.title || "Terjadi Kesalahan"}</h3>
              <button onClick={() => setErrorDetail(null)} className="text-muted hover:text-foreground" aria-label="Tutup">
                <Icon name="x" className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-foreground break-words">{errorDetail.message}</p>
            {errorDetail.detail && (
              <div className="mt-3 bg-navy border border-line rounded-lg p-3 max-h-64 overflow-auto">
                <div className="text-[11px] uppercase tracking-wide text-muted mb-1">Detail dari iMonetizeIt</div>
                <pre className="text-[11px] text-amber-200 whitespace-pre-wrap break-all">
                  {errorDetail.detail}
                </pre>
                <div className="mt-2">
                  <CopyButton text={errorDetail.detail} />
                </div>
              </div>
            )}
            {errorDetail.url && (
              <div className="mt-3 text-xs text-muted">
                URL: <span className="font-mono text-sky-300 break-all">{errorDetail.url}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatsTab({ configured }) {
  const [from, setFrom] = useState(daysAgoISO(6));
  const [to, setTo] = useState(todayISO());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchStats = useCallback(async () => {
    const res = await fetch(`/api/admin/imonetizeit/stats?from=${from}&to=${to}`);
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "Gagal memuat statistik.");
    return d;
  }, [from, to]);

  const load = useCallback(async () => {
    if (!configured) return;
    setLoading(true);
    setErrorMsg("");
    try {
      setData(await fetchStats());
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [configured, fetchStats]);

  useEffect(() => {
    if (!configured) return undefined;
    let active = true;

    fetchStats()
      .then((d) => {
        if (!active) return;
        setData(d);
        setErrorMsg("");
      })
      .catch((err) => {
        if (active) setErrorMsg(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const id = setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) load();
    }, 60000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [configured, fetchStats, load]);

  const applyPreset = (days) => {
    setFrom(days === 0 ? todayISO() : daysAgoISO(days - 1));
    setTo(todayISO());
  };

  const totals = data?.totals || { clicks: 0, leads: 0, payouts: 0, cr: 0 };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {[
          { days: 0, label: "Today" },
          { days: 7, label: "7 Hari" },
          { days: 30, label: "30 Hari" },
        ].map((preset) => (
          <button
            key={preset.label}
            onClick={() => applyPreset(preset.days)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              from === (preset.days === 0 ? todayISO() : daysAgoISO(preset.days - 1)) && to === todayISO()
                ? "bg-emerald text-navy border-emerald"
                : "bg-surface text-muted border-line hover:text-foreground"
            }`}
          >
            {preset.label}
          </button>
        ))}
        <div className="flex items-center gap-2 ml-auto">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value || todayISO())} className={inputCls + " w-auto"} />
          <span className="text-xs text-muted">s/d</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value || todayISO())} className={inputCls + " w-auto"} />
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-line text-xs font-semibold text-muted hover:text-emerald hover:border-emerald/40 transition-colors disabled:opacity-60"
          >
            <Icon name="bolt" className="w-3.5 h-3.5" />
            {loading ? "Memuat..." : "Refresh"}
          </button>
        </div>
      </div>

      {!configured ? (
        <div className="bg-surface border border-line rounded-xl px-5 py-10 text-center text-sm text-muted">
          Statistik tersedia setelah API key iMonetizeIt diisi.
        </div>
      ) : errorMsg ? (
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-sm text-red-300">
          {errorMsg}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <StatCard icon="chart" label="Clicks" value={formatNumber(totals.clicks)} tone="sky" />
            <StatCard icon="users" label="Leads" value={formatNumber(totals.leads)} tone="emerald" />
            <StatCard icon="wallet" label="Payout" value={formatCurrency(totals.payouts || 0, "USD")} tone="amber" />
            <StatCard icon="bolt" label="CR" value={`${totals.cr || 0}%`} tone="violet" />
          </div>

          <div className="bg-surface border border-line rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold">Payout & Leads Harian</h2>
                <p className="text-xs text-muted mt-0.5">
                  {from} — {to}
                </p>
              </div>
              <Badge tone="green" dot>Live API</Badge>
            </div>
            <ImiEarningChart data={data?.chart || []} />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <StatsTable title="Per Smartlink" rows={data?.smartlinks || []} labelHeader="Smartlink" />
            <StatsTable title="Per Country" rows={data?.countries || []} labelHeader="Country" />
          </div>
          <div className="mt-4">
            <StatsTable title="Per Token 1" rows={data?.tokens || []} labelHeader="Token 1" />
          </div>
        </>
      )}
    </div>
  );
}

function StatsTable({ title, rows, labelHeader }) {
  return (
    <div className="bg-surface border border-line rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-line">
        <h2 className="font-bold">{title}</h2>
      </div>
      <div className="cpa-table-wrap">
        <table className="w-full text-sm cpa-table">
          <thead>
            <tr className="text-left text-xs text-muted uppercase tracking-wide border-b border-line">
              <th className="px-5 py-3 font-semibold">{labelHeader}</th>
              <th className="px-5 py-3 font-semibold text-right">Clicks</th>
              <th className="px-5 py-3 font-semibold text-right">Leads</th>
              <th className="px-5 py-3 font-semibold text-right">CR</th>
              <th className="px-5 py-3 font-semibold text-right">Payout</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b border-line/50 last:border-0 hover:bg-surface-2/50">
                <td className="px-5 py-2.5 text-xs font-semibold">{row.label}</td>
                <td className="px-5 py-2.5 text-right tabular-nums">{formatNumber(row.clicks)}</td>
                <td className="px-5 py-2.5 text-right tabular-nums">{formatNumber(row.leads)}</td>
                <td className="px-5 py-2.5 text-right tabular-nums">{row.cr}%</td>
                <td className="px-5 py-2.5 text-right font-semibold text-emerald">{formatCurrency(row.payouts, "USD")}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted">
                  Belum ada data pada rentang ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div className="text-[11px] font-semibold text-muted uppercase tracking-wide mb-1.5">{label}</div>
      {children}
    </div>
  );
}
