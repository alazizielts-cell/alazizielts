export default function ExamLockOverlay({ visible, onRestore }) {
  if (!visible) return null;
  return (
    <div className="exam-lock-overlay" role="dialog" aria-modal="true">
      <div className="exam-lock-card">
        <div className="exam-lock-icon">⛶</div>
        <h2>Full screen is required</h2>
        <p>The mock test must stay in full-screen mode. Press the button below to continue.</p>
        <button type="button" className="start-btn exam-lock-btn" onClick={onRestore}>Return to full screen</button>
        <div className="exam-lock-note">Your answers and remaining time are saved automatically.</div>
      </div>
    </div>
  );
}
