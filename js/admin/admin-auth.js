/**
 * SHARRIX STUDIOS — ADMIN AUTHENTICATION GUARD
 * Ensures protected admin routes are accessible only by authenticated administrators
 */

import { adminSignIn, adminSignOut, getAdminSession } from '../supabase-client.js';

/**
 * Guard function to protect admin pages
 * Redirects to /admin/login.html if session is not active
 */
export async function requireAdminAuth() {
  const session = await getAdminSession();
  if (!session) {
    const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/admin/login.html?returnUrl=${returnUrl}`;
    return null;
  }

  // Update UI user email if element exists
  const userEmailEl = document.getElementById('admin-display-email');
  if (userEmailEl && session.user) {
    userEmailEl.textContent = session.user.email || 'Admin';
  }

  // Attach global logout button handler
  const logoutBtn = document.getElementById('admin-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      if (confirm('Are you sure you want to log out of the admin portal?')) {
        await adminSignOut();
        window.location.href = '/admin/login.html';
      }
    });
  }

  // Mobile sidebar toggle handler
  const toggleBtn = document.getElementById('mobile-sidebar-toggle');
  const sidebar = document.querySelector('.admin-sidebar');
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }

  return session;
}

/**
 * Handle admin login form submission
 */
export function initAdminLogin() {
  const form = document.getElementById('admin-login-form');
  const errorEl = document.getElementById('admin-login-error');
  if (!form) return;

  // If already logged in, redirect straight to dashboard
  getAdminSession().then((session) => {
    if (session) {
      window.location.href = '/admin/dashboard.html';
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorEl) {
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }

    const email = form.querySelector('[name="email"]').value.trim();
    const password = form.querySelector('[name="password"]').value;
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!email || !password) {
      showError('Please enter both email and password.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Authenticating...';
    }

    try {
      await adminSignIn(email, password);
      
      const urlParams = new URLSearchParams(window.location.search);
      const returnUrl = urlParams.get('returnUrl') || '/admin/dashboard.html';
      window.location.href = returnUrl;
    } catch (err) {
      showError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to Portal';
      }
    }
  });

  function showError(msg) {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.style.display = 'block';
    } else {
      alert(msg);
    }
  }
}
