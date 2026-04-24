import { useState, useRef, useEffect } from "react";
import { useMeta } from "../hooks/useMeta";

const FUND_TYPES = [
  "Private Equity Fund",
  "Venture Capital Fund",
  "Real Estate Fund",
  "Hedge Fund",
  "Liquidity Fund",
  "Securitized Asset Fund",
  "Other Private Fund",
];

const fmtAUM = (raw) => {
  const n = Number(raw);
  if (!raw || isNaN(n)) return "";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${n.toLocaleString()}`;
};

export default function FilterPanel({ filters, onChange, total }) {
  const { jurisdictions, states } = useMeta();
  const [searchInput, setSearchInput] = useState(filters.search || "");
  const timerRef = useRef(null);

  // keep local search in sync if parent resets filters
  useEffect(() => {
    if (!filters.search) setSearchInput("");
  }, [filters.search]);

  const handleSearch = (e) => {
    const val = e.target.value;
    setSearchInput(val);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onChange({ ...filters, search: val, page: 1 }), 300);
  };

  const set = (key) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    onChange({ ...filters, [key]: val || undefined, page: 1 });
  };

  const clearAll = () => {
    setSearchInput("");
    onChange({ page_size: 50, sort_by: "gross_asset_value", sort_dir: "desc" });
  };

  const hasFilters = !!(
    filters.search || filters.fund_type || filters.adviser_state ||
    filters.fund_jurisdiction || filters.open_only ||
    filters.min_aum || filters.max_aum || filters.min_investment_max
  );

  return (
    <aside style={asideStyle}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "#1e293b" }}>Filters</span>
        {hasFilters && (
          <button onClick={clearAll} style={clearBtnStyle}>Clear all</button>
        )}
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <svg style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          style={{ ...inputStyle, paddingLeft: 30 }}
          value={searchInput}
          onChange={handleSearch}
          placeholder="Search funds or advisers"
        />
      </div>

      <Field label="Fund type">
        <select style={inputStyle} value={filters.fund_type || ""} onChange={set("fund_type")}>
          <option value="">All Types</option>
          {FUND_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>

      <Field label="Adviser state">
        <select style={inputStyle} value={filters.adviser_state || ""} onChange={set("adviser_state")}>
          <option value="">All States</option>
          {states.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </Field>

      <Field label="Jurisdiction">
        <select style={inputStyle} value={filters.fund_jurisdiction || ""} onChange={set("fund_jurisdiction")}>
          <option value="">All Jurisdictions</option>
          {jurisdictions.map((j) => <option key={j} value={j}>{j}</option>)}
        </select>
      </Field>

      {/* AUM range */}
      <Field label="Gross AUM range">
        <div style={{ display: "flex", gap: 6 }}>
          <div style={{ flex: 1 }}>
            <input
              style={inputStyle}
              type="number"
              placeholder="Min ($)"
              value={filters.min_aum || ""}
              onChange={set("min_aum")}
            />
            {filters.min_aum && <div style={suffixStyle}>{fmtAUM(filters.min_aum)}</div>}
          </div>
          <div style={{ flex: 1 }}>
            <input
              style={inputStyle}
              type="number"
              placeholder="Max ($)"
              value={filters.max_aum || ""}
              onChange={set("max_aum")}
            />
            {filters.max_aum && <div style={suffixStyle}>{fmtAUM(filters.max_aum)}</div>}
          </div>
        </div>
      </Field>

      {/* Min investment */}
      <Field label="Max minimum ticket">
        <input
          style={inputStyle}
          type="number"
          placeholder="Max min. investment ($)"
          value={filters.min_investment_max || ""}
          onChange={set("min_investment_max")}
        />
        {filters.min_investment_max && <div style={suffixStyle}>{fmtAUM(filters.min_investment_max)}</div>}
      </Field>

      {/* Open only toggle */}
      <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: "0.85rem", color: "#475569", marginTop: 4 }}>
        <div
          onClick={() => onChange({ ...filters, open_only: !filters.open_only, page: 1 })}
          style={{
            width: 36,
            height: 20,
            borderRadius: 10,
            background: filters.open_only ? "#6366f1" : "#cbd5e1",
            position: "relative",
            cursor: "pointer",
            transition: "background 0.2s",
            flexShrink: 0,
          }}
        >
          <div style={{
            position: "absolute",
            top: 2,
            left: filters.open_only ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#fff",
            transition: "left 0.2s",
            boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
          }} />
        </div>
        Open to investment only
      </label>

      {/* Match counter */}
      <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid #e2e8f0", fontSize: "0.8rem", color: "#64748b" }}>
        {total != null ? (
          <span><strong style={{ color: "#1e293b" }}>{total.toLocaleString()}</strong> funds match</span>
        ) : (
          <span>Loading…</span>
        )}
      </div>
    </aside>
  );
}

const Field = ({ label, children }) => (
  <div style={{ marginBottom: 14 }}>
    <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 500, color: "#64748b", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.04em" }}>
      {label}
    </label>
    {children}
  </div>
);

const asideStyle = {
  width: 280,
  flexShrink: 0,
  padding: 20,
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  alignSelf: "flex-start",
  position: "sticky",
  top: 16,
};

const inputStyle = {
  width: "100%",
  padding: "7px 10px",
  borderRadius: 7,
  border: "1px solid #e2e8f0",
  fontSize: "0.85rem",
  color: "#1e293b",
  boxSizing: "border-box",
  background: "#f8fafc",
  outline: "none",
};

const suffixStyle = {
  fontSize: "0.75rem",
  color: "#6366f1",
  marginTop: 2,
  paddingLeft: 2,
};

const clearBtnStyle = {
  background: "none",
  border: "none",
  color: "#6366f1",
  fontSize: "0.8rem",
  cursor: "pointer",
  padding: "2px 6px",
  borderRadius: 4,
  fontWeight: 500,
};
