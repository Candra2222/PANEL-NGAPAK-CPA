"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { formatCurrency, formatNumber } from "@/lib/mock-data";

const AXIS = { fontSize: 11, fill: "#8b949e", stroke: "transparent", tickLine: false, axisLine: false };
const GRID = { stroke: "#30363d", strokeDasharray: "3 3", vertical: false };

function ImiTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-line rounded-lg px-3 py-2 text-xs shadow-xl shadow-black/40">
      <div className="font-bold text-muted mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-muted capitalize">{p.dataKey}:</span>
          <span className="font-semibold">
            {p.dataKey === "earning" ? formatCurrency(p.value, "USD") : formatNumber(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ImiEarningChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 5, right: 5, left: -16, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="day" {...AXIS} interval="preserveStartEnd" minTickGap={28} />
        <YAxis yAxisId="left" {...AXIS} tickFormatter={(v) => `$${v}`} />
        <YAxis yAxisId="right" orientation="right" {...AXIS} />
        <Tooltip content={<ImiTooltip />} />
        <defs>
          <linearGradient id="imiEarning" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="imiLeads" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <Area
          yAxisId="left"
          type="monotone"
          dataKey="earning"
          name="Payout"
          stroke="#10b981"
          fill="url(#imiEarning)"
          strokeWidth={2}
        />
        <Area
          yAxisId="right"
          type="monotone"
          dataKey="leads"
          name="Leads"
          stroke="#38bdf8"
          fill="url(#imiLeads)"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
