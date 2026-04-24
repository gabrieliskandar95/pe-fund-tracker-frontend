import { useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// ── formatters ────────────────────────────────────────────────────────────────

const fmtAUM = (n) => {
  if (n == null) return "—";
  const v = Number(n);
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${v.toLocaleString()}`;
};

const fmtDate = (s) => {
  if (!s) return "—";
  const d = new Date(s + (s.length === 7 ? "-01" : ""));
  if (isNaN(d)) return s;
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

// ── badges ────────────────────────────────────────────────────────────────────

const TYPE_BADGE = {
  "Private Equity Fund":    { bg: "#ede9fe", color: "#6d28d9" },
  "Venture Capital Fund":   { bg: "#d1fae5", color: "#065f46" },
  "Real Estate Fund":       { bg: "#fef3c7", color: "#92400e" },
  "Hedge Fund":             { bg: "#ffe4e6", color: "#9f1239" },
};
const DEFAULT_BADGE = { bg: "#f1f5f9", color: "#475569" };

const TypeBadge = ({ value }) => {
  const s = TYPE_BADGE[value] || DEFAULT_BADGE;
  return (
    <span style={{ ...s, borderRadius: 5, padding: "2px 7px", fontSize: "0.75rem", fontWeight: 600, whiteSpace: "nowrap" }}>
      {value || "—"}
    </span>
  );
};

const StatusBadge = ({ open }) => (
  open
    ? <span style={{ background: "#d1fae5", color: "#065f46", borderRadius: 5, padding: "2px 8px", fontSize: "0.75rem", fontWeight: 600 }}>Open</span>
    : <span style={{ background: "#f1f5f9", color: "#64748b", borderRadius: 5, padding: "2px 8px", fontSize: "0.75rem", fontWeight: 600 }}>Closed</span>
);

// ── column definitions ────────────────────────────────────────────────────────

const COLUMNS = [
  { key: "fund_name",              label: "Fund Name",        sortable: true,  minWidth: 200 },
  { key: "fund_type",              label: "Type",             sortable: true,  minWidth: 160, render: (v) => <TypeBadge value={v} /> },
  { key: "adviser_name",           label: "Adviser",          sortable: true,  minWidth: 160 },
  { key: "adviser_state",          label: "State",            sortable: true,  minWidth: 60  },
  { key: "gross_asset_value",      label: "Gross AUM",        sortable: true,  minWidth: 100, render: fmtAUM },
  { key: "min_investment_usd",     label: "Min Investment",   sortable: true,  minWidth: 110, render: fmtAUM },
  { key: "beneficial_owner_count", label: "Owners",           sortable: true,  minWidth: 70  },
  { key: "open_to_new_investment", label: "Status",           sortable: true,  minWidth: 80,  render: (v) => <StatusBadge open={v} /> },
  { key: "fund_formation_date",    label: "Formed",           sortable: true,  minWidth: 90,  render: fmtDate },
];

// ── skeleton ──────────────────────────────────────────────────────────────────

const SkeletonRow = () => (
  <tr>
    {COLUMNS.map((col) => (
      <td key={col.key} style={{ padding: "11px 14px" }}>
        <div style={{ height: 13, borderRadius: 4, background: "#e2e8f0", animation: "pe-pulse 1.5s ease-in-out infinite" }} />
      </td>
    ))}
  </tr>
);

// ── main component ────────────────────────────────────────────────────────────

export default function FundTable({ funds, total, sort, onSort, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage }) {
  const navigate = useNavigate();
  const sentinelRef = useRef(null);

  // infinite scroll — observe sentinel at bottom of table
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleSort = (key) => {
    const sameCol = sort.sort_by === key;
    onSort({
      sort_by: key,
      sort_dir: sameCol && sort.sort_dir === "desc" ? "asc" : "desc",
    });
  };

  const sortIcon = (key) => {
    if (sort.sort_by !== key) return <span style={{ color: "#cbd5e1", marginLeft: 4 }}>↕</span>;
    return <span style={{ color: "#6366f1", marginLeft: 4 }}>{sort.sort_dir === "asc" ? "↑" : "↓"}</span>;
  };

  const showing = funds.length;

  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
      <style>{`
        @keyframes pe-pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.4; }
        }
      `}</style>

      {/* header */}
      <div style={{ marginBottom: 10, fontSize: "0.85rem", color: "#64748b" }}>
        {isLoading
          ? "Loading…"
          : total === 0
          ? "No results"
          : `Showing 1–${showing.toLocaleString()} of ${total.toLocaleString()} funds`}
      </div>

      <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  style={{
                    padding: "11px 14px",
                    textAlign: "left",
                    whiteSpace: "nowrap",
                    cursor: col.sortable ? "pointer" : "default",
                    userSelect: "none",
                    color: "#475569",
                    fontWeight: 600,
                    fontSize: "0.78rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    minWidth: col.minWidth,
                  }}
                >
                  {col.label}{col.sortable && sortIcon(col.key)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {/* skeleton while first page loads */}
            {isLoading && Array.from({ length: 10 }).map((_, i) => <SkeletonRow key={i} />)}

            {/* actual rows */}
            {funds.map((fund) => (
              <tr
                key={fund.fund_id}
                onClick={() => navigate(`/funds/${encodeURIComponent(fund.fund_id)}`)}
                style={{ borderBottom: "1px solid #f1f5f9", cursor: "pointer", transition: "background 0.1s" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "")}
              >
                {COLUMNS.map((col) => (
                  <td
                    key={col.key}
                    style={{
                      padding: "10px 14px",
                      maxWidth: col.key === "fund_name" ? 260 : col.key === "adviser_name" ? 200 : undefined,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      color: col.key === "fund_name" ? "#1e293b" : "#475569",
                      fontWeight: col.key === "fund_name" ? 500 : 400,
                    }}
                  >
                    {col.render ? col.render(fund[col.key]) : (fund[col.key] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}

            {/* empty state */}
            {!isLoading && funds.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} style={{ padding: "48px 24px", textAlign: "center", color: "#94a3b8" }}>
                  <div style={{ fontSize: "1.5rem", marginBottom: 8 }}>🔍</div>
                  <div style={{ fontWeight: 500, color: "#64748b" }}>No funds match your filters</div>
                  <div style={{ fontSize: "0.82rem", marginTop: 4 }}>Try adjusting or clearing the filters on the left</div>
                </td>
              </tr>
            )}

            {/* loading more indicator */}
            {isFetchingNextPage && Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={`more-${i}`} />)}
          </tbody>
        </table>

        {/* invisible sentinel for IntersectionObserver */}
        <div ref={sentinelRef} style={{ height: 1 }} />
      </div>

      {!hasNextPage && funds.length > 0 && !isLoading && (
        <div style={{ textAlign: "center", padding: "16px", fontSize: "0.8rem", color: "#94a3b8" }}>
          All {total.toLocaleString()} funds loaded
        </div>
      )}
    </div>
  );
}
