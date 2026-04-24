import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getFund } from "../api/client";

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
  const d = new Date(s.length === 7 ? s + "-01" : s);
  return isNaN(d) ? s : d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

const fmtBool = (v) => {
  if (v == null) return "—";
  return v ? "Yes" : "No";
};

const fmtPct = (n) => (n == null ? "—" : `${Number(n).toFixed(1)}%`);

// ── small sub-components ──────────────────────────────────────────────────────

const TYPE_BADGE = {
  "Private Equity Fund":  { bg: "#ede9fe", color: "#6d28d9" },
  "Venture Capital Fund": { bg: "#d1fae5", color: "#065f46" },
  "Real Estate Fund":     { bg: "#fef3c7", color: "#92400e" },
  "Hedge Fund":           { bg: "#ffe4e6", color: "#9f1239" },
};
const DEFAULT_BADGE = { bg: "#f1f5f9", color: "#475569" };

const TypeBadge = ({ value }) => {
  const s = TYPE_BADGE[value] || DEFAULT_BADGE;
  return (
    <span style={{ ...s, borderRadius: 6, padding: "3px 10px", fontSize: "0.8rem", fontWeight: 600 }}>
      {value || "—"}
    </span>
  );
};

const StatusBadge = ({ open }) =>
  open ? (
    <span style={{ background: "#d1fae5", color: "#065f46", borderRadius: 6, padding: "3px 10px", fontSize: "0.8rem", fontWeight: 600 }}>
      Open to investment
    </span>
  ) : (
    <span style={{ background: "#f1f5f9", color: "#64748b", borderRadius: 6, padding: "3px 10px", fontSize: "0.8rem", fontWeight: 600 }}>
      Closed
    </span>
  );

const KpiCard = ({ label, value }) => (
  <div style={{ flex: 1, background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "18px 20px" }}>
    <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>
      {label}
    </div>
    <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#1e293b" }}>{value}</div>
  </div>
);

const Divider = () => <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "28px 0" }} />;

