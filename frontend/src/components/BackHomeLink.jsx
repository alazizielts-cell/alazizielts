import { useNavigate } from 'react-router-dom';

export default function BackHomeLink({ to = '/', label = 'Back to home' }) {
  const navigate = useNavigate();
  return (
    <button className="back-home-link" onClick={() => navigate(to)}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
      </svg>
      {label}
    </button>
  );
}
