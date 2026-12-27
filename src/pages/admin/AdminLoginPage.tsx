import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminSignIn, getAdminSession } from '../../lib/supabase';
import { isSupabaseConfigured } from '../../lib/config';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { IconMoon, IconSun } from '../../components/Icons';
import '../../styles/admin.css';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useAdminTheme();
  const supabaseLive = isSupabaseConfigured();
  const [email, setEmail] = useState(supabaseLive ? '' : 'admin@sharrixstudios.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getAdminSession().then((session) => {
      if (session) navigate('/admin/dashboard', { replace: true });
    });
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adminSignIn(email, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-root" data-admin-theme={theme}>
      <div className="admin-login-wrapper">
        <div className="admin-login-theme-corner">
          <button type="button" className="theme-toggle-btn" onClick={toggleTheme}>
            {theme === 'light' ? <IconMoon size={15} /> : <IconSun size={15} />}
            <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
        </div>

        <div className="admin-login-card">
          <div style={{ marginBottom: '1.75rem' }}>
            <Link to="/">
              <img src="/logo3.png" alt="Sharrix Studios" className="admin-login-logo" />
            </Link>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span className="admin-tag">Studio Portal</span>
              <span className={`status-pill ${supabaseLive ? 'confirmed' : 'pending'}`}>
                {supabaseLive ? 'Supabase Connected' : 'Local Mode'}
              </span>
            </div>
            <h1 style={{ fontSize: '1.55rem', marginTop: '0.75rem', color: 'var(--a-text)' }}>
              Sign In
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--a-muted)', marginTop: '0.3rem' }}>
              Manage bookings, slots, and client messages.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                background: 'rgba(180, 50, 43, 0.1)',
                border: '1px solid rgba(180, 50, 43, 0.25)',
                color: '#C43A31',
                padding: '0.75rem 0.9rem',
                borderRadius: '10px',
                fontSize: '0.84rem',
                marginBottom: '1.1rem',
                textAlign: 'left',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="admin-email">Email</label>
              <input
                id="admin-email"
                type="email"
                className="admin-input"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                className="admin-input"
                required
                placeholder="Enter password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="a-btn a-btn-primary"
              style={{ width: '100%', padding: '0.85rem', marginTop: '0.5rem', fontSize: '0.92rem' }}
              disabled={submitting}
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {!supabaseLive && (
            <div
              style={{
                marginTop: '1.75rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid var(--a-border)',
                fontSize: '0.8rem',
                color: 'var(--a-muted)',
                textAlign: 'left',
                lineHeight: 1.6,
              }}
            >
              <strong style={{ color: 'var(--a-text)' }}>Local Mode Demo Account</strong>
              <br />
              Email: <code>admin@sharrixstudios.com</code>
              <br />
              Password: <code>sharrix2026</code>
              <br />
              <span style={{ fontSize: '0.75rem' }}>
                To connect live Supabase, add <code>VITE_SUPABASE_URL</code> &amp;{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env</code> (local) or Netlify
                Environment Variables and rebuild.
              </span>
            </div>
          )}

          <div style={{ marginTop: '1.25rem' }}>
            <Link to="/" style={{ fontSize: '0.84rem', color: 'var(--a-muted)' }}>
              &larr; Back to Website
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
