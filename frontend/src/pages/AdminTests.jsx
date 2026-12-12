import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import AdminLayout from '../components/AdminLayout';
import '../styles/adminTests.css';

export default function AdminTests() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [updatedId, setUpdatedId] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadTests = useCallback(async (token) => {
    setLoading(true);
    try {
      const res = await api.get('/tests/admin/all', { headers: { Authorization: `Bearer ${token}` } });
      setTests(res.data);
    } catch (requestError) {
      if (requestError.response?.status === 401) navigate('/admin/login');
      else setError('Could not load mock tests.');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    loadTests(token);
  }, [loadTests, navigate]);

  async function toggleTest(test) {
    const token = localStorage.getItem('admin_token');
    const nextActive = !test.is_active;
    setSavingId(test.id);
    setError('');
    try {
      await api.patch(`/tests/admin/${test.id}/active`, { is_active: nextActive }, { headers: { Authorization: `Bearer ${token}` } });
      setTests((current) => current.map((item) => item.id === test.id ? { ...item, is_active: nextActive ? 1 : 0 } : item));
      setUpdatedId(test.id);
      window.setTimeout(() => setUpdatedId((current) => current === test.id ? null : current), 1800);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not update the mock test.');
    } finally {
      setSavingId(null);
    }
  }

  const activeCount = tests.filter((test) => Boolean(test.is_active)).length;
  const disabledCount = tests.length - activeCount;

  return (
    <AdminLayout title="Mock Tests" subtitle="Control which tests students receive from Browse Mock Tests.">
      <section className="admin-tests-overview">
        <div className="admin-tests-overview-copy">
          <span className="admin-tests-kicker">TEST AVAILABILITY</span>
          <h2>Mock test distribution</h2>
          <p>
            Active tests participate in random selection. Disabled tests stay safely hidden from students.
          </p>
        </div>
        <div className="admin-tests-counts" aria-label="Mock test summary">
          <div className="admin-tests-count active-count">
            <strong>{activeCount}</strong>
            <span>Active</span>
          </div>
          <div className="admin-tests-count">
            <strong>{disabledCount}</strong>
            <span>Disabled</span>
          </div>
        </div>
      </section>

      <div className={`admin-tests-notice ${activeCount === 0 ? 'warning' : ''}`} role="status">
        <span className="admin-tests-notice-icon" aria-hidden="true">
          {activeCount === 0 ? '!' : '✓'}
        </span>
        <span>{activeCount === 0
          ? 'All tests are disabled. Students cannot start a mock test.'
          : activeCount === 1
            ? 'One test is active. Students will always receive that test.'
            : `${activeCount} tests are active. Browse Mock Tests will select one randomly each time.`}</span>
      </div>
      {loading && <div className="admin-empty">Loading...</div>}
      {error && <div className="error-text">{error}</div>}
      <div className="admin-tests-grid">
        {tests.map((test) => {
          const active = Boolean(test.is_active);
          return (
            <article
              className={`admin-test-card ${active ? 'active' : 'disabled'} ${savingId === test.id ? 'saving' : ''} ${updatedId === test.id ? 'just-updated' : ''}`}
              key={test.id}
            >
              <div className="admin-test-card-head">
                <div className="admin-test-index" aria-hidden="true">{String(test.test_number).padStart(2, '0')}</div>
                <div className="admin-test-heading">
                  <div className="admin-test-number">MOCK TEST {test.test_number}</div>
                  <h2>{test.title}</h2>
                </div>
                <span className={`admin-test-status ${active ? 'active' : 'disabled'}`}>
                  <span className="admin-test-status-dot" />
                  {active ? 'Active' : 'Hidden'}
                </span>
              </div>

              <div className="admin-test-sections" aria-label="Included test sections">
                <span>Listening</span>
                <span>Reading</span>
                <span>Writing</span>
              </div>

              <p className="admin-test-description">
                Complete IELTS mock · 40 Listening and 40 Reading questions
              </p>
              <div className="admin-test-card-footer">
                <div>
                  <strong>Student access</strong>
                  <span>{active ? 'Included in random selection' : 'Not shown to students'}</span>
                </div>
                <button
                  className={`admin-test-toggle ${active ? 'on' : 'off'}`}
                  onClick={() => toggleTest(test)}
                  disabled={savingId === test.id}
                  aria-pressed={active}
                  aria-label={`${active ? 'Disable' : 'Enable'} ${test.title}`}
                >
                  <span className="admin-test-toggle-track" aria-hidden="true">
                    <span className="admin-test-toggle-knob" />
                  </span>
                  <span className="admin-test-toggle-label">
                    {savingId === test.id ? 'Saving...' : active ? 'Enabled' : 'Disabled'}
                  </span>
                </button>
              </div>
              {savingId === test.id && <div className="admin-test-saving-line" />}
            </article>
          );
        })}
      </div>
    </AdminLayout>
  );
}
