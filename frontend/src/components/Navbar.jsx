
import { NavLink } from "react-router-dom";
import Dropdown from "./Dropdown.jsx";

export default function Navbar() {
  return (
    <nav className="topbar">
      <NavLink to="/" className="brand">
        <span className="brand-name">
          Cryptography Visualizer
        </span>
      </NavLink>

      <div className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <Dropdown />
      </div>
    </nav>
  );
}
