import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area,
  LineChart, Line,
  ScatterChart, Scatter,
} from "recharts";
import { useStats } from "../hooks/useStats";
import { useMeta } from "../hooks/useMeta";
import { getFunds } from "../api/client";

// ── constants ─────────────────────────────────────────────────────────────────

const FUND_TYPES = [
  "Private Equity Fund",
  "Venture Capital Fund",
  "Real Estate Fund",
  "Hedge Fund",
  "Liquidity Fund",
  "Securitized Asset Fund",
  "Other Private Fund",
];

const TYPE_COLORS = {
  "Private Equity Fund":  "#7F77DD",
  "Venture Capital Fund": "#1D9E75",
  "Real Estate Fund":     "#BA7517",
  "Hedge Fund":           "#D85A30",
};
const DEFAULT_COLOR = "#888780";
const getColor = (t) => TYPE_COLORS[t] || DEFAULT_COLOR;

// ── formatters ────────────────────────────────────────────────────────────────

const fmtAUM = (n) => {
  if (n == null || n === 0) return "—";
  const v = Number(n);
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(0)}M`;
  return `$${v.toLocaleString()}`;
};

const fmtAxisB = (n) => {
  if (!n) return "";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(0)}B`;
  return `$${(n / 1e6).toFixed(0)}M`;
};

// ── aggregation helpers ───────────────────────────────────────────────────────

const countByType = (funds) => {
  const m = {};
  funds.forEach((f) => { m[f.fund_type || "Unknown"] = (m[f.fund_type || "Unknown"] || 0) + 1; });
  const total = Object.values(m).reduce((s, v) => s + v, 0);
  return Object.entries(m).map(([fund_type, count]) => ({
    fund_type,
    name: fund_type,
    count,
    percentage: total > 0 ? ((count / total) * 100).toFixed(1) : "0.0",
  })).sort((a, b) => b.count - a.count);
};

const groupAumByState = (funds) => {
  const m = {};
  funds.forEach((f) => {
    if (!f.adviser_state) return;
    if (!m[f.adviser_state]) m[f.adviser_state] = { total_aum: 0, fund_count: 0 };
    m[f.adviser_state].total_aum += f.gross_asset_value || 0;
    m[f.adviser_state].fund_count += 1;
  });
  return Object.entries(m)
    .map(([adviser_state, v]) => ({ adviser_state, ...v }))
    .sort((a, b) => b.total_aum - a.total_aum)
    .slice(0, 15);
};

const groupByYear = (funds) => {
  const m = {};
  funds.forEach((f) => {
    const y = f.fund_formation_date?.substring(0, 4);
    if (y && y >= "2018") m[y] = (m[y] || 0) + 1;
  });
  return Object.entries(m).map(([year, count]) => ({ year, count })).sort((a, b) => a.year.localeCompare(b.year));
};

const buildMultiYearData = (types, resultsArr) => {
  const yearMap = {};
  resultsArr.forEach((res, i) => {
    res.forEach((f) => {
      const y = f.fund_formation_date?.substring(0, 4);
      if (y && y >= "2018") {
        if (!yearMap[y]) yearMap[y] = { year: y };
        yearMap[y][types[i]] = (yearMap[y][types[i]] || 0) + 1;
      }
    });
  });
  return Object.values(yearMap).sort((a, b) => a.year.localeCompare(b.year));
};

// ── shared UI atoms ───────────────────────────────────────────────────────────

const TT = ({ children }) => (
  <div style={{ background: "#1e293b", color: "#fff", padding: "9px 12px", borderRadius: 8, fontSize: "0.79rem", lineHeight: 1.65, maxWidth: 220 }}>
    {children}
  </div>
);

