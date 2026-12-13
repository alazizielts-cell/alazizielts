import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { storeAttemptSession } from '../api/client';
import { enterExamFullscreen } from '../api/fullscreen';
import BackHomeLink from '../components/BackHomeLink';
import RecoveryCodeNotice from '../components/RecoveryCodeNotice';
import '../styles/home.css';

const today = new Date();
const maxDate = today.toISOString().split('T')[0];
const minDate = '1930-01-01';

export default function StartAttempt() {
  const { testId } = useParams();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [school, setSchool] = useState('');
  const [className, setClassName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [startedAttempt, setStartedAttempt] = useState(null);

  async function handleStart() {
    if (!firstName.trim()) {
      setError('Please enter your first name.');
      return;
    }
    if (!familyName.trim()) {
      setError('Please enter your family name.');
      return;
    }
    if (!birthDate) {
      setError('Please enter your date of birth.');
      return;
    }
    if (!school.trim()) {
      setError('Please enter your school.');
      return;
    }
    if (!className.trim()) {
      setError('Please enter your class.');
      return;
    }

    setError('');
    enterExamFullscreen();
    setLoading(true);
    try {
      const res = await api.post('/attempts/start', {
        first_name: firstName.trim(),
        family_name: familyName.trim(),
        birth_date: birthDate,
        school: school.trim(),
        class_name: className.trim(),
        test_id: Number(testId),
      });
      storeAttemptSession(res.data.attempt_id, res.data.access_token, res.data.resume_code);
      setStartedAttempt(res.data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please check that the backend is running.');
      setLoading(false);
    }
  }

  if (startedAttempt) {
    return <RecoveryCodeNotice code={startedAttempt.resume_code} onContinue={async () => { await enterExamFullscreen(); navigate(`/test/${testId}/attempt/${startedAttempt.attempt_id}`); }} />;
  }

  return (
    <div className="home-screen">
      <BackHomeLink />

      <div className="brand-eyebrow">AL-AZIZ · IELTS MOCK TEST</div>
      <div className="brand-title">Before we begin</div>
      <div className="brand-sub">
        Enter your details so we can generate your Test Report certificate at the end.
      </div>

      <div className="form-box">
        <label className="form-label">First Name(s)</label>
        <input
          className="form-input"
          type="text"
          placeholder="e.g. Aziz"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleStart(); }}
          autoComplete="given-name"
          autoFocus
        />

        <label className="form-label">Family Name</label>
        <input
          className="form-input"
          type="text"
          placeholder="e.g. Karimov"
          value={familyName}
          onChange={(e) => setFamilyName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleStart(); }}
          autoComplete="family-name"
        />

        <label className="form-label">Date of birth</label>
        <input
          className="form-input"
          type="date"
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleStart(); }}
          min={minDate}
          max={maxDate}
        />

        <label className="form-label">School</label>
        <input
          className="form-input"
          type="text"
          value={school}
          onChange={(e) => setSchool(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleStart(); }}
          placeholder="e.g. School No. 12"
          maxLength={80}
        />

        <label className="form-label">Class</label>
        <input
          className="form-input"
          type="text"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleStart(); }}
          placeholder="e.g. 7th grade"
          maxLength={40}
        />
      </div>

      {error && <div className="error-text">{error}</div>}

      <button className="start-btn" onClick={handleStart} disabled={loading}>
        {loading ? 'Starting...' : 'Start Mock Test'}
      </button>

      <div className="warn-note">
        <b>Note:</b> once you press "Start Mock Test", the Listening audio loads automatically and
        begins playing right away — it cannot be paused. You'll have 35 minutes for Listening.
      </div>
    </div>
  );
}
