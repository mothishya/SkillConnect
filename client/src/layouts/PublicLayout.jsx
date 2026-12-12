import { Link, Outlet } from "react-router-dom";
import Logo from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export default function PublicLayout() {
  const { user } = useAuth();
  return (
    <>
      <header className="public-nav">
        <div className="inner">
          <Link to="/" className="brand"><Logo /> SkillConnect</Link>
          <nav className="links" aria-label="Site">
            <a href="/#features">Features</a>
            <a href="/#how">How it works</a>
            <Link to="/help">Help</Link>
          </nav>
          <div className="actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline">Log in</Link>
                <Link to="/register" className="btn btn-primary">Join free</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="footer">
        <div className="container row-between wrap">
          <span>© {new Date().getFullYear()} SkillConnect · Peer-to-peer learning for students</span>
          <span className="row"><Link to="/help">Help & support</Link></span>
        </div>
      </footer>
    </>
  );
}
