import { useEffect, useState } from 'react';
import { enterExamFullscreen } from '../api/fullscreen';

export default function ExamFullscreenButton() {
  const [active, setActive] = useState(Boolean(document.fullscreenElement));
  useEffect(() => {
    const sync = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (active || !document.documentElement?.requestFullscreen) return null;
  return <button type="button" className="fullscreen-btn" onClick={enterExamFullscreen}>Fullscreen</button>;
}
