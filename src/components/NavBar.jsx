import { NavLink } from "react-router-dom";

export default function NavBar() {
  const linkStyle = ({ isActive }) => ({
    fontWeight: isActive ? "700" : "400",
    color: isActive ? "#fff" : "#c7d2fe",
    textDecoration: "none",
    padding: "0 12px",
  });

  return (
    <nav style={{
      background: "#1e1b4b",
      padding: "14px 24px",
      display: "flex",
      alignItems: "center",
      gap: "8px",
    }}>
      <span style={{ color: "#fff", fontWeight: 700, fontSize: "1.1rem", marginRight: 24 }}>
        PE Fund Explorer
      </span>
      <NavLink to="/" style={linkStyle} end>Search</NavLink>
      <NavLink to="/viz" style={linkStyle}>Visualizations</NavLink>
    </nav>
  );
}
