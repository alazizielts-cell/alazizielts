import { useState } from 'react';

export default function RecoveryCodeNotice({ code, onContinue }) {
  const [copied, setCopied] = useState(false);
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Copy your recovery code:', code);
    }
  }

  return (
    <div className="resume-modal-backdrop recovery-notice-backdrop">
      <div className="resume-modal recovery-notice" role="dialog" aria-modal="true" aria-labelledby="recovery-code-title">
        <div className="resume-modal-icon" aria-hidden="true">#</div>
        <h2 id="recovery-code-title">Save your recovery code</h2>
        <p>If the computer, browser or internet closes, use this code from “Continue with Code” to return to the same place.</p>
        <button type="button" className="recovery-code-display" onClick={copyCode} title="Copy recovery code">
          {String(code || '').slice(0, 3)} {String(code || '').slice(3)}
        </button>
        <button type="button" className="resume-submit-btn recovery-copy-btn" onClick={copyCode}>{copied ? 'Copied ✓' : 'Copy code'}</button>
        <button type="button" className="start-btn recovery-begin-btn" onClick={onContinue}>I saved the code — Begin Listening</button>
      </div>
    </div>
  );
}
