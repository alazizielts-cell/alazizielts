import { useEffect, useState } from 'react';
import { enterExamFullscreen } from './fullscreen';

// Best-effort browser exam lockdown. Browsers intentionally do not allow websites
// to permanently block Esc, Alt+Tab, the Windows key, or closing the browser.
export function useExamLockdown(active = true) {
  const [needsFullscreen, setNeedsFullscreen] = useState(active && !document.fullscreenElement);

  useEffect(() => {
    if (!active) {
      setNeedsFullscreen(false);
      return undefined;
    }

    const onFullscreenChange = () => setNeedsFullscreen(!document.fullscreenElement);
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    const onKeyDown = (event) => {
      const key = String(event.key || '').toLowerCase();
      const blocked =
        key === 'f5' ||
        (event.ctrlKey && ['r', 'w', 'l', 't', 'n'].includes(key)) ||
        (event.altKey && ['arrowleft', 'arrowright'].includes(key));
      if (blocked) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const onContextMenu = (event) => event.preventDefault();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') setNeedsFullscreen(true);
    };
    const onPopState = () => {
      window.history.pushState({ examLock: true }, '', window.location.href);
    };

    window.history.pushState({ examLock: true }, '', window.location.href);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('popstate', onPopState);

    onFullscreenChange();

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('popstate', onPopState);
    };
  }, [active]);

  async function restoreFullscreen() {
    await enterExamFullscreen();
    setNeedsFullscreen(!document.fullscreenElement);
  }

  return { needsFullscreen, restoreFullscreen };
}
