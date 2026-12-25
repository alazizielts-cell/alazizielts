import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import AdminLayout from '../components/AdminLayout';
import BotPhotoPicker from '../components/BotPhotoPicker';
import { isSuperAdmin } from '../api/adminRole';
import '../styles/admin.css';
import '../styles/adminSettings.css';
import '../styles/attemptDetail.css';

function formatStudentAnswer(raw) {
  if (raw == null || raw === '' || raw === 'null' || raw === '""') return '—';
  // multi-select answers are stored as a JSON array string, e.g. ["A","D"]
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.filter(Boolean).join(', ') || '—';
    } catch (e) {
      // fall through to plain text
    }
  }
  return raw;
}

function formatCorrectAnswer(raw) {
  if (raw == null || raw === 'TBD') return 'Not entered yet';
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr.join(', ');
    } catch (e) {
      // fall through
    }
  }
  return raw;
}

function SectionTable({ title, answers }) {
  if (answers.length === 0) return null;
  const correctCount = answers.filter((a) => a.is_correct).length;

  return (
    <div className="detail-card">
      <div className="detail-card-header">
        <div className="detail-card-title">{title}</div>
        <div className="detail-card-score">{correctCount} / {answers.length} correct</div>
      </div>
      <table className="detail-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Question</th>
            <th>Correct answer</th>
            <th>Student's answer</th>
            <th>Result</th>
          </tr>
        </thead>
        <tbody>
          {answers.map((a) => (
            <tr key={a.id} className={a.is_correct ? 'row-correct' : 'row-incorrect'}>
              <td className="detail-qnum">{a.question_number}</td>
              <td className="detail-qtext">{a.question_text || '—'}</td>
              <td>{formatCorrectAnswer(a.correct_answer)}</td>
              <td>{formatStudentAnswer(a.student_answer)}</td>
              <td className="detail-result">
                {a.is_correct ? <span className="tick-good">✓</span> : <span className="tick-bad">✗</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const BAND_OPTIONS = [];
for (let b = 0; b <= 9; b += 0.5) BAND_OPTIONS.push(b);

const AI_STATUS_TEXT = {
  pending: 'AI grading is queued. The band and feedback appear here in a few seconds.',
  grading: 'AI is grading this Writing now…',
  failed: 'AI grading failed. It is retried automatically every minute (up to 5 times), or press "Grade with AI".',
  manual: 'Writing band was set by the teacher.',
};

function CriteriaRow({ criteria }) {
  const entries = Object.entries(criteria || {});
  if (!entries.length) return null;
  return (
    <div className="ai-criteria">
      {entries.map(([key, value]) => (
        <span key={key} className="ai-criterion"><b>{key}</b> {Number(value).toFixed(1)}</span>
      ))}
    </div>
  );
}

function TopicCheck({ onTopic, note }) {
  if (onTopic == null && !note) return null;
  return (
    <div className={`ai-topic ${onTopic === false ? 'off' : 'on'}`}>
      <b>{onTopic === false ? '✗ Off topic' : '✓ On topic'}</b>{note ? ` — ${note}` : ''}
    </div>
  );
}

function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

export default function AttemptDetail() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const canEdit = isSuperAdmin();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [sex, setSex] = useState('');
  const [school, setSchool] = useState('');
  const [className, setClassName] = useState('');
  const [savingCandidate, setSavingCandidate] = useState(false);
  const [candidateMessage, setCandidateMessage] = useState('');
  const [certificateReleased, setCertificateReleased] = useState(false);
  const [writingPrompts, setWritingPrompts] = useState(null);
  const [writingDraft, setWritingDraft] = useState({ task1: '', task2: '' });
  const [writingBusy, setWritingBusy] = useState('');
  const [writingMessage, setWritingMessage] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMessage, setPhotoMessage] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    api.get(`/attempts/${attemptId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setData(res.data);
        setCandidateId(res.data.attempt.candidate_id || '');
        setSex(res.data.attempt.sex || '');
        setSchool(res.data.attempt.school || '');
        setClassName(res.data.attempt.class_name || '');
        setCertificateReleased(Boolean(res.data.attempt.certificate_released));
        setWritingDraft({
          task1: res.data.attempt.writing_task1_band != null ? String(Number(res.data.attempt.writing_task1_band)) : '',
          task2: res.data.attempt.writing_task2_band != null ? String(Number(res.data.attempt.writing_task2_band)) : '',
        });
        if (res.data.attempt.has_photo) loadPhoto();
        api.get(`/tests/${res.data.attempt.test_id}/writing-prompts`)
          .then((promptRes) => setWritingPrompts(promptRes.data.prompts))
          .catch(() => setWritingPrompts(null));
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('admin_token');
          navigate('/admin/login');
        } else {
          setError('Could not load this attempt.');
        }
      })
      .finally(() => setLoading(false));
  }, [attemptId]);

  // While AI is grading, refresh this page's data every 5 seconds so the band appears by itself.
  const gradingStatus = data?.attempt?.writing_grading_status;
  useEffect(() => {
    if (!['pending', 'grading'].includes(gradingStatus)) return undefined;
    const timer = window.setInterval(() => {
      const token = localStorage.getItem('admin_token');
      api.get(`/attempts/${attemptId}`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          setData(res.data);
          if (!['pending', 'grading'].includes(res.data.attempt.writing_grading_status)) applyWritingResult(res.data.attempt);
        })
        .catch(() => {});
    }, 5000);
    return () => window.clearInterval(timer);
  }, [gradingStatus, attemptId]);

  async function saveCandidateDetails() {
    if (!candidateId.trim() || !sex) {
      setCandidateMessage('Candidate ID and Sex are required.');
      return;
    }
    const token = localStorage.getItem('admin_token');
    setSavingCandidate(true);
    setCandidateMessage('');
    try {
      const res = await api.patch(`/attempts/${attemptId}/candidate-details`, {
        candidate_id: candidateId,
        sex,
        school,
        class_name: className,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setCandidateId(res.data.candidate_id);
      setData((current) => ({
        ...current,
        attempt: { ...current.attempt, candidate_id: res.data.candidate_id, sex: res.data.sex, school: res.data.school, class_name: res.data.class_name, certificate_released: 0 },
      }));
      setCertificateReleased(false);
      setCandidateMessage('Candidate details saved.');
    } catch (err) {
      setCandidateMessage(err.response?.data?.error || 'Could not save candidate details.');
    } finally {
      setSavingCandidate(false);
    }
  }

  function loadPhoto() {
    const token = localStorage.getItem('admin_token');
    api.get(`/attempts/${attemptId}/photo`, { responseType: 'blob', headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setPhotoUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(res.data); }))
      .catch(() => setPhotoUrl(null));
  }

  // Shrink the photo in the browser so uploads stay small (max 600px, JPEG).
  function resizeImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('This file is not an image.'));
        img.onload = () => {
          const scale = Math.min(1, 600 / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) savePhoto(file);
  }

  async function savePhoto(file) {
    setPhotoBusy(true);
    setPhotoMessage('');
    try {
      const image = await resizeImage(file);
      const token = localStorage.getItem('admin_token');
      await api.put(`/attempts/${attemptId}/photo`, { image }, { headers: { Authorization: `Bearer ${token}` } });
      loadPhoto();
      setPhotoMessage('Photo saved. It will appear on the certificate.');
    } catch (err) {
      setPhotoMessage(err.response?.data?.error || err.message || 'Could not upload the photo.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    if (!window.confirm('Remove the photo from this certificate?')) return;
    setPhotoBusy(true);
    try {
      const token = localStorage.getItem('admin_token');
      await api.delete(`/attempts/${attemptId}/photo`, { headers: { Authorization: `Bearer ${token}` } });
      setPhotoUrl((old) => { if (old) URL.revokeObjectURL(old); return null; });
      setPhotoMessage('Photo removed.');
    } catch (err) {
      setPhotoMessage(err.response?.data?.error || 'Could not remove the photo.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function applyWritingResult(result) {
    setData((current) => ({
      ...current,
      attempt: { ...current.attempt, ...result, certificate_released: 0 },
    }));
    setCertificateReleased(false);
    setWritingDraft({
      task1: result.writing_task1_band != null ? String(Number(result.writing_task1_band)) : '',
      task2: result.writing_task2_band != null ? String(Number(result.writing_task2_band)) : '',
    });
  }

  async function saveWritingBands() {
    const token = localStorage.getItem('admin_token');
    setWritingBusy('save');
    setWritingMessage('');
    try {
      const res = await api.patch(`/attempts/${attemptId}/writing-band`, {
        task1_band: Number(writingDraft.task1),
        task2_band: Number(writingDraft.task2),
      }, { headers: { Authorization: `Bearer ${token}` } });
      applyWritingResult(res.data);
      setWritingMessage(`Saved. Writing band: ${Number(res.data.writing_band).toFixed(1)}`);
    } catch (err) {
      setWritingMessage(err.response?.data?.error || 'Could not save the Writing bands.');
    } finally {
      setWritingBusy('');
    }
  }

  async function regradeWithAi() {
    const token = localStorage.getItem('admin_token');
    setWritingBusy('ai');
    setWritingMessage('');
    try {
      const res = await api.post(`/attempts/${attemptId}/grade-writing`, {}, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 120000,
      });
      const fresh = await api.get(`/attempts/${attemptId}`, { headers: { Authorization: `Bearer ${token}` } });
      setData(fresh.data);
      applyWritingResult(fresh.data.attempt);
      setWritingMessage(res.data?.writing_band != null ? `AI graded: ${Number(res.data.writing_band).toFixed(1)}` : 'AI grading finished.');
    } catch (err) {
      setWritingMessage(err.response?.data?.error || 'AI grading failed. Check the OpenAI key and balance.');
    } finally {
      setWritingBusy('');
    }
  }

  async function deleteAttempt() {
    const name = data?.attempt?.full_name || 'this student';
    if (!window.confirm(`Delete the attempt of ${name}? All answers and scores will be removed. This cannot be undone.`)) return;
    const token = localStorage.getItem('admin_token');
    setDeleting(true);
    try {
      await api.delete(`/attempts/${attemptId}`, { headers: { Authorization: `Bearer ${token}` } });
      navigate('/admin/dashboard');
    } catch (err) {
      window.alert(err.response?.data?.error || 'Could not delete the attempt.');
      setDeleting(false);
    }
  }

  async function releaseCertificate() {
    const token = localStorage.getItem('admin_token');
    setCandidateMessage('');
    try {
      await api.patch(`/attempts/${attemptId}/release-certificate`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCertificateReleased(true);
      setCandidateMessage('Certificate released. The student can now download it with their recovery code.');
    } catch (err) {
      setCandidateMessage(err.response?.data?.error || 'Could not release the certificate.');
    }
  }

  async function downloadCertificate() {
    const token = localStorage.getItem('admin_token');
    try {
      const res = await api.get(`/attempts/${attemptId}/certificate`, {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${token}` },
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `AL-AZIZ-TRF-${candidateId || attemptId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setCandidateMessage(err.response?.data?.error || 'Could not generate the certificate.');
    }
  }

  if (loading) {
    return (
      <AdminLayout title="Loading..." backTo="/admin/dashboard">
        <div className="admin-empty">Loading...</div>
      </AdminLayout>
    );
  }
  if (error || !data) {
    return (
      <AdminLayout title="Attempt not found" backTo="/admin/dashboard">
        <div className="error-text">{error || 'Attempt not found.'}</div>
      </AdminLayout>
    );
  }

  const { attempt, answers } = data;
  const listeningAnswers = answers.filter((a) => a.section === 'listening');
  const readingAnswers = answers.filter((a) => a.section === 'reading');
  const feedback = attempt.writing_feedback;

  return (
    <AdminLayout
      title={attempt.full_name}
      subtitle={`${attempt.test_title} · Born ${attempt.birth_date ? new Date(attempt.birth_date).toLocaleDateString('en-GB') : (attempt.birth_year || '—')} · Started ${new Date(attempt.started_at).toLocaleString('en-GB')}`}
      backTo="/admin/dashboard"
    >
      <div className="admin-stats">
        <div className="stat-card resume-detail-card">
          <div className="stat-value resume-detail-code">{attempt.resume_code ? `${attempt.resume_code.slice(0, 3)} ${attempt.resume_code.slice(3)}` : '—'}</div>
          <div className="stat-label">Recovery code</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{attempt.listening_score != null ? attempt.listening_score : '—'}<span className="stat-value-sub">/40</span></div>
          <div className="stat-label">Listening ({attempt.listening_band ?? '—'})</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{attempt.reading_score != null ? attempt.reading_score : '—'}<span className="stat-value-sub">/40</span></div>
          <div className="stat-label">Reading ({attempt.reading_band ?? '—'})</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{attempt.writing_band != null ? Number(attempt.writing_band).toFixed(1) : '—'}</div>
          <div className="stat-label">Writing band</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{attempt.speaking_band != null ? Number(attempt.speaking_band).toFixed(1) : '—'}</div>
          <div className="stat-label">Speaking band</div>
        </div>
        <div className="stat-card">
          <div className="stat-value accent">{attempt.overall_band != null ? Number(attempt.overall_band).toFixed(1) : '—'}</div>
          <div className="stat-label">Overall band</div>
        </div>
      </div>

      <div className="detail-card candidate-admin-card">
        <div className="detail-card-header">
          <div>
            <div className="detail-card-title">Certificate candidate details</div>
            <div className="candidate-admin-help">The student enters their names. Candidate ID and Sex are completed by the administrator.</div>
          </div>
          {attempt.status === 'completed' && (
            <button
              className="candidate-download-btn"
              onClick={downloadCertificate}
              disabled={attempt.speaking_band == null || !candidateId || !sex}
              title={attempt.speaking_band == null ? 'Enter a Speaking band first' : (!candidateId || !sex ? 'Save Candidate ID and Sex first' : '')}
            >
              Download certificate
            </button>
          )}
        </div>

        <div className="candidate-photo-row">
          <div className="candidate-photo-box">
            {photoUrl ? <img src={photoUrl} alt="Candidate" /> : <span>CANDIDATE<br />PHOTO</span>}
          </div>
          <div className="candidate-photo-side">
            <div className="candidate-photo-title">Photo on the certificate</div>
            <div className="candidate-admin-help">JPG or PNG. It is resized automatically and printed in the photo box of the Test Report Form.</div>
            {canEdit && (
              <div className="candidate-photo-actions">
                <label className={`candidate-save-btn candidate-photo-upload ${photoBusy ? 'busy' : ''}`}>
                  {photoBusy ? 'Uploading…' : photoUrl ? 'Change photo' : 'Upload photo'}
                  <input type="file" accept="image/jpeg,image/png" onChange={handlePhotoChange} disabled={photoBusy} hidden />
                </label>
                {photoUrl && <button type="button" className="admin-tool-btn danger" onClick={removePhoto} disabled={photoBusy}>Remove</button>}
              </div>
            )}
            {photoMessage && <div className="candidate-admin-message">{photoMessage}</div>}
          </div>
        </div>

        {canEdit && <BotPhotoPicker attemptId={attemptId} busy={photoBusy} onPick={savePhoto} />}

        <div className="candidate-admin-grid">
          <label>
            <span>Family Name</span>
            <input value={attempt.family_name || attempt.full_name || ''} readOnly />
          </label>
          <label>
            <span>First Name(s)</span>
            <input value={attempt.first_name || attempt.full_name || ''} readOnly />
          </label>
          <label>
            <span>Candidate ID</span>
            <input
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value.toUpperCase())}
              placeholder="e.g. AZ170001"
              maxLength={30}
              readOnly={!canEdit}
            />
          </label>
          <label>
            <span>Sex (M/F)</span>
            <select value={sex} onChange={(e) => setSex(e.target.value)} disabled={!canEdit}>
              <option value="">Select...</option>
              <option value="M">M</option>
              <option value="F">F</option>
            </select>
          </label>
          <label>
            <span>School</span>
            <input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="e.g. School No. 12" maxLength={80} readOnly={!canEdit} />
          </label>
          <label>
            <span>Class</span>
            <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="e.g. 7th grade" maxLength={40} readOnly={!canEdit} />
          </label>
          <label>
            <span>First Language</span>
            <input value="UZBEK" readOnly />
          </label>
        </div>
        {canEdit && <div className="candidate-admin-actions">
          <button className="candidate-save-btn" onClick={saveCandidateDetails} disabled={savingCandidate}>
            {savingCandidate ? 'Saving...' : 'Save candidate details'}
          </button>
          <button
            className={`candidate-release-btn ${certificateReleased ? 'released' : ''}`}
            onClick={releaseCertificate}
            disabled={certificateReleased || attempt.status !== 'completed' || attempt.speaking_band == null || !candidateId || !sex}
          >
            {certificateReleased ? 'Released to student' : 'Release certificate to student'}
          </button>
          {candidateMessage && <span className="candidate-admin-message">{candidateMessage}</span>}
        </div>}
      </div>

      <SectionTable title="Listening — question by question" answers={listeningAnswers} />
      <SectionTable title="Reading — question by question" answers={readingAnswers} />

      {(attempt.writing_task1_text || attempt.writing_task2_text) && (
        <div className="detail-card">
          <div className="detail-card-header">
            <div className="detail-card-title">Writing</div>
            {attempt.writing_band != null && (
              <div className="detail-card-score">Overall Writing band: {Number(attempt.writing_band).toFixed(1)}</div>
            )}
          </div>
          {AI_STATUS_TEXT[attempt.writing_grading_status] && attempt.writing_grading_status !== 'graded' && (
            <div className={`ai-status-banner ${attempt.writing_grading_status}`}>
              {AI_STATUS_TEXT[attempt.writing_grading_status]}
              {attempt.writing_grading_status === 'failed' && attempt.writing_grading_error && <div className="ai-status-error">{attempt.writing_grading_error}</div>}
              {attempt.writing_grading_status === 'pending' && attempt.writing_grading_error && <div className="ai-status-error">{attempt.writing_grading_error}</div>}
            </div>
          )}

          <div className="writing-block">
            <div className="writing-block-header">
              <span>Task 1</span>
              {attempt.writing_task1_band != null && <span className="band-pill">{Number(attempt.writing_task1_band).toFixed(1)}</span>}
            </div>
            {writingPrompts?.task1 && <div className="writing-block-prompt"><b>Task:</b> {writingPrompts.task1}</div>}
            <div className="writing-block-words">{countWords(attempt.writing_task1_text)} words</div>
            <div className="writing-block-text">{attempt.writing_task1_text || '(No response submitted.)'}</div>
            <TopicCheck onTopic={feedback?.task1_on_topic} note={feedback?.task1_topic_note} />
            <CriteriaRow criteria={feedback?.task1_criteria} />
            {feedback?.task1_feedback && (
              <div className="writing-block-feedback"><b>AI feedback:</b> {feedback.task1_feedback}</div>
            )}
          </div>

          <div className="writing-block">
            <div className="writing-block-header">
              <span>Task 2</span>
              {attempt.writing_task2_band != null && <span className="band-pill">{Number(attempt.writing_task2_band).toFixed(1)}</span>}
            </div>
            {writingPrompts?.task2 && <div className="writing-block-prompt"><b>Task:</b> {writingPrompts.task2}</div>}
            <div className="writing-block-words">{countWords(attempt.writing_task2_text)} words</div>
            <div className="writing-block-text">{attempt.writing_task2_text || '(No response submitted.)'}</div>
            <TopicCheck onTopic={feedback?.task2_on_topic} note={feedback?.task2_topic_note} />
            <CriteriaRow criteria={feedback?.task2_criteria} />
            {feedback?.task2_feedback && (
              <div className="writing-block-feedback"><b>AI feedback:</b> {feedback.task2_feedback}</div>
            )}
          </div>

          {feedback?.key_errors?.length > 0 && (
            <div className="ai-errors">
              <div className="ai-errors-title">Key language mistakes</div>
              {feedback.key_errors.map((item, index) => (
                <div className="ai-error-row" key={index}>
                  <span className="ai-error-old">{item.original}</span>
                  <span className="ai-error-arrow">→</span>
                  <span className="ai-error-new">{item.correction}</span>
                </div>
              ))}
            </div>
          )}

          {(feedback?.strengths || feedback?.improvements) && (
            <div className="writing-summary">
              {feedback?.strengths && <div><b>Strengths:</b> {feedback.strengths}</div>}
              {feedback?.improvements && <div><b>To improve:</b> {feedback.improvements}</div>}
            </div>
          )}

          {canEdit && <div className="writing-grade-panel">
            <div className="writing-grade-title">Teacher grading</div>
            <div className="writing-grade-row">
              <label>
                <span>Task 1</span>
                <select value={writingDraft.task1} onChange={(e) => setWritingDraft((d) => ({ ...d, task1: e.target.value }))}>
                  <option value="">Band…</option>
                  {BAND_OPTIONS.map((b) => <option key={b} value={String(b)}>{b.toFixed(1)}</option>)}
                </select>
              </label>
              <label>
                <span>Task 2</span>
                <select value={writingDraft.task2} onChange={(e) => setWritingDraft((d) => ({ ...d, task2: e.target.value }))}>
                  <option value="">Band…</option>
                  {BAND_OPTIONS.map((b) => <option key={b} value={String(b)}>{b.toFixed(1)}</option>)}
                </select>
              </label>
              <button
                className="candidate-save-btn"
                onClick={saveWritingBands}
                disabled={Boolean(writingBusy) || writingDraft.task1 === '' || writingDraft.task2 === ''}
              >
                {writingBusy === 'save' ? 'Saving…' : 'Save Writing bands'}
              </button>
              <button className="writing-ai-btn" onClick={regradeWithAi} disabled={Boolean(writingBusy)}>
                {writingBusy === 'ai' ? 'AI is grading…' : (attempt.writing_band != null ? 'Re-grade with AI' : 'Grade with AI')}
              </button>
            </div>
            <div className="writing-grade-hint">Writing band = (Task 1 + 2 × Task 2) ÷ 3. Saving overrides the AI score and un-releases the certificate.</div>
            {writingMessage && <div className="candidate-admin-message">{writingMessage}</div>}
          </div>}
        </div>
      )}

      {canEdit && <div className="danger-zone">
        <div>
          <div className="danger-zone-title">Delete this attempt</div>
          <div className="danger-zone-text">Use for test runs or mistaken starts. Answers and scores are removed permanently.</div>
        </div>
        <button className="danger-btn" onClick={deleteAttempt} disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete attempt'}
        </button>
      </div>}
    </AdminLayout>
  );
}
