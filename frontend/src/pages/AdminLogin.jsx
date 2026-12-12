import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import BackHomeLink from '../components/BackHomeLink';
import '../styles/home.css';
import '../styles/admin.css';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/admin/login', { username, password });
      localStorage.setItem('admin_token', res.data.token);
      localStorage.setItem('admin_username', res.data.username);
      localStorage.setItem('admin_role', res.data.role || 'super');
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-screen">
      <BackHomeLink />

      <div className="admin-login-icon">
        <img src="/brand/logo.png" alt="AL-AZIZ Academy logo" />
      </div>
      <div className="brand-eyebrow">AL-AZIZ · ADMIN PANEL</div>
      <div className="brand-title">Admin login</div>

      <form className="form-box" onSubmit={handleLogin}>
        <label className="form-label">Username</label>
        <input className="form-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin" autoFocus />

        <label className="form-label">Password</label>
        <input className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />

        {error && <div className="error-text">{error}</div>}

        <button className="start-btn" type="submit" disabled={loading} style={{ marginTop: 20, width: '100%' }}>
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <div className="warn-note">
        Use the administrator credentials configured for this deployment.
      </div>
    </div>
  );
}
