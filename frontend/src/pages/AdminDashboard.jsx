import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import AdminLayout from '../components/AdminLayout';
import '../styles/admin.css';
import { mockTitle } from '../api/mockTitle';
import { isSuperAdmin } from '../api/adminRole';

const SECTION_LABELS = { listening: 'Listening', reading: 'Reading', writing: 'Writing', completed: 'Finished' };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'needs_speaking', label: 'Needs Speaking' },
  { key: 'needs_writing', label: 'Writing not graded' },
  { key: 'needs_release', label: 'Certificate not released' },
];

function matchesFilter(a, filter) {
  switch (filter) {
    case 'in_progress': return a.status !== 'completed';
    case 'completed': return a.status === 'completed';
    case 'needs_speaking': return a.status === 'completed' && a.speaking_band == null;
    case 'needs_writing': return a.status === 'completed' && a.writing_band == null;
    case 'needs_release': return a.status === 'completed' && Number(a.certificate_released) !== 1;
    default: return true;
  }
}

function csvCell(value) {
  const text = value == null ? '' : String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportCsv(rows) {
  const header = ['Name', 'Phone', 'Date of birth', 'Mock', 'Recovery code', 'Listening /40', 'Listening band', 'Reading /40', 'Reading band', 'Writing band', 'Speaking band', 'Overall band', 'Status', 'Candidate ID', 'Certificate released', 'Started', 'Finished'];
  const lines = rows.map((a) => [
    a.full_name, a.phone, a.birth_date ? new Date(a.birth_date).toLocaleDateString('en-GB') : a.birth_year,
    mockTitle(a.test_number), a.resume_code, a.listening_score, a.listening_band, a.reading_score, a.reading_band,
    a.writing_band, a.speaking_band, a.overall_band, a.status === 'completed' ? 'Completed' : 'In progress',
    a.candidate_id, Number(a.certificate_released) === 1 ? 'Yes' : 'No',
    a.started_at ? new Date(a.started_at).toLocaleString('en-GB') : '', a.finished_at ? new Date(a.finished_at).toLocaleString('en-GB') : '',
  ].map(csvCell).join(','));
  const blob = new Blob(['\ufeff' + [header.join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ielts-results-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const SPEAKING_OPTIONS = [];
for (let b = 0; b <= 9; b += 0.5) SPEAKING_OPTIONS.push(b);

export default function AdminDashboard() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gradingId, setGradingId] = useState(null);
  const [speakingDrafts, setSpeakingDrafts] = useState({});
  const [savingSpeakingId, setSavingSpeakingId] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);
  const [search, setSearch] = useState('');
  const [mockFilter, setMockFilter] = useState('all');
  const [filter, setFilter] = useState('all');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastLoaded, setLastLoaded] = useState(null);
  const navigate = useNavigate();
  const canEdit = isSuperAdmin();

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    loadAttempts(token);
  }, []);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = window.setInterval(() => {
      const token = localStorage.getItem('admin_token');
      if (token) loadAttempts(token, { quiet: true });
    }, 30000);
    return () => window.clearInterval(timer);
  }, [autoRefresh]);

  function loadAttempts(token, { quiet = false } = {}) {
    if (!quiet) setLoading(true);
    api.get('/attempts', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => { setAttempts(res.data); setLastLoaded(new Date()); setError(''); })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('admin_token');
          navigate('/admin/login');
        } else {
          setError('Could not load results.');
        }
      })
      .finally(() => setLoading(false));
  }

  async function handleRetryGrading(attemptId) {
    const token = localStorage.getItem('admin_token');
    setGradingId(attemptId);
    try {
      await api.post(`/attempts/${attemptId}/grade-writing`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadAttempts(token);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to grade writing.');
    } finally {
      setGradingId(null);
    }
  }

  async function handleSaveSpeaking(attemptId) {
    const token = localStorage.getItem('admin_token');
    const value = speakingDrafts[attemptId];
    if (value === undefined || value === '') return;
    setSavingSpeakingId(attemptId);
    try {
      await api.patch(`/attempts/${attemptId}/speaking`, { speaking_band: Number(value) }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      loadAttempts(token);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save the Speaking band.');
    } finally {
      setSavingSpeakingId(null);
    }
  }

  async function handleDownloadCertificate(attemptId) {
    const token = localStorage.getItem('admin_token');
    try {
      const res = await api.get(`/attempts/${attemptId}/certificate`, {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${token}` },
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `IELTS-Mock-Certificate-${attemptId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Could not generate the certificate for this attempt.');
    }
  }

  async function copyResumeCode(code) {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode((current) => current === code ? null : current), 1600);
    } catch {
      window.prompt('Copy this recovery code:', code);
    }
  }

  const mockOptions = useMemo(
    () => [...new Set(attempts.map((a) => a.test_number))].sort((x, y) => x - y),
    [attempts]
  );
  const visibleAttempts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = term.replace(/\D/g, '');
    return attempts.filter((a) => {
      if (mockFilter !== 'all' && String(a.test_number) !== mockFilter) return false;
      if (!matchesFilter(a, filter)) return false;
      if (!term) return true;
      return String(a.full_name || '').toLowerCase().includes(term)
        || (digits.length >= 3 && (String(a.resume_code || '').includes(digits) || String(a.phone || '').replace(/\D/g, '').includes(digits)))
        || String(a.candidate_id || '').toLowerCase().includes(term);
    });
  }, [attempts, search, mockFilter, filter]);

  const completedCount = attempts.filter((a) => a.status === 'completed').length;
  const inProgressCount = attempts.length - completedCount;
  const needsSpeakingCount = attempts.filter((a) => matchesFilter(a, 'needs_speaking')).length;
  const scoredCompleted = attempts.filter((a) => a.status === 'completed' && a.overall_band != null);
  const avgBand = scoredCompleted.length > 0
    ? (scoredCompleted.reduce((sum, a) => sum + Number(a.overall_band), 0) / scoredCompleted.length).toFixed(1)
    : '—';

  return (
    <AdminLayout title="Results" subtitle="Every mock test attempt, scored and ready to review.">
      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-value">{attempts.length}</div>
          <div className="stat-label">Total attempts</div>
        </div>
        <button type="button" className={`stat-card stat-card-btn ${filter === 'in_progress' ? 'active' : ''}`} onClick={() => setFilter(filter === 'in_progress' ? 'all' : 'in_progress')}>
          <div className="stat-value warn">{inProgressCount}</div>
          <div className="stat-label">In progress now</div>
        </button>
        <button type="button" className={`stat-card stat-card-btn ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter(filter === 'completed' ? 'all' : 'completed')}>
          <div className="stat-value">{completedCount}</div>
          <div className="stat-label">Completed</div>
        </button>
        <button type="button" className={`stat-card stat-card-btn ${filter === 'needs_speaking' ? 'active' : ''}`} onClick={() => setFilter(filter === 'needs_speaking' ? 'all' : 'needs_speaking')}>
          <div className="stat-value">{needsSpeakingCount}</div>
          <div className="stat-label">Waiting for Speaking</div>
        </button>
        <div className="stat-card">
          <div className="stat-value accent">{avgBand}</div>
          <div className="stat-label">Average band</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, phone or code…"
          />
          {search && <button type="button" className="admin-search-clear" onClick={() => setSearch('')} aria-label="Clear search">×</button>}
        </div>
        <select className="admin-select" value={mockFilter} onChange={(event) => setMockFilter(event.target.value)}>
          <option value="all">All mocks</option>
          {mockOptions.map((n) => <option key={n} value={String(n)}>{mockTitle(n)}</option>)}
        </select>
        <select className="admin-select" value={filter} onChange={(event) => setFilter(event.target.value)}>
          {FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </select>
        <div className="admin-toolbar-spacer" />
        <label className="admin-toggle" title="Reload the list every 30 seconds">
          <input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} />
          <span>Live (30s)</span>
        </label>
        <button type="button" className="admin-tool-btn" onClick={() => loadAttempts(localStorage.getItem('admin_token'))}>Refresh</button>
        <button type="button" className="admin-tool-btn primary" onClick={() => exportCsv(visibleAttempts)} disabled={!visibleAttempts.length}>Export CSV</button>
      </div>
      {!loading && attempts.length > 0 && (
        <div className="admin-result-count">
          Showing <b>{visibleAttempts.length}</b> of {attempts.length}
          {lastLoaded && <span> · updated {lastLoaded.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>}
        </div>
      )}

      {loading && <div className="admin-empty">Loading...</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && attempts.length === 0 && (
        <div className="admin-empty">No one has taken a mock test yet.</div>
      )}

      {!loading && attempts.length > 0 && visibleAttempts.length === 0 && (
        <div className="admin-empty">No attempts match these filters.</div>
      )}

      {!loading && visibleAttempts.length > 0 && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Test / started</th>
                <th>Recovery code</th>
                <th>Listening</th>
                <th>Reading</th>
                <th>Writing</th>
                <th>Speaking</th>
                <th>Overall</th>
                <th>Status</th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleAttempts.map((a) => (
                <tr key={a.attempt_id}>
                  <td className="cell-name">
                    <button type="button" className="cell-name-link" onClick={() => navigate(`/admin/attempt/${a.attempt_id}`)}>{a.full_name}</button>
                    {a.phone && <span className="cell-sub">{a.phone}</span>}
                  </td>
                  <td>
                    <span className="score-stack">
                      <span className="score-main">{mockTitle(a.test_number)}</span>
                      <span className="score-sub">{new Date(a.started_at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
                  </td>
                  <td>
                    <button className={`resume-code-pill ${copiedCode === a.resume_code ? 'copied' : ''}`} onClick={() => copyResumeCode(a.resume_code)} title="Copy recovery code">
                      <span>{a.resume_code ? `${a.resume_code.slice(0, 3)} ${a.resume_code.slice(3)}` : '—'}</span>
                      <small>{copiedCode === a.resume_code ? 'Copied' : 'Copy'}</small>
                    </button>
                  </td>
                  <td>
                    {a.listening_score != null ? (
                      <span className="score-stack">
                        <span className="score-main">{a.listening_score}/40</span>
                        <span className="score-sub">{a.listening_band ?? '—'}</span>
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    {a.reading_score != null ? (
                      <span className="score-stack">
                        <span className="score-main">{a.reading_score}/40</span>
                        <span className="score-sub">{a.reading_band ?? '—'}</span>
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    {a.writing_band != null
                      ? <span className="band-pill" title={a.writing_grading_status === 'manual' ? 'Set by teacher' : 'Graded by AI'}>{Number(a.writing_band).toFixed(1)}{a.writing_grading_status === 'manual' ? ' ✎' : ''}</span>
                      : a.has_writing && ['pending', 'grading'].includes(a.writing_grading_status)
                        ? <span className="ai-status pending" title={a.writing_grading_error || ''}>AI grading…</span>
                        : a.has_writing && a.writing_grading_status === 'failed' && !canEdit
                          ? <span className="ai-status failed" title={a.writing_grading_error || ''}>AI failed</span>
                      : a.has_writing && canEdit
                        ? (
                          <button
                            className="retry-btn"
                            onClick={() => handleRetryGrading(a.attempt_id)}
                            disabled={gradingId === a.attempt_id}
                          >
                            {gradingId === a.attempt_id ? 'Grading...' : a.writing_grading_status === 'failed' ? 'Retry AI' : 'Grade AI'}
                          </button>
                        )
                        : '—'}
                  </td>
                  <td>
                    {a.status !== 'completed' ? '—' : a.speaking_band != null ? (
                      <span className="band-pill">{Number(a.speaking_band).toFixed(1)}</span>
                    ) : !canEdit ? (
                      <span className="cell-sub">Waiting</span>
                    ) : (
                      <div className="speaking-input-row">
                        <select
                          className="speaking-select"
                          value={speakingDrafts[a.attempt_id] ?? ''}
                          onChange={(e) => setSpeakingDrafts((prev) => ({ ...prev, [a.attempt_id]: e.target.value }))}
                        >
                          <option value="">Band...</option>
                          {SPEAKING_OPTIONS.map((b) => (
                            <option key={b} value={b}>{b.toFixed(1)}</option>
                          ))}
                        </select>
                        <button
                          className="retry-btn"
                          onClick={() => handleSaveSpeaking(a.attempt_id)}
                          disabled={savingSpeakingId === a.attempt_id || !speakingDrafts[a.attempt_id]}
                        >
                          {savingSpeakingId === a.attempt_id ? '...' : 'Save'}
                        </button>
                      </div>
                    )}
                  </td>
                  <td>{a.overall_band != null ? <span className="band-pill band-pill-strong">{Number(a.overall_band).toFixed(1)}</span> : '—'}</td>
                  <td>
                    <span className={`status-pill ${a.status}`}>
                      {a.status === 'completed' ? 'Completed' : (SECTION_LABELS[a.current_section] ? `${SECTION_LABELS[a.current_section]}…` : 'In progress')}
                    </span>
                    {a.status === 'completed' && Number(a.certificate_released) === 1 && <span className="cert-flag">Cert. released</span>}
                  </td>
                  <td className="col-actions">
                    <div className="table-actions">
                      <button className="retry-btn" onClick={() => navigate(`/admin/attempt/${a.attempt_id}`)}>
                        View
                      </button>
                      {a.status === 'completed' && (
                        <button
                          className="retry-btn"
                          onClick={() => handleDownloadCertificate(a.attempt_id)}
                          disabled={a.speaking_band == null || !a.candidate_id || !a.sex}
                          title={a.speaking_band == null
                            ? 'Enter a Speaking band first'
                            : (!a.candidate_id || !a.sex ? 'Open View and save Candidate ID and Sex first' : '')}
                        >
                          Cert.
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