const Section = ({ title, children }) => (
  <section>
    <h2 style={{ fontSize: "0.82rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 16, marginTop: 0 }}>
      {title}
    </h2>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0px", border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
      {children}
    </div>
  </section>
);

const Row = ({ label, value, mono = false, full = false }) => (
  <>
    <div style={{
      gridColumn: full ? "1 / -1" : undefined,
      display: "contents",
    }}>
      <div style={{
        padding: "11px 16px",
        background: "#f8fafc",
        fontSize: "0.8rem",
        color: "#64748b",
        fontWeight: 500,
        borderBottom: "1px solid #f1f5f9",
        display: "flex",
        alignItems: "center",
      }}>
        {label}
      </div>
      <div style={{
        padding: "11px 16px",
        fontSize: "0.85rem",
        color: "#1e293b",
        fontFamily: mono ? "'Courier New', monospace" : undefined,
        borderBottom: "1px solid #f1f5f9",
        display: "flex",
        alignItems: "center",
        wordBreak: "break-all",
      }}>
        {value ?? "—"}
      </div>
    </div>
  </>
);

// ── loading / error states ────────────────────────────────────────────────────

const Skeleton = () => (
  <div style={pageStyle}>
    <style>{`@keyframes pe-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
    {[240, 120, 60, 180, 100, 140].map((w, i) => (
      <div key={i} style={{ height: i === 0 ? 36 : 14, width: `${w * 2}px`, maxWidth: "100%", borderRadius: 6, background: "#e2e8f0", marginBottom: 16, animation: "pe-pulse 1.5s ease-in-out infinite" }} />
    ))}
  </div>
);

// ── main component ────────────────────────────────────────────────────────────

export default function FundDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: fund, isLoading, isError } = useQuery({
    queryKey: ["fund", id],
    queryFn: () => getFund(id),
  });

  if (isLoading) return <Skeleton />;

  if (isError) {
    return (
      <div style={pageStyle}>
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "24px", textAlign: "center", color: "#b91c1c" }}>
          Fund not found or failed to load.
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <style>{`@keyframes pe-pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>

      {/* back button */}
      <button
        onClick={() => navigate(-1)}
        style={{ background: "none", border: "none", color: "#6366f1", cursor: "pointer", fontSize: "0.85rem", fontWeight: 500, padding: "0 0 20px", display: "flex", alignItems: "center", gap: 4 }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
        Back to results
      </button>

      {/* ── header card ─────────────────────────────────────────────────────── */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "24px 28px", marginBottom: 20 }}>
        <h1 style={{ margin: "0 0 12px", fontSize: "1.6rem", fontWeight: 700, color: "#0f172a", lineHeight: 1.25 }}>
          {fund.fund_name || "Unnamed Fund"}
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <TypeBadge value={fund.fund_type} />
          <StatusBadge open={fund.open_to_new_investment} />
          {fund.fund_formation_date && (
            <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
              Formed {fmtDate(fund.fund_formation_date)}
            </span>
          )}
        </div>
      </div>

      {/* ── KPI cards ────────────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 16, marginBottom: 28 }}>
        <KpiCard label="Gross AUM" value={fmtAUM(fund.gross_asset_value)} />
        <KpiCard label="Beneficial Owners" value={fund.beneficial_owner_count?.toLocaleString() ?? "—"} />
        <KpiCard label="Min Investment" value={fmtAUM(fund.min_investment_usd)} />
      </div>

      {/* ── Fund Structure ────────────────────────────────────────────────────── */}
      <Section title="Fund Structure">
        <Row label="Master fund"              value={fmtBool(fund.is_master_fund)} />
        <Row label="Feeder fund"              value={fmtBool(fund.is_feeder_fund)} />
        <Row label="Fund of funds"            value={fmtBool(fund.is_fund_of_funds)} />
        <Row label="Jurisdiction"             value={fund.fund_jurisdiction} />
        <Row label="ICA exemption"            value={fund.inv_company_act_exemption} />
        <Row label="Relied on Reg D"          value={fmtBool(fund.relied_on_reg_d)} />
      </Section>

      <Divider />

      {/* ── Governance ────────────────────────────────────────────────────────── */}
      <Section title="Governance">
        <Row label="Audited"                  value={fmtBool(fund.is_audited)} />
        <Row label="Auditor PCAOB registered" value={fmtBool(fund.auditor_pcaob_registered)} />
        <Row label="Auditor name"             value={fund.auditor_name} />
        <Row label="Custodian"                value={fund.custodian_name} />
        <Row label="Third-party admin"        value={fmtBool(fund.has_third_party_admin)} />
        <Row label="% externally valued"      value={fmtPct(fund.pct_externally_valued)} />
      </Section>

      <Divider />

      {/* ── Adviser Details ────────────────────────────────────────────────────── */}
      <Section title="Adviser Details">
        <Row label="Legal name"               value={fund.adviser_name} />
        <Row label="Business name"            value={fund.adviser_business_name} />
        <Row label="State"                    value={fund.adviser_state} />
        <Row label="Organisation type"        value={fund.adviser_org_type} />
        <Row
          label="Website"
          value={
            fund.adviser_website
              ? <a href={fund.adviser_website.startsWith("http") ? fund.adviser_website : `https://${fund.adviser_website}`} target="_blank" rel="noreferrer" style={{ color: "#6366f1" }}>{fund.adviser_website}</a>
              : "—"
          }
        />
        <Row label="Regulatory AUM"           value={fmtAUM(fund.adviser_regulatory_aum)} />
        <Row label="Total employees"          value={fund.adviser_total_employees?.toLocaleString() ?? "—"} />
        <Row label="Investment employees"     value={fund.adviser_investment_employees?.toLocaleString() ?? "—"} />
        <Row label="Funds managed"            value={fund.adviser_num_funds?.toLocaleString() ?? "—"} />
        <Row label="Charges performance fees" value={fmtBool(fund.adviser_charges_performance_fees)} />
        <Row
          label="Disclosures"
          value={
            fund.adviser_has_disclosures
              ? <span style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", borderRadius: 5, padding: "2px 8px", fontSize: "0.78rem", fontWeight: 600 }}>⚠ Disclosures on record</span>
              : "None"
          }
        />
        <Row label="CCO name"                 value={fund.adviser_cco_name} />
      </Section>

      <Divider />

      {/* ── Filing Metadata ────────────────────────────────────────────────────── */}
      <Section title="Filing Metadata">
        <Row label="SEC file number" value={fund.sec_file_number} mono />
        <Row label="CRD number"      value={fund.crd_number}      mono />
        <Row label="CIK number"      value={fund.cik_number}      mono />
        <Row label="LEI"             value={fund.lei}             mono />
        <Row label="Filing date"     value={fmtDate(fund.fund_filing_date)} />
        <Row label="Last updated"    value={fund.last_updated} mono />
      </Section>

      <div style={{ height: 40 }} />
    </div>
  );
}

const pageStyle = {
  maxWidth: 900,
  margin: "0 auto",
  padding: "24px 24px",
};
