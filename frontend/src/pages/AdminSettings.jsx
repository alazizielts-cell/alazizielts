import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import AdminLayout from '../components/AdminLayout';
import CleanupCard from '../components/CleanupCard';
import { authHeaders } from '../api/adminRole';
import '../styles/admin.css';
import '../styles/adminSettings.css';

const ROLE_LABELS = { super: 'Main admin', staff: 'Viewer' };

export default function AdminSettings() {
  const navigate = useNavigate();
  const [examOpen, setExamOpen] = useState(null);
  const [savingExam, setSavingExam] = useState(false);
  const [users, setUsers] = useState([]);
  const [fullAccess, setFullAccess] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({ username: '', password: '', role: 'staff' });
  const [creating, setCreating] = useState(false);

  function handleAuthError(err, fallback) {
    if (err.response?.status === 401) {
      localStorage.removeItem('admin_token');
      navigate('/admin/login');
      return;
    }
    setError(err.response?.data?.error || fallback);
  }

  function loadUsers() {
    api.get('/admin/users', { headers: authHeaders() })
      .then((res) => setUsers(res.data))
      .catch((err) => handleAuthError(err, 'Could not load admin accounts.'));
  }

  useEffect(() => {
    if (!localStorage.getItem('admin_token')) {
      navigate('/admin/login');
      return;
    }
    api.get('/admin/settings', { headers: authHeaders() })
      .then((res) => setExamOpen(res.data.exam_open))
      .catch((err) => handleAuthError(err, 'Could not load settings.'));
    api.get('/admin/me', { headers: authHeaders() })
      .then((res) => setFullAccess(res.data.full_access === true))
      .catch((err) => handleAuthError(err, 'Could not load your account.'));
    loadUsers();
  }, []);

  async function toggleExam() {
    const next = !examOpen;
    if (!next && !window.confirm('Close the exam? Nobody will be able to START a new mock test. Students who already started can still continue with their code.')) return;
    setSavingExam(true);
    setError('');
    try {
      const res = await api.patch('/admin/settings', { exam_open: next }, { headers: authHeaders() });
      setExamOpen(res.data.exam_open);
      setMessage(res.data.exam_open ? 'Exam opened. Students can start mock tests.' : 'Exam closed. New mock tests cannot be started.');
    } catch (err) {
      handleAuthError(err, 'Could not change the exam status.');
    } finally {
      setSavingExam(false);
    }
  }

  async function createUser(event) {
    event.preventDefault();
    setCreating(true);
    setError('');
    setMessage('');
    try {
      await api.post('/admin/users', form, { headers: authHeaders() });
      setMessage(`Account "${form.username}" created (${ROLE_LABELS[form.role]}).`);
      setForm({ username: '', password: '', role: 'staff' });
      loadUsers();
    } catch (err) {
      handleAuthError(err, 'Could not create the account.');
    } finally {
      setCreating(false);
    }
  }

  async function resetPassword(user) {
    const password = window.prompt(`New password for "${user.username}" (at least 8 characters):`);
    if (password == null) return;
    setError('');
    try {
      await api.patch(`/admin/users/${user.id}`, { password }, { headers: authHeaders() });
      setMessage(`Password changed for "${user.username}".`);
    } catch (err) {
      handleAuthError(err, 'Could not change the password.');
    }
  }

  async function changeRole(user, role) {
    setError('');
    try {
      await api.patch(`/admin/users/${user.id}`, { role }, { headers: authHeaders() });
      setMessage(`"${user.username}" is now: ${ROLE_LABELS[role]}.`);
      loadUsers();
    } catch (err) {
      handleAuthError(err, 'Could not change the role.');
    }
  }

  async function deleteUser(user) {
    if (!window.confirm(`Delete the admin account "${user.username}"? They will be logged out immediately.`)) return;
    setError('');
    try {
      await api.delete(`/admin/users/${user.id}`, { headers: authHeaders() });
      setMessage(`Account "${user.username}" deleted.`);
      loadUsers();
    } catch (err) {
      handleAuthError(err, 'Could not delete the account.');
    }
  }

  return (
    <AdminLayout title="Settings" subtitle="Exam access and admin accounts. Only the main admin sees this page.">
      {message && <div className="settings-notice">{message}</div>}
      {error && <div className="error-text" style={{ marginBottom: 14 }}>{error}</div>}

      <section className={`settings-card exam-card ${examOpen ? 'open' : examOpen === false ? 'closed' : ''}`}>
        <div className="exam-card-text">
          <div className="settings-eyebrow">Exam access</div>
          <div className="settings-title">
            {examOpen == null ? 'Loading…' : examOpen ? 'Mock tests are OPEN' : 'Mock tests are CLOSED'}
          </div>
          <div className="settings-text">
            {examOpen
              ? 'Students can start a new mock test from the home page.'
              : 'Nobody can start a new mock test. Students who already started can still continue with their recovery code.'}
          </div>
        </div>
        <button
          type="button"
          className={`exam-switch ${examOpen ? 'on' : ''}`}
          onClick={toggleExam}
          disabled={examOpen == null || savingExam}
          aria-pressed={Boolean(examOpen)}
        >
          <span className="exam-switch-track"><span className="exam-switch-thumb" /></span>
          <span className="exam-switch-label">{savingExam ? 'Saving…' : examOpen ? 'Open' : 'Closed'}</span>
        </button>
      </section>

      <section className="settings-card">
        <div className="settings-eyebrow">Admin accounts</div>
        <div className="settings-title">Who can log in</div>
        <div className="settings-text">
          <b>Main admin</b> runs the exams, results and certificates. <b>Viewer</b> only sees results, recovery codes, Writing texts and statistics, and cannot change, grade, release or delete anything.
        </div>

        <div className="settings-users">
          {users.map((user) => (
            <div className="settings-user" key={user.id}>
              <div className="settings-user-avatar">{user.username.slice(0, 1).toUpperCase()}</div>
              <div className="settings-user-main">
                <div className="settings-user-name">{user.username}{user.is_me && <span className="settings-you">you</span>}</div>
                <div className="settings-user-sub">Created {user.created_at ? new Date(user.created_at).toLocaleDateString('en-GB') : '—'}</div>
              </div>
              <select
                className="admin-select"
                value={user.role}
                onChange={(event) => changeRole(user, event.target.value)}
                disabled={user.is_me}
              >
                <option value="super">Main admin</option>
                <option value="staff">Viewer</option>
              </select>
              {fullAccess && <button type="button" className="admin-tool-btn" onClick={() => resetPassword(user)}>Change password</button>}
              <button type="button" className="admin-tool-btn danger" onClick={() => deleteUser(user)} disabled={user.is_me}>Delete</button>
            </div>
          ))}
        </div>

        {fullAccess && (
          <>
            <form className="settings-new-user" onSubmit={createUser}>
              <div className="settings-subtitle">Add an account</div>
              <div className="settings-form-row">
                <input
                  className="settings-input"
                  placeholder="Username"
                  value={form.username}
                  onChange={(event) => setForm((f) => ({ ...f, username: event.target.value }))}
                  autoComplete="off"
                />
                <input
                  className="settings-input"
                  type="password"
                  placeholder="Password (min 8 characters)"
                  value={form.password}
                  onChange={(event) => setForm((f) => ({ ...f, password: event.target.value }))}
                  autoComplete="new-password"
                />
                <select className="admin-select" value={form.role} onChange={(event) => setForm((f) => ({ ...f, role: event.target.value }))}>
                  <option value="staff">Viewer</option>
                  <option value="super">Main admin</option>
                </select>
                <button type="submit" className="admin-tool-btn primary" disabled={creating || !form.username || form.password.length < 8}>
                  {creating ? 'Creating…' : 'Create account'}
                </button>
              </div>
            </form>
            <div className="settings-hint">The main admin from the server settings (ADMIN_USERNAME / ADMIN_PASSWORD) always stays a main admin; change its password there.</div>
          </>
        )}
      </section>

      {fullAccess && <CleanupCard onDone={(text) => { setMessage(text); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
    </AdminLayout>
  );
}
