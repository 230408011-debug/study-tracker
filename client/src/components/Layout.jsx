import { Link } from 'react-router-dom';

export default function Layout({ children }) {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand">
            Study Tracker
          </Link>
          <nav className="nav">
            <Link to="/" className="nav-link">
              All Tasks
            </Link>
          </nav>
        </div>
      </header>
      <main className="container main">{children}</main>
    </div>
  );
}
