import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Box,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  UserSquare2,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { RoleBadge } from '../ui/StatusBadge';

const ROUTE_LABELS = {
  '/': 'Overview',
  '/assets': 'Assets',
  '/categories': 'Categories',
  '/employees': 'Employees',
  '/assignments': 'Assignments',
  '/users': 'Users',
  '/maintenance': 'Maintenance',
};

export function AppLayout() {
  const { user, role, isAdmin, isStaffOrAdmin, logout } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Overview', index: '01', icon: LayoutDashboard, show: true },
    { to: '/assets', label: 'Assets', index: '02', icon: Box, show: true },
    { to: '/categories', label: 'Categories', index: '03', icon: Layers, show: true },
    { to: '/assignments', label: 'Assignments', index: '04', icon: ArrowLeftRight, show: isStaffOrAdmin },
    { to: '/employees', label: 'Employees', index: '05', icon: UserSquare2, show: isStaffOrAdmin },
    { to: '/users', label: 'Users', index: '06', icon: Users, show: isAdmin },
    { to: '/maintenance', label: 'Maintenance', index: '07', icon: Wrench, show: true },
  ].filter((item) => item.show);

  const initials = (user?.name || 'AF')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const pageName = ROUTE_LABELS[location.pathname] || 'Registry';

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      {navOpen && <div className="sidebar-scrim" onClick={() => setNavOpen(false)} />}

      <aside className={`sidebar${navOpen ? ' open' : ''}`}>
        <div className="sidebar__brand">
          <NavLink to="/" className="brand-mark" onClick={() => setNavOpen(false)}>
            <span className="brand-mark__square">
              <ShieldCheck size={14} strokeWidth={2.2} />
            </span>
            <span>AssetFlow</span>
          </NavLink>
          <span className="version-tag">SB 4.1</span>
        </div>

        <div className="sidebar__section">
          <div className="sidebar__label">Workspace</div>
          <nav className="sidebar__nav" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                  onClick={() => setNavOpen(false)}
                >
                  <span className="nav-item__left">
                    <Icon size={16} strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </span>
                  <span className="nav-item__index">{item.index}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="sidebar__footer">
          <div className="user-chip">
            <div className="user-chip__avatar">{initials}</div>
            <div className="user-chip__meta">
              <div className="user-chip__name">{user?.name}</div>
              <div className="user-chip__email">{user?.email}</div>
            </div>
          </div>
          <div className="user-chip__row">
            <RoleBadge role={role} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setNavOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              {navOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
            <div className="topbar__crumb">
              <span>assetflow</span>
              <span>/</span>
              <strong>{pageName.toLowerCase()}</strong>
            </div>
          </div>
          <div className="topbar__right">
            <span className="version-tag">LIVE API</span>
          </div>
        </header>

        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
