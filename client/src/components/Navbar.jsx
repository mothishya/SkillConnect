
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        Skill<span>Connect</span>
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>

        <Link to="/discover">Discover Students</Link>

        <Link to="/connections">My Connections</Link>

        <Link to="/profile">My Profile</Link>

        <Link to="/notifications">🔔 Notifications</Link>

        <Link to="/login">Login</Link>

        <Link to="/register" className="nav-register">
          Get Started
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;
