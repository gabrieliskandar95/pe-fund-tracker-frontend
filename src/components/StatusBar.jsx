import { useState, useEffect } from "react";
import { getHealth } from "../api/client";

export default function StatusBar() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    const load = () => getHealth().then(setHealth).catch(() => {});
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  const fmt = (iso) => iso ? new Date(iso).toLocaleString() : "—";

  return (
    <footer style={{
      background: "#f1f5f9",
      borderTop: "1px solid #e2e8f0",
      padding: "6px 24px",
      fontSize: "0.78rem",
      color: "#64748b",
      display: "flex",
      gap: "24px",
    }}>
      <span>Status: {health ? "✓ Online" : "connecting…"}</span>
      {health && (
        <>
          <span>Funds: {health.fund_count.toLocaleString()}</span>
          <span>Last updated: {fmt(health.last_updated)}</span>
          <span>DB: {health.db_size_mb} MB</span>
        </>
      )}
    </footer>
  );
}
