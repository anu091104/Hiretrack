import { NavLink, Outlet } from 'react-router-dom';
import { Columns3, LayoutDashboard, ListChecks, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo, ThemeToggle } from './ui';

const links = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/applications', label: 'Applications', icon: ListChecks },
  { to: '/app/board', label: 'Board', icon: Columns3 },
];

// Shared frame for every logged-in page: top bar + page content (<Outlet />).
export default function AppLayout() {
  const { user, logout } = useAuth();
  const initials = user?.name
    ?.split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container app-header-inner">
          <Logo to="/app" />
          <nav className="app-nav" aria-label="Main">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="app-header-actions">
            <ThemeToggle />
            <span className="avatar" title={user?.email}>
              {initials}
            </span>
            <button type="button" className="icon-btn" onClick={logout} aria-label="Log out" title="Log out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>
      <main className="container app-main">
        <Outlet />
      </main>
    </div>
  );
}
