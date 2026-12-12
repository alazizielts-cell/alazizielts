import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { storeAttemptSession } from '../api/client';
import { enterExamFullscreen } from '../api/fullscreen';
import { attemptRoute } from '../api/attemptProgress';
import ResumeCodeModal from '../components/ResumeCodeModal';
import '../styles/home.css';

export default function Home() {
  const [hasActiveTests, setHasActiveTests] = useState(false);
  const [examOpen, setExamOpen] = useState(true);
  const [choosingTest, setChoosingTest] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [brandHovered, setBrandHovered] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/tests/status')
      .then((res) => setExamOpen(res.data.exam_open !== false))
      .catch(() => setExamOpen(true));
    api.get('/tests')
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setHasActiveTests(true);
        } else {
          setLoadError('No mock tests are available yet.');
        }
      })
      .catch(() => setLoadError('Could not load mock tests. Please check that the backend is running.'));
  }, []);

  async function handleStartClick() {
    if (!hasActiveTests || choosingTest || !examOpen) return;
    setChoosingTest(true);
    setLoadError('');
    try {
      const res = await api.get('/tests/random');
      navigate(`/start/${res.data.id}`);
    } catch (error) {
      if (error.response?.data?.exam_closed) setExamOpen(false);
      setLoadError(error.response?.data?.error || 'Could not choose an active mock test.');
      setChoosingTest(false);
    }
  }

  async function handleResume(code) {
    enterExamFullscreen();
    setResumeLoading(true);
    setResumeError('');
    try {
      const response = await api.post('/attempts/resume', { code });
      storeAttemptSession(response.data.attempt_id, response.data.access_token, response.data.resume_code);
      navigate(attemptRoute(response.data));
    } catch (error) {
      setResumeError(error.response?.data?.error || 'Could not restore this mock test.');
      setResumeLoading(false);
    }
  }

  return (
    <div className="landing-screen">
      <nav className="landing-nav">
        <div
          className="landing-brand"
          onMouseEnter={() => setBrandHovered(true)}
          onMouseLeave={() => setBrandHovered(false)}
        >
          <div className="landing-logo-mark">
            <img src="/brand/logo.png" alt="AL-AZIZ Academy logo" />
          </div>
          <div className="landing-logo-text">
            {brandHovered ? (
              <span className="landing-logo-line1 landing-logo-swap">MOCK IELTS</span>
            ) : (
              <>
                <span className="landing-logo-line1">AL-AZIZ</span>
                <span className="landing-logo-line2">ACADEMY</span>
              </>
            )}
          </div>
        </div>
        <a className="landing-nav-link" href="/admin/login">Admin login</a>
      </nav>

      <header className="landing-hero">
        <div className="landing-hero-blob" aria-hidden="true" />

        <div className="brand-eyebrow">AL-AZIZ ACADEMY MOCK TEST PLATFORM</div>
        <h1 className="landing-title">
          Prepare for the<br /><span className="landing-title-accent">IELTS MOCK EXAM</span>
        </h1>
        <p className="landing-sub">
          AL-AZIZ Academy's mock platform delivers a realistic, computer-based IELTS exam.
          Get automatic scoring, AI-graded Writing feedback, and prepare with confidence
          for your official test day.
        </p>

        {!examOpen && (
          <div className="exam-closed-banner">
            <b>Mock tests are closed right now.</b> Please wait for the administrator to open them.
            If you already started a test, press <b>Continue with Code</b>.
          </div>
        )}
        {loadError && examOpen && <div className="error-text" style={{ marginTop: 16 }}>{loadError}</div>}

        <div className="landing-hero-actions">
          <button className="hero-btn-primary" onClick={handleStartClick} disabled={!hasActiveTests || choosingTest || !examOpen}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" /><path d="M2 8h20" /><circle cx="6" cy="6" r="0.5" fill="currentColor" />
            </svg>
            {!examOpen ? 'Mock tests closed' : choosingTest ? 'Choosing a test...' : 'Browse Mock Tests'}
          </button>
          <button className="hero-btn-secondary resume-hero-btn" type="button" onClick={() => { setResumeError(''); setResumeOpen(true); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" />
            </svg>
            Continue with Code
          </button>
          <a className="hero-btn-secondary" href="/admin/login">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Admin Login
          </a>
        </div>

        <div className="landing-features">
          <div className="landing-feature">
            <div className="landing-feature-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15.5 14" />
              </svg>
            </div>
            <div className="landing-feature-title">Real exam timing</div>
            <div className="landing-feature-text">35 minutes for Listening; 60 minutes for Reading and Writing — exam-style timing.</div>
          </div>
          <div className="landing-feature">
            <div className="landing-feature-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <div className="landing-feature-title">Instant scoring</div>
            <div className="landing-feature-text">Listening and Reading are graded the moment you submit.</div>
          </div>
          <div className="landing-feature">
            <div className="landing-feature-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z" />
              </svg>
            </div>
            <div className="landing-feature-title">AI-graded Writing</div>
            <div className="landing-feature-text">Both tasks are assessed against real IELTS band descriptors.</div>
          </div>
        </div>
      </header>
      <ResumeCodeModal
        open={resumeOpen}
        onClose={() => setResumeOpen(false)}
        onSubmit={handleResume}
        loading={resumeLoading}
        error={resumeError}
      />
    </div>
  );
}
