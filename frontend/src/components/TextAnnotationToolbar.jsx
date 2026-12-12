import { useEffect, useRef, useState } from 'react';

function wrapRange(range, className, note = '') {
  const wrapper = document.createElement(note ? 'span' : 'mark');
  wrapper.className = className;
  if (note) {
    wrapper.dataset.note = note;
    wrapper.title = note;
  }
  try {
    range.surroundContents(wrapper);
  } catch {
    const fragment = range.extractContents();
    wrapper.appendChild(fragment);
    range.insertNode(wrapper);
  }
  return wrapper;
}

function unwrap(node) {
  const parent = node?.parentNode;
  if (!parent) return;
  while (node.firstChild) parent.insertBefore(node.firstChild, node);
  parent.removeChild(node);
  parent.normalize();
}

// Exam computers are often shared: remove this attempt's highlights/notes once it is finished.
export function clearAttemptAnnotations(attemptId) {
  const prefixes = [`ielts_annotations_${attemptId}_`, `ielts_writing_annotations_${attemptId}_`];
  try {
    Object.keys(localStorage)
      .filter((key) => prefixes.some((prefix) => key.startsWith(prefix)))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage may be unavailable (private mode); nothing to clean up then.
  }
}

export default function TextAnnotationToolbar({ containerRef, storageKey }) {
  const [toolbar, setToolbar] = useState(null);
  const [noteMode, setNoteMode] = useState(false);
  const [noteText, setNoteText] = useState('');
  const rangeRef = useRef(null);

  const persist = () => {
    if (!storageKey || !containerRef.current) return;
    localStorage.setItem(storageKey, containerRef.current.innerHTML);
  };

  useEffect(() => {
    if (!storageKey || !containerRef.current) return undefined;
    const frame = requestAnimationFrame(() => {
      const saved = localStorage.getItem(storageKey);
      if (saved && containerRef.current) containerRef.current.innerHTML = saved;
    });
    return () => cancelAnimationFrame(frame);
  }, [containerRef, storageKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const handleSelection = () => {
      window.setTimeout(() => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || !selection.rangeCount) return;
        const range = selection.getRangeAt(0);
        if (!container.contains(range.commonAncestorContainer)) return;
        const text = selection.toString().trim();
        if (!text) return;
        rangeRef.current = range.cloneRange();
        const rect = range.getBoundingClientRect();
        setToolbar({
          left: Math.max(12, Math.min(window.innerWidth - 280, rect.left + rect.width / 2 - 120)),
          top: Math.max(12, rect.top - 54),
        });
        setNoteMode(false);
        setNoteText('');
      }, 0);
    };

    const closeOnOutside = (event) => {
      if (event.target.closest?.('.annotation-toolbar')) return;
      if (!container.contains(event.target)) setToolbar(null);
    };

    container.addEventListener('mouseup', handleSelection);
    container.addEventListener('touchend', handleSelection);
    document.addEventListener('mousedown', closeOnOutside);
    return () => {
      container.removeEventListener('mouseup', handleSelection);
      container.removeEventListener('touchend', handleSelection);
      document.removeEventListener('mousedown', closeOnOutside);
    };
  }, [containerRef, storageKey]);

  function finish() {
    window.getSelection()?.removeAllRanges();
    rangeRef.current = null;
    setToolbar(null);
    setNoteMode(false);
    setNoteText('');
    persist();
  }

  function highlight() {
    if (!rangeRef.current) return;
    wrapRange(rangeRef.current, 'ielts-highlight');
    finish();
  }

  function saveNote() {
    if (!rangeRef.current || !noteText.trim()) return;
    wrapRange(rangeRef.current, 'ielts-note', noteText.trim());
    finish();
  }

  function clearAnnotation() {
    const range = rangeRef.current;
    const container = containerRef.current;
    if (!range || !container) return;
    const nodes = [...container.querySelectorAll('.ielts-highlight, .ielts-note')]
      .filter((node) => {
        try { return range.intersectsNode(node); } catch { return false; }
      });
    nodes.forEach(unwrap);
    finish();
  }

  if (!toolbar) return null;
  return (
    <div className="annotation-toolbar" style={{ left: toolbar.left, top: toolbar.top }}>
      {noteMode ? (
        <>
          <textarea autoFocus value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Write a note..." />
          <button type="button" onClick={saveNote} disabled={!noteText.trim()}>Save</button>
          <button type="button" onClick={() => setNoteMode(false)}>Back</button>
        </>
      ) : (
        <>
          <button type="button" onClick={highlight}>Highlight</button>
          <button type="button" onClick={() => setNoteMode(true)}>Notes</button>
          <button type="button" onClick={clearAnnotation}>Clear</button>
        </>
      )}
    </div>
  );
}
