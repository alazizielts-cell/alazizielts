import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../api/client';
import { getAdminRole, authHeaders } from '../api/adminRole';
import '../styles/adminLayout.css';

const NAV_ITEMS = [
  {
    key: 'tests',
    label: 'Mock Tests',
    path: '/admin/tests',
    superOnly: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 9h8M8 13h5" />
      </svg>
    ),
  },
  {
    key: 'seats',
    label: 'Mock joylar',
    path: '/admin/seats',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M9.5 10l1.8 1.8 3.4-3.6" />
      </svg>
    ),
  },
  {
    key: 'results',
    label: 'Results',
    path: '/admin/dashboard',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" /><path d="M18.7 8l-5.1 5.1-2.8-2.8L7 14" />
      </svg>
    ),
  },
  {
    key: 'stats',
    label: 'Statistics',
    path: '/admin/stats',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="12" width="4" height="8" /><rect x="10" y="7" width="4" height="13" /><rect x="17" y="3" width="4" height="17" />
      </svg>
    ),
  },
  {
    key: 'settings',
    label: 'Settings',
    path: '/admin/settings',
    superOnly: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

const SUPER_ONLY_PATHS = ['/admin/tests', '/admin/settings'];

export default function AdminLayout({ children, title, subtitle, backTo }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState(getAdminRole());
  const [fullAccess, setFullAccess] = useState(false);
  const [examOpen, setExamOpen] = useState(null);
  const username = localStorage.getItem('admin_username') || 'admin';

  useEffect(() => {
    if (!localStorage.getItem('admin_token')) return;
    api.get('/admin/me', { headers: authHeaders() })
      .then((res) => {
        localStorage.setItem('admin_role', res.data.role);
        localStorage.setItem('admin_username', res.data.username);
        setRole(res.data.role);
        setFullAccess(res.data.full_access === true);
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('admin_token');
          navigate('/admin/login');
        }
      });
    api.get('/admin/settings', { headers: authHeaders() })
      .then((res) => setExamOpen(res.data.exam_open))
      .catch(() => setExamOpen(null));
  }, [location.pathname]);

  useEffect(() => {
    if (role !== 'super' && SUPER_ONLY_PATHS.some((path) => location.pathname.startsWith(path))) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [role, location.pathname]);

  function handleLogout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_username');
    localStorage.removeItem('admin_role');
    navigate('/admin/login');
  }

  const isResultsActive = location.pathname.startsWith('/admin/dashboard') || location.pathname.startsWith('/admin/attempt');
  const isStatsActive = location.pathname.startsWith('/admin/stats');
  const isTestsActive = location.pathname.startsWith('/admin/tests');
  const activeMap = { seats: location.pathname.startsWith('/admin/seats'), tests: isTestsActive, results: isResultsActive, stats: isStatsActive, settings: location.pathname.startsWith('/admin/settings') };
  const visibleItems = NAV_ITEMS.filter((item) => !item.superOnly || role === 'super');

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <div className="admin-sidebar-logo-mark">
            <img src="/brand/logo.png" alt="AL-AZIZ Academy logo" />
          </div>
          <div>
            <div className="admin-sidebar-logo">AL-AZIZ<span>.</span></div>
            <div className="admin-sidebar-tag">ACADEMY ADMIN</div>
          </div>
        </div>

        <nav className="admin-sidebar-nav">
          {visibleItems.map((item) => (
            <button
              key={item.key}
              className={`admin-nav-item ${activeMap[item.key] ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        {examOpen != null && (
          <button
            type="button"
            className={`admin-exam-status ${examOpen ? 'open' : 'closed'}`}
            onClick={() => role === 'super' && navigate('/admin/settings')}
            title={role === 'super' ? 'Change in Settings' : ''}
          >
            <span className="admin-exam-dot" />
            {examOpen ? 'Exam is OPEN' : 'Exam is CLOSED'}
          </button>
        )}

        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-user">
            <div className="admin-sidebar-avatar">{username.slice(0, 1).toUpperCase()}</div>
            <div>
              <div className="admin-sidebar-username">{username}</div>
              <div className="admin-sidebar-role">{fullAccess ? 'Hidden admin' : role === 'super' ? 'Main admin' : 'Viewer (read only)'}</div>
            </div>
          </div>
          <button className="admin-sidebar-logout" onClick={handleLogout}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Log out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-main-header">
          {backTo && (
            <button className="admin-back-link" onClick={() => navigate(backTo)}>
              ← Back to results
            </button>
          )}
          <div className="admin-main-title">{title}</div>
          {subtitle && <div className="admin-main-subtitle">{subtitle}</div>}
        </div>
        <div className="admin-main-body">
          {children}
        </div>
      </main>
    </div>
  );
}
