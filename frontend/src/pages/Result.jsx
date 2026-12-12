import { useEffect, useState } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import api from '../api/client';
import '../styles/result.css';

export default function Result() {
  const navigate = useNavigate();
  const location = useLocation();
  const { attemptId } = useParams();
  const storedCode = sessionStorage.getItem(`attempt_resume_code_${attemptId}`) || '';
  const [data, setData] = useState(location.state || null);
  const [code, setCode] = useState(storedCode);
  const [loading, setLoading] = useState(Boolean(storedCode));
  const [statusError, setStatusError] = useState('');
  const [downloading, setDownloading] = useState(false);

  async function loadResult(activeCode = code) {
    const cleanCode = String(activeCode || '').replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setStatusError('Enter your complete 6-digit recovery code.');
      return;
    }
    setLoading(true);
    setStatusError('');
    try {
      const response = await api.get(`/attempts/${attemptId}/result`, { params: { code: cleanCode } });
      sessionStorage.setItem(`attempt_resume_code_${attemptId}`, cleanCode);
      setCode(cleanCode);
      setData((current) => ({ ...(current || {}), ...response.data }));
    } catch (error) {
      setStatusError(error.response?.data?.error || 'Could not load your certificate status.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const activeCode = sessionStorage.getItem(`attempt_resume_code_${attemptId}`) || '';
    if (activeCode.length !== 6) return undefined;
    let cancelled = false;
    setLoading(true);
    api.get(`/attempts/${attemptId}/result`, { params: { code: activeCode } })
      .then((response) => {
        if (!cancelled) {
          setCode(activeCode);
          setData((current) => ({ ...(current || {}), ...response.data }));
        }
      })
      .catch((error) => {
        if (!cancelled) setStatusError(error.response?.data?.error || 'Could not load your certificate status.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [attemptId]);

  async function downloadCertificate() {
    setDownloading(true);
    setStatusError('');
    try {
      const response = await api.get(`/attempts/${attemptId}/certificate/student`, {
        params: { code },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `AL-AZIZ-IELTS-Certificate-${data?.candidate_id || attemptId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setStatusError('Certificate could not be downloaded. Ask the administrator to release it, then press Refresh status.');
    } finally {
      setDownloading(false);
    }
  }

  if (!data) {
    return (
      <div className="result-screen">
        <div className="brand-title">Open your result</div>
        <div className="brand-sub">Enter the 6-digit recovery code given when your mock test started.</div>
        <div className="result-code-form">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            inputMode="numeric"
            maxLength={6}
            onKeyDown={(event) => { if (event.key === 'Enter') loadResult(); }}
          />
          <button className="certificate-btn" onClick={() => loadResult()} disabled={loading || code.length !== 6}>
            {loading ? 'Loading...' : 'Open result'}
          </button>
        </div>
        {statusError && <div className="error-text">{statusError}</div>}
        <button className="secondary-btn" onClick={() => navigate('/')}>Back to home</button>
      </div>
    );
  }

  const feedback = data.writing_feedback;

  return (
    <div className="result-screen">
      <div className="big-check">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <div className="brand-title">Mock test completed</div>
      {data.full_name && <div className="brand-sub">{data.full_name}</div>}

      {data.scores_hidden && !data.certificate_ready ? (
        <button className="secondary-btn" style={{ marginTop: 28 }} onClick={() => navigate('/')}>Back to home</button>
      ) : (<>
      {data.scores_hidden ? (
        <div className="pending-box" style={{ marginBottom: 16 }}>
          <div className="pending-title">Thank you! Your answers have been submitted.</div>
          <div className="pending-text">Your results will be shared by the administrator.</div>
        </div>
      ) : (
      <div className="result-score">
        <div className="score-item">
          <div className="score-value">{data.listening_score != null ? `${data.listening_score}/40` : '-'}</div>
          <div className="score-label">Listening</div>
        </div>
        <div className="score-divider" />
        <div className="score-item">
          <div className="score-value">{data.reading_score != null ? `${data.reading_score}/40` : '-'}</div>
          <div className="score-label">Reading</div>
        </div>
        <div className="score-divider" />
        <div className="score-item">
          <div className="score-value">{data.writing_band != null ? Number(data.writing_band).toFixed(1) : '-'}</div>
          <div className="score-label">Writing</div>
        </div>
        <div className="score-divider" />
        <div className="score-item">
          <div className="score-value">{data.speaking_band != null ? Number(data.speaking_band).toFixed(1) : '-'}</div>
          <div className="score-label">Speaking</div>
        </div>
        <div className="score-divider" />
        <div className="score-item">
          <div className="score-value accent">{data.overall_band != null ? Number(data.overall_band).toFixed(1) : '-'}</div>
          <div className="score-label">Overall</div>
        </div>
      </div>
      )}

      {!data.scores_hidden && data.writing_grading_error && (
        <div className="error-text" style={{ marginBottom: 8 }}>
          Writing could not be graded automatically. An administrator will review it.
        </div>
      )}

      {!data.scores_hidden && feedback && (
        <div className="feedback-box">
          <div className="feedback-title">Writing feedback</div>
          {data.writing_task1_band != null && <div className="feedback-row"><span className="feedback-label">Task 1 ({Number(data.writing_task1_band).toFixed(1)}):</span> {feedback.task1_feedback}</div>}
          {data.writing_task2_band != null && <div className="feedback-row"><span className="feedback-label">Task 2 ({Number(data.writing_task2_band).toFixed(1)}):</span> {feedback.task2_feedback}</div>}
          {feedback.strengths && <div className="feedback-row"><span className="feedback-label">Strengths:</span> {feedback.strengths}</div>}
          {feedback.improvements && <div className="feedback-row"><span className="feedback-label">To improve:</span> {feedback.improvements}</div>}
        </div>
      )}

      {data.certificate_ready ? (
        <div className="certificate-ready-box">
          <div className="certificate-ready-icon">PDF</div>
          <div>
            <div className="pending-title">Your certificate is ready</div>
            <div className="pending-text">Candidate ID: <b>{data.candidate_id}</b>. Download your QR-verified Test Report Form below.</div>
          </div>
          <button className="certificate-btn" onClick={downloadCertificate} disabled={downloading}>
            {downloading ? 'Preparing...' : 'Download certificate'}
          </button>
        </div>
      ) : (
        <div className="pending-box">
          <div className="pending-title">Your certificate is not released yet</div>
          <div className="pending-text">
            After the Speaking test the administrator will release your certificate. Keep your recovery code: <b>{code}</b>.
          </div>
          <button className="refresh-certificate-btn" onClick={() => loadResult()} disabled={loading}>
            {loading ? 'Checking...' : 'Refresh status'}
          </button>
        </div>
      )}

      {statusError && <div className="error-text" style={{ marginBottom: 12 }}>{statusError}</div>}
      <button className="secondary-btn" onClick={() => navigate('/')}>Back to home</button>
      </>)}
    </div>
  );
}
