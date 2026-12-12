import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import AdminLayout from '../components/AdminLayout';
import '../styles/admin.css';
import '../styles/adminStats.css';
import { mockTitle } from '../api/mockTitle';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const BAND_FILTERS = [
  { value: 'all', label: 'All bands' },
  { value: '7-9', label: '7.0 and above' },
  { value: '5.5-7', label: '5.5 – 6.5' },
  { value: '4-5.5', label: '4.0 – 5.0' },
  { value: '0-4', label: 'Below 4.0' },
  { value: 'none', label: 'Not scored yet' },
];

function formatMonthLabel(ym) {
  const [year, month] = ym.split('-');
  return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

function matchesBandFilter(band, filter) {
  if (filter === 'all') return true;
  if (filter === 'none') return band == null;
  if (band == null) return false;
  const [min, max] = filter.split('-').map(Number);
  return band >= min && band < max;
}

export default function AdminStats() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [bandFilter, setBandFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    api.get('/attempts/stats/overview', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('admin_token');
          navigate('/admin/login');
        } else {
          setError('Could not load statistics.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredStudents = useMemo(() => {
    if (!data) return [];
    const term = searchTerm.trim().toLowerCase();
    return data.students.filter((s) => {
      const nameMatches = term === '' || s.full_name.toLowerCase().includes(term);
      const bandMatches = matchesBandFilter(s.overall_band, bandFilter);
      return nameMatches && bandMatches;
    });
  }, [data, searchTerm, bandFilter]);

  if (loading) {
    return (
      <AdminLayout title="Statistics">
        <div className="admin-empty">Loading...</div>
      </AdminLayout>
    );
  }
  if (error || !data) {
    return (
      <AdminLayout title="Statistics">
        <div className="error-text">{error || 'No data available.'}</div>
      </AdminLayout>
    );
  }

  const maxMonthCount = Math.max(1, ...data.monthly.map((m) => m.count));

  return (
    <AdminLayout title="Statistics" subtitle="How students are performing across every mock test.">
      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-value">{data.total_attempts}</div>
          <div className="stat-label">Total attempts</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.completed_attempts}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.total_attempts - data.completed_attempts}</div>
          <div className="stat-label">In progress</div>
        </div>
      </div>

      <div className="detail-card">
        <div className="detail-card-header">
          <div className="detail-card-title">All students</div>
          <div className="detail-card-score">{filteredStudents.length} of {data.students.length}</div>
        </div>

        <div className="stats-toolbar">
          <div className="stats-search">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select className="stats-filter" value={bandFilter} onChange={(e) => setBandFilter(e.target.value)}>
            {BAND_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>

        {data.students.length === 0 ? (
          <div className="admin-empty">No one has taken a mock test yet.</div>
        ) : filteredStudents.length === 0 ? (
          <div className="admin-empty">No students match your search or filter.</div>
        ) : (
          <div className="admin-table-wrap" style={{ boxShadow: 'none', border: '1px solid var(--line)' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Date of birth</th>
                  <th>Test</th>
                  <th>Date submitted</th>
                  <th>Overall Band</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((s) => (
                  <tr key={s.attempt_id}>
                    <td className="cell-name">{s.full_name}</td>
                    <td>{s.birth_date ? new Date(s.birth_date).toLocaleDateString('en-GB') : (s.birth_year || '—')}</td>
                    <td>{mockTitle(s.test_number)}</td>
                    <td>
                      {s.finished_at
                        ? `${new Date(s.finished_at).toLocaleDateString('en-GB')} ${new Date(s.finished_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
                        : '—'}
                    </td>
                    <td>{s.overall_band != null ? <span className="band-pill band-pill-strong">{Number(s.overall_band).toFixed(1)}</span> : '—'}</td>
                    <td>
                      <span className={`status-pill ${s.status}`}>
                        {s.status === 'completed' ? 'Completed' : 'In progress'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="detail-card">
        <div className="detail-card-header">
          <div className="detail-card-title">Attempts by month</div>
        </div>
        {data.monthly.length === 0 ? (
          <div className="admin-empty">No attempts yet.</div>
        ) : (
          <div className="month-chart">
            {data.monthly.map((m) => (
              <div className="month-bar-row" key={m.month}>
                <div className="month-bar-label">{formatMonthLabel(m.month)}</div>
                <div className="month-bar-track">
                  <div className="month-bar-fill" style={{ width: `${(m.count / maxMonthCount) * 100}%` }} />
                </div>
                <div className="month-bar-count">{m.count}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
