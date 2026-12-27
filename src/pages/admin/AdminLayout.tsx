import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { adminSignOut, getAdminSession } from '../../lib/supabase';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { InstallPromptBanner } from '../../components/InstallPromptBanner';
import {
  IconCalendar,
  IconCheckCircle,
  IconClock,
  IconDownload,
  IconGrid,
  IconImage,
  IconMenu,
  IconMessage,
  IconMoon,
  IconSettings,
  IconSparkles,
  IconSun,
} from '../../components/Icons';
import '../../styles/admin.css';

interface AdminLayoutProps {
  title: string;
  topbarRight?: React.ReactNode;
  children: React.ReactNode;
}

export function AdminLayout({ title, topbarRight, children }: AdminLayoutProps) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAdminTheme();
  const [email, setEmail] = useState('admin@sharrixstudios.com');
  const [checked, setChecked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    getAdminSession().then((session) => {
      if (!alive) return;
      if (!session) navigate('/admin/login', { replace: true });
      else {
        setEmail(session.user.email || 'admin@sharrixstudios.com');
        setChecked(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    await adminSignOut();
    navigate('/admin/login', { replace: true });
  };

  if (!checked) {
    return (
      <div className="admin-root" data-admin-theme={theme}>
        <div className="admin-login-wrapper">
          <p style={{ color: 'var(--a-muted)', fontSize: '0.9rem' }}>Loading studio workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-root" data-admin-theme={theme}>
      <div className="admin-layout">
        <div
          className={`admin-sidebar-backdrop${sidebarOpen ? ' open' : ''}`}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        <aside className={`admin-sidebar${sidebarOpen ? ' open' : ''}`}>
          <div>
            <div className="admin-sidebar-brand">
              <Link to="/admin/dashboard" onClick={() => setSidebarOpen(false)}>
                <img src="/logo3.png" alt="Sharrix Studios" />
              </Link>
              <span className="admin-tag">Admin</span>
            </div>

            <nav className="admin-nav" aria-label="Admin Navigation">
              <NavLink to="/admin/dashboard" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconGrid size={17} /><span>Overview</span>
              </NavLink>
              <NavLink to="/admin/bookings" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconCalendar size={17} /><span>Bookings</span>
              </NavLink>
              <NavLink to="/admin/payments" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconCheckCircle size={17} /><span>Payments</span>
              </NavLink>
              <NavLink to="/admin/invoices" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconDownload size={17} /><span>Invoices</span>
              </NavLink>
              <NavLink to="/admin/availability" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconClock size={17} /><span>Slot Schedule</span>
              </NavLink>
              <NavLink to="/admin/enquiries" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconMessage size={17} /><span>Enquiries</span>
              </NavLink>
              <NavLink to="/admin/services" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconSparkles size={17} /><span>Services</span>
              </NavLink>
              <NavLink to="/admin/portfolio" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconImage size={17} /><span>Gallery</span>
              </NavLink>
              <NavLink to="/admin/settings" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}>
                <IconSettings size={17} /><span>Settings</span>
              </NavLink>
            </nav>
          </div>

          <div className="admin-sidebar-footer">
            <div className="admin-user-row">
              <div className="admin-avatar">SK</div>
              <div className="admin-user-meta">
                <span className="admin-user-name">Siddhant K.</span>
                <span className="admin-user-email">{email}</span>
              </div>
            </div>
            <Link to="/" className="a-btn a-btn-ghost" style={{ width: '100%' }}>
              Go to Website
            </Link>
            <button type="button" className="a-btn a-btn-danger" style={{ width: '100%' }} onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar">
            <div className="admin-topbar-left">
              <button
                type="button"
                className="mobile-sidebar-toggle"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open Menu"
              >
                <IconMenu size={19} />
              </button>
              <h2>{title}</h2>
            </div>

            <div className="admin-topbar-right">
              {topbarRight}
              <Link to="/" className="a-btn a-btn-ghost" style={{ whiteSpace: 'nowrap' }}>
                Go to Website
              </Link>
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              >
                {theme === 'light' ? <IconMoon size={15} /> : <IconSun size={15} />}
                <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              </button>
            </div>
          </header>

          <div className="admin-container">{children}</div>
        </div>
      </div>
      <InstallPromptBanner context="admin" />
    </div>
  );
}
