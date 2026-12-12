import { useEffect, useRef, useState } from 'react';

export default function ResumeCodeModal({ open, onClose, onSubmit, loading, error }) {
  const [code, setCode] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setCode('');
    window.setTimeout(() => inputRef.current?.focus(), 80);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !loading) onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [loading, onClose, open]);

  if (!open) return null;

  function handleSubmit(event) {
    event.preventDefault();
    if (code.length === 6 && !loading) onSubmit(code);
  }

  return (
    <div className="resume-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !loading) onClose();
    }}>
      <form className="resume-modal" onSubmit={handleSubmit} role="dialog" aria-modal="true" aria-labelledby="resume-title">
        <button className="resume-modal-close" type="button" onClick={onClose} disabled={loading} aria-label="Close">×</button>
        <div className="resume-modal-icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" />
          </svg>
        </div>
        <h2 id="resume-title">Continue your mock test</h2>
        <p>Enter the six-digit code shown when the test started (or provided by the administrator). Your saved answers, timer and Listening audio position will be restored.</p>

        <label className="resume-code-label" htmlFor="resume-code">Recovery code</label>
        <input
          ref={inputRef}
          id="resume-code"
          className="resume-code-input"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          maxLength={6}
        />
        <div className="resume-digit-preview" aria-hidden="true" onClick={() => inputRef.current?.focus()}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <span className={code[index] ? 'filled' : ''} key={index}>{code[index] || '·'}</span>
          ))}
        </div>
        {error && <div className="resume-error">{error}</div>}
        <button className="resume-submit-btn" type="submit" disabled={code.length !== 6 || loading}>
          {loading ? 'Restoring...' : 'Continue from saved place'}
        </button>
      </form>
    </div>
  );
}
