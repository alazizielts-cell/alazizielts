import { useState, useEffect, useRef } from 'react';

export default function TransitionScreen({ seconds, onComplete, submitting, finishedLabel = 'Listening', nextLabel = 'Reading' }) {
  const [timeLeft, setTimeLeft] = useState(seconds);
  const calledRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!calledRef.current) {
            calledRef.current = true;
            onComplete();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [onComplete]);

  const m = Math.floor(timeLeft / 60);
  const s = timeLeft % 60;
  const totalLen = 502.4;
  const progress = 1 - timeLeft / seconds;

  return (
    <div className="transition-screen">
      <div className="transition-ring">
        <svg width="180" height="180" viewBox="0 0 180 180">
          <circle cx="90" cy="90" r="80" fill="none" stroke="#E3E1D9" strokeWidth="8" />
          <circle
            cx="90" cy="90" r="80" fill="none" stroke="#2557E0" strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={totalLen}
            strokeDashoffset={totalLen * progress}
            style={{ transform: 'rotate(-90deg)', transformOrigin: '90px 90px' }}
          />
        </svg>
        <div className="transition-time">{m}:{s < 10 ? '0' : ''}{s}</div>
      </div>
      <div className="transition-title">
        {submitting ? 'Submitting your answers...' : `${finishedLabel} completed`}
      </div>
      <div className="transition-sub">
        {nextLabel} will start automatically in <b>{seconds < 60 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`}</b>. Your answers have been saved.
      </div>
    </div>
  );
}