function MultiSelect({ options, value, onChange, placeholder = "All types", colorFn }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const toggle = (opt) =>
    onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt]);

  const label = value.length === 0 ? placeholder : value.length === 1 ? value[0] : `${value.length} selected`;

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ padding: "5px 10px", borderRadius: 7, border: "1px solid #e2e8f0", background: "#fff", cursor: "pointer", fontSize: "0.8rem", color: "#475569", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}
      >
        {value.length > 0 && <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#6366f1", display: "inline-block", flexShrink: 0 }} />}
        {label}
        <span style={{ opacity: 0.5, fontSize: "0.7rem" }}>▾</span>
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, zIndex: 200, padding: "6px 0", minWidth: 230, boxShadow: "0 8px 24px rgba(0,0,0,0.1)" }}>
          <button
            onClick={() => onChange([])}
            style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 12px", background: "none", border: "none", cursor: "pointer", fontSize: "0.8rem", color: value.length === 0 ? "#6366f1" : "#64748b", fontWeight: value.length === 0 ? 600 : 400 }}
          >
            ✓ All types
          </button>
          <hr style={{ margin: "4px 0", border: "none", borderTop: "1px solid #f1f5f9" }} />
          {options.map((opt) => (
            <label key={opt} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", cursor: "pointer", fontSize: "0.8rem", color: "#1e293b" }}>
              <input type="checkbox" checked={value.includes(opt)} onChange={() => toggle(opt)} style={{ accentColor: colorFn ? colorFn(opt) : "#6366f1", margin: 0 }} />
              {colorFn && <span style={{ width: 9, height: 9, borderRadius: "50%", background: colorFn(opt), flexShrink: 0 }} />}
              <span style={{ lineHeight: 1.3 }}>{opt}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function Select({ options, value, onChange, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{ padding: "5px 10px", borderRadius: 7, border: "1px solid #e2e8f0", fontSize: "0.8rem", color: "#475569", background: "#fff", cursor: "pointer" }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

const ChartCard = ({ title, filterRow, children, loading }) => (
  <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "18px 20px", display: "flex", flexDirection: "column" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
      <h3 style={{ margin: 0, fontSize: "0.88rem", fontWeight: 600, color: "#1e293b" }}>{title}</h3>
      <div style={{ flexShrink: 0 }}>{filterRow}</div>
    </div>
    {loading
      ? <div style={{ height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "0.82rem" }}>Loading…</div>
      : children}
  </div>
);

// ── Chart 1 — Fund type distribution (Pie) ────────────────────────────────────

function Chart1Pie({ globalTypes, stats, states }) {
  const [state, setState] = useState("");

  const { data: fetchedFunds, isLoading } = useQuery({
    queryKey: ["c1-funds", state, globalTypes],
    queryFn: () => {
      const types = globalTypes.length > 0 ? globalTypes : [""];
      return Promise.all(
        types.map((t) => getFunds({ adviser_state: state, fund_type: t || undefined, page_size: 200 }))
      ).then((rs) => rs.flatMap((r) => r.results));
    },
    enabled: !!state,
    staleTime: 3 * 60 * 1000,
  });

  const pieData = useMemo(() => {
    if (state && fetchedFunds) return countByType(fetchedFunds);
    if (!stats?.fund_type_counts) return [];
    let raw = stats.fund_type_counts.map((d) => ({
      ...d,
      name: d.fund_type,
    }));
    if (globalTypes.length > 0) raw = raw.filter((d) => globalTypes.includes(d.fund_type));
    const total = raw.reduce((s, d) => s + d.count, 0);
    return raw.map((d) => ({ ...d, percentage: total > 0 ? ((d.count / total) * 100).toFixed(1) : "0.0" }));
  }, [state, fetchedFunds, stats, globalTypes]);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <TT>
        <div style={{ color: getColor(d.name || d.fund_type), fontWeight: 700, marginBottom: 2 }}>{d.name || d.fund_type}</div>
        <div>{(d.count || 0).toLocaleString()} funds</div>
        <div>{d.percentage}% of total</div>
      </TT>
    );
  };

  return (
    <ChartCard
      title="Fund Type Distribution"
      loading={isLoading}
      filterRow={<Select options={states} value={state} onChange={setState} placeholder="All states" />}
    >
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie data={pieData} dataKey="count" nameKey="name" cx="50%" cy="47%" outerRadius={105} innerRadius={52} paddingAngle={2}>
            {pieData.map((d) => <Cell key={d.name || d.fund_type} fill={getColor(d.name || d.fund_type)} />)}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: "0.76rem", paddingTop: 4 }}
            formatter={(v) => <span style={{ color: "#475569" }}>{v}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ── Chart 2 — AUM by state (Horizontal bar) ───────────────────────────────────

function Chart2Bar({ globalTypes, stats }) {
  const [chart2Type, setChart2Type] = useState("");

  const activeTypes = chart2Type ? [chart2Type] : globalTypes;
  const needsFetch = activeTypes.length > 0;

  const { data: fetchedFunds, isLoading } = useQuery({
    queryKey: ["c2-funds", activeTypes],
    queryFn: () =>
      Promise.all(activeTypes.map((t) => getFunds({ fund_type: t, page_size: 200 }))).then((rs) =>
        rs.flatMap((r) => r.results)
      ),
    enabled: needsFetch,
    staleTime: 3 * 60 * 1000,
  });

  const barData = useMemo(() => {
    if (needsFetch && fetchedFunds) return groupAumByState(fetchedFunds);
    return (stats?.aum_by_state || []).slice(0, 15);
  }, [needsFetch, fetchedFunds, stats]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <TT>
        <div style={{ fontWeight: 700, marginBottom: 3 }}>{label}</div>
        <div>AUM: {fmtAUM(d.total_aum)}</div>
        <div>Funds: {d.fund_count.toLocaleString()}</div>
      </TT>
    );
  };

  return (
    <ChartCard
      title="Total AUM by State (Top 15)"
      loading={isLoading}
      filterRow={<Select options={FUND_TYPES} value={chart2Type} onChange={setChart2Type} placeholder="All types" />}
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={barData} layout="vertical" margin={{ left: 0, right: 24, top: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
          <XAxis type="number" tickFormatter={fmtAxisB} tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="adviser_state" width={34} tick={{ fontSize: 11, fill: "#475569" }} axisLine={false} tickLine={false} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc" }} />
          <Bar dataKey="total_aum" radius={[0, 4, 4, 0]} maxBarSize={18}>
            {barData.map((d, i) => (
              <Cell key={d.adviser_state} fill={`hsl(${248 - i * 5}, 68%, ${62 - i * 1}%)`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ── Chart 3 — Formations by year (Line / Area) ────────────────────────────────

function Chart3Line({ globalTypes, stats }) {
  const [chart3Types, setChart3Types] = useState([]);

  const effectiveTypes = chart3Types.length > 0 ? chart3Types : globalTypes;
  const showSingleArea = effectiveTypes.length === 0;

  const { data: multiData, isLoading } = useQuery({
    queryKey: ["c3-funds", effectiveTypes],
    queryFn: () =>
      Promise.all(
        effectiveTypes.map((t) => getFunds({ fund_type: t, page_size: 200 }).then((r) => r.results))
      ).then((results) => buildMultiYearData(effectiveTypes, results)),
    enabled: !showSingleArea,
    staleTime: 3 * 60 * 1000,
  });

  const singleData = useMemo(
    () => (stats?.formations_by_year || []).filter((d) => d.year >= "2018"),
    [stats]
  );

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <TT>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
        {payload.map((p) => (
          <div key={p.dataKey} style={{ color: p.color }}>
            {p.name !== "count" ? p.name : "All types"}: {p.value}
          </div>
        ))}
      </TT>
    );
  };

  return (
    <ChartCard
      title="Fund Formations by Year"
      loading={isLoading && !showSingleArea}
      filterRow={
        <MultiSelect
          options={FUND_TYPES}
          value={chart3Types}
          onChange={setChart3Types}
          placeholder="All combined"
          colorFn={getColor}
        />
      }
    >
      <ResponsiveContainer width="100%" height={300}>
        {showSingleArea ? (
          <AreaChart data={singleData} margin={{ left: 0, right: 12, top: 4, bottom: 4 }}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#7F77DD" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#7F77DD" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={34} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="count" name="count" stroke="#7F77DD" strokeWidth={2.5} fill="url(#areaGrad)" dot={false} activeDot={{ r: 4 }} />
          </AreaChart>
        ) : (
          <LineChart data={multiData || []} margin={{ left: 0, right: 12, top: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={34} />
            <Tooltip content={<CustomTooltip />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "0.76rem" }} formatter={(v) => <span style={{ color: "#475569" }}>{v}</span>} />
            {effectiveTypes.map((type) => (
              <Line key={type} type="monotone" dataKey={type} name={type} stroke={getColor(type)} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ── Chart 4 — AUM vs adviser size (Scatter) ───────────────────────────────────

function Chart4Scatter({ globalTypes, states }) {
  const [chart4State, setChart4State] = useState("");

  const activeTypes = globalTypes.length > 0 ? globalTypes : FUND_TYPES;

  const { data: scatterSeries, isLoading } = useQuery({
    queryKey: ["c4-scatter", globalTypes, chart4State],
    queryFn: () =>
      Promise.all(
        activeTypes.map((t) =>
          getFunds({ fund_type: t, adviser_state: chart4State || undefined, page_size: 100, sort_by: "gross_asset_value", sort_dir: "desc" }).then((r) => ({
            type: t,
            data: r.results
              .filter((f) => f.gross_asset_value > 0 && f.adviser_regulatory_aum > 0)
              .map((f) => ({ x: f.adviser_regulatory_aum, y: f.gross_asset_value, name: f.fund_name, adviser: f.adviser_name })),
          }))
        )
      ),
    staleTime: 5 * 60 * 1000,
  });

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    if (!d) return null;
    return (
      <TT>
        <div style={{ fontWeight: 700, marginBottom: 2 }}>{d.name}</div>
        <div style={{ color: "#94a3b8", marginBottom: 4, fontSize: "0.74rem" }}>{d.adviser}</div>
        <div>Fund AUM: {fmtAUM(d.y)}</div>
        <div>Adviser AUM: {fmtAUM(d.x)}</div>
      </TT>
    );
  };

  return (
    <ChartCard
      title="AUM vs Adviser Size"
      loading={isLoading}
      filterRow={<Select options={states} value={chart4State} onChange={setChart4State} placeholder="All states" />}
    >
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ left: 10, right: 16, top: 4, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            type="number"
            dataKey="x"
            name="Adviser AUM"
            scale="log"
            domain={["auto", "auto"]}
            tickFormatter={fmtAxisB}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            label={{ value: "Adviser regulatory AUM", position: "insideBottom", offset: -12, fontSize: 10, fill: "#94a3b8" }}
          />
          <YAxis
            type="number"
            dataKey="y"
            name="Fund AUM"
            scale="log"
            domain={["auto", "auto"]}
            tickFormatter={fmtAxisB}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            axisLine={false}
            tickLine={false}
            label={{ value: "Fund gross AUM", angle: -90, position: "insideLeft", offset: 10, fontSize: 10, fill: "#94a3b8" }}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: "3 3" }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "0.75rem", paddingTop: 8 }} formatter={(v) => <span style={{ color: "#475569" }}>{v}</span>} />
          {(scatterSeries || []).map(({ type, data }) =>
            data.length > 0 ? (
              <Scatter key={type} name={type} data={data} fill={getColor(type)} opacity={0.65} />
            ) : null
          )}
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ── KPI cards ─────────────────────────────────────────────────────────────────

const KpiCard = ({ label, value, sub }) => (
  <div style={{ flex: 1, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "20px 24px" }}>
    <div style={{ fontSize: "0.73rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>{label}</div>
    <div style={{ fontSize: "1.9rem", fontWeight: 700, color: "#1e293b", lineHeight: 1 }}>{value}</div>
    {sub && <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 5 }}>{sub}</div>}
  </div>
);

// ── main export ───────────────────────────────────────────────────────────────

export default function Visualizations() {
  const { data: stats, isLoading: statsLoading } = useStats();
  const { states } = useMeta();
  const [globalTypes, setGlobalTypes] = useState([]);

  const lastUpdated = stats?.last_updated
    ? new Date(stats.last_updated).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })
    : "—";

  return (
    <div style={{ padding: "20px 24px" }}>
      {/* ── global filter bar ──────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "11px 16px" }}>
        <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#64748b", whiteSpace: "nowrap" }}>
          Global filter:
        </span>
        <MultiSelect
          options={FUND_TYPES}
          value={globalTypes}
          onChange={setGlobalTypes}
          placeholder="All fund types"
          colorFn={getColor}
        />
        {globalTypes.length > 0 && (
          <>
            <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>applied to all charts ·</span>
            <button
              onClick={() => setGlobalTypes([])}
              style={{ background: "none", border: "none", color: "#6366f1", fontSize: "0.78rem", cursor: "pointer", padding: 0, fontWeight: 500 }}
            >
              Clear
            </button>
          </>
        )}
      </div>

      {/* ── 2×2 chart grid ────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        <Chart1Pie  globalTypes={globalTypes} stats={stats}  states={states} />
        <Chart2Bar  globalTypes={globalTypes} stats={stats} />
        <Chart3Line globalTypes={globalTypes} stats={stats} />
        <Chart4Scatter globalTypes={globalTypes} states={states} />
      </div>

      {/* ── KPI cards ─────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 16 }}>
        <KpiCard
          label="Total funds"
          value={statsLoading ? "—" : (stats?.total_funds || 0).toLocaleString()}
          sub="in dataset"
        />
        <KpiCard
          label="Total AUM"
          value={statsLoading ? "—" : fmtAUM(stats?.total_aum)}
          sub="across all funds"
        />
        <KpiCard
          label="Last data refresh"
          value={statsLoading ? "—" : lastUpdated}
          sub="from SEC EDGAR"
        />
      </div>
    </div>
  );
}
