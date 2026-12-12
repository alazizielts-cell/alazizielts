import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../styles/examLockdown.css';

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

export async function requestExamFullscreen() {
  if (typeof document === 'undefined' || fullscreenElement()) return true;
  const element = document.documentElement;
  const request = element.requestFullscreen || element.webkitRequestFullscreen;
  if (!request) return false;

  try {
    await request.call(element, { navigationUI: 'hide' });
    return true;
  } catch {
    return false;
  }
}

export async function exitExamFullscreen() {
  if (typeof document === 'undefined' || !fullscreenElement()) return;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  if (!exit) return;
  try {
    await exit.call(document);
  } catch {
    // The browser may already be leaving fullscreen.
  }
}

function isExamPath(pathname) {
  return /^\/test\/\d+\/attempt\/\d+(?:\/reading|\/writing)?\/?$/.test(pathname);
}

export default function ExamLockdown() {
  const location = useLocation();
  const navigate = useNavigate();
  const active = isExamPath(location.pathname);
  const lockedPathRef = useRef('');
  const [fullscreenRequired, setFullscreenRequired] = useState(false);

  useEffect(() => {
    if (!active) {
      setFullscreenRequired(false);
      document.body.classList.remove('exam-locked');
      return undefined;
    }

    const lockedPath = `${location.pathname}${location.search}${location.hash}`;
    lockedPathRef.current = lockedPath;
    sessionStorage.setItem('exam_lock_active', 'true');
    document.body.classList.add('exam-locked');

    const syncFullscreen = () => setFullscreenRequired(!fullscreenElement());
    syncFullscreen();
    requestExamFullscreen().finally(syncFullscreen);

    // Add a same-page history entry so the browser Back button cannot leave the exam.
    window.history.pushState({ examLock: true }, '', lockedPath);

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };

    const handlePopState = () => {
      const locked = lockedPathRef.current;
      window.history.pushState({ examLock: true }, '', locked);
      navigate(locked, { replace: true });
    };

    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      const browserShortcut = (event.ctrlKey || event.metaKey) && ['r', 'w', 'l', 't', 'n'].includes(key);
      const navigationShortcut = event.altKey && ['arrowleft', 'arrowright', 'home'].includes(key);
      const functionShortcut = ['f5', 'f11'].includes(key);
      const backspaceNavigation = key === 'backspace' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);

      if (browserShortcut || navigationShortcut || functionShortcut || backspaceNavigation) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, [active, location.hash, location.pathname, location.search, navigate]);

  if (!active || !fullscreenRequired) return null;

  return (
    <div className="fullscreen-return-overlay" role="dialog" aria-modal="true">
      <div className="fullscreen-return-card">
        <div className="fullscreen-lock-icon" aria-hidden="true">↗</div>
        <h2>Full-screen mode is required</h2>
        <p>The mock test remains locked. Return to full screen to continue.</p>
        <button type="button" onClick={() => requestExamFullscreen()}>
          Return to full screen
        </button>
      </div>
    </div>
  );
}
