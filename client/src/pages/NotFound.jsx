import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import Logo from "../components/Logo";

export default function NotFound() {
  return (
    <main className="center-screen" style={{ minHeight: "100vh", padding: 24 }}>
      <div style={{ textAlign: "center", maxWidth: 440 }}>
        <div className="row" style={{ justifyContent: "center", marginBottom: 24 }}><Logo size={44} /></div>
        <p className="badge badge-purple">Error 404</p>
        <h1 className="mt-2">This page took a different course</h1>
        <p className="muted">The link may be broken or the page may have moved. Let's get you back to learning.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link to="/" className="btn btn-outline">Home</Link>
          <Link to="/discover" className="btn btn-primary"><Compass /> Discover students</Link>
        </div>
      </div>
    </main>
  );
}
