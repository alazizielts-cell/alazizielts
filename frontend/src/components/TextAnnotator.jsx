import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../styles/annotations.css';

function loadAnnotations(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function shouldIncludeTextNode(node) {
  if (!node?.nodeValue) return false;
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest('[data-annotation-ignore="true"]')) return false;
  return !['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION'].includes(parent.tagName);
}

function textLength(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let total = 0;
  let node = walker.nextNode();
  while (node) {
    if (shouldIncludeTextNode(node)) total += node.nodeValue.length;
    node = walker.nextNode();
  }
  return total;
}

function selectionOffsets(root, range) {
  const before = document.createRange();
  before.selectNodeContents(root);
  before.setEnd(range.startContainer, range.startOffset);

  const selected = range.cloneContents();
  const start = textLength(before.cloneContents());
  const length = textLength(selected);
  return { start, end: start + length };
}

function unwrapAnnotations(root) {
  const marks = Array.from(root.querySelectorAll('[data-text-annotation="true"]')).reverse();
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });
}

function collectTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let cursor = 0;
  let node = walker.nextNode();
  while (node) {
    if (shouldIncludeTextNode(node)) {
      const length = node.nodeValue.length;
      nodes.push({ node, start: cursor, end: cursor + length });
      cursor += length;
    }
    node = walker.nextNode();
  }
  return nodes;
}

function rangeFromOffsets(root, startOffset, endOffset) {
  const nodes = collectTextNodes(root);
  let startPoint = null;
  let endPoint = null;

  for (const item of nodes) {
    if (!startPoint && startOffset >= item.start && startOffset <= item.end) {
      startPoint = { node: item.node, offset: Math.min(item.node.nodeValue.length, startOffset - item.start) };
    }
    if (!endPoint && endOffset >= item.start && endOffset <= item.end) {
      endPoint = { node: item.node, offset: Math.min(item.node.nodeValue.length, endOffset - item.start) };
    }
  }

  if (!startPoint || !endPoint) return null;
  const range = document.createRange();
  range.setStart(startPoint.node, startPoint.offset);
  range.setEnd(endPoint.node, endPoint.offset);
  return range.collapsed ? null : range;
}

function supportsCustomHighlights() {
  return typeof CSS !== 'undefined' && CSS.highlights && typeof window.Highlight === 'function';
}

function renderCustomHighlights(root, annotations) {
  const highlightRanges = [];
  const noteRanges = [];

  annotations.forEach((annotation) => {
    const range = rangeFromOffsets(root, annotation.start, annotation.end);
    if (!range) return;
    if (annotation.type === 'highlight') highlightRanges.push(range);
    if (annotation.type === 'note') noteRanges.push(range);
  });

  CSS.highlights.delete('ielts-user-highlight');
  CSS.highlights.delete('ielts-user-note');
  if (highlightRanges.length) CSS.highlights.set('ielts-user-highlight', new window.Highlight(...highlightRanges));
  if (noteRanges.length) CSS.highlights.set('ielts-user-note', new window.Highlight(...noteRanges));
}

function applyAnnotation(root, annotation) {
  const overlaps = collectTextNodes(root).filter(({ start, end }) => (
    end > annotation.start && start < annotation.end
  ));

  for (let index = overlaps.length - 1; index >= 0; index -= 1) {
    const item = overlaps[index];
    const localStart = Math.max(0, annotation.start - item.start);
    const localEnd = Math.min(item.node.nodeValue.length, annotation.end - item.start);
    if (localEnd <= localStart) continue;

    let selectedNode = item.node;
    if (localEnd < selectedNode.nodeValue.length) selectedNode.splitText(localEnd);
    if (localStart > 0) selectedNode = selectedNode.splitText(localStart);

    const wrapper = document.createElement(annotation.type === 'highlight' ? 'mark' : 'span');
    wrapper.dataset.textAnnotation = 'true';
    wrapper.dataset.annotationId = annotation.id;
    wrapper.className = annotation.type === 'highlight'
      ? 'text-annotation annotation-highlight'
      : 'text-annotation annotation-note';

    if (annotation.note) {
      wrapper.dataset.note = annotation.note;
      wrapper.title = annotation.note;
      wrapper.setAttribute('aria-label', `Note: ${annotation.note}`);
    }

    selectedNode.parentNode.insertBefore(wrapper, selectedNode);
    wrapper.appendChild(selectedNode);
  }
}

function renderAnnotations(root, annotations) {
  if (!root) return;
  unwrapAnnotations(root);

  if (supportsCustomHighlights()) {
    renderCustomHighlights(root, annotations);
    return;
  }

  [...annotations]
    .sort((a, b) => b.start - a.start)
    .forEach((annotation) => applyAnnotation(root, annotation));
}

function overlapsSelection(annotation, selection) {
  return annotation.end > selection.start && annotation.start < selection.end;
}

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export default function TextAnnotator({ children, className = '', storageKey, containerRef }) {
  const rootRef = useRef(null);
  const activeSelectionRef = useRef(null);
  const [annotations, setAnnotations] = useState(() => loadAnnotations(storageKey));
  const [toolbar, setToolbar] = useState(null);
  const [noteEditor, setNoteEditor] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [hoveredNote, setHoveredNote] = useState(null);

  useEffect(() => {
    setAnnotations(loadAnnotations(storageKey));
    setToolbar(null);
    setNoteEditor(null);
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(annotations));
    } catch {
      // Annotation storage is optional; the test must continue even if storage is blocked.
    }
  }, [annotations, storageKey]);

  useLayoutEffect(() => {
    renderAnnotations(rootRef.current, annotations);
  });

  useEffect(() => () => {
    if (supportsCustomHighlights()) {
      CSS.highlights.delete('ielts-user-highlight');
      CSS.highlights.delete('ielts-user-note');
    }
  }, []);

  function setRoot(node) {
    rootRef.current = node;
    if (containerRef) containerRef.current = node;
  }

  function clearBrowserSelection() {
    window.getSelection()?.removeAllRanges();
  }

  function hideTools() {
    setToolbar(null);
    setNoteEditor(null);
    setNoteText('');
    activeSelectionRef.current = null;
    clearBrowserSelection();
  }

  function readSelection() {
    window.setTimeout(() => {
      const root = rootRef.current;
      const selection = window.getSelection();
      if (!root || !selection || selection.rangeCount === 0 || selection.isCollapsed) {
        setToolbar(null);
        return;
      }

      const range = selection.getRangeAt(0);
      if (!root.contains(range.commonAncestorContainer)) {
        setToolbar(null);
        return;
      }

      const selectedText = range.toString().trim();
      if (!selectedText) {
        setToolbar(null);
        return;
      }

      const offsets = selectionOffsets(root, range);
      if (offsets.end <= offsets.start) return;

      const rect = range.getBoundingClientRect();
      const x = clamp(rect.left + rect.width / 2, 150, window.innerWidth - 150);
      const y = rect.top > 90 ? rect.top - 12 : rect.bottom + 12;

      activeSelectionRef.current = { ...offsets, text: selectedText };
      setNoteEditor(null);
      setToolbar({ x, y });
    }, 0);
  }

  function addAnnotation(type, note = '') {
    const selection = activeSelectionRef.current;
    if (!selection) return;

    const annotation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      type,
      note,
      start: selection.start,
      end: selection.end,
      text: selection.text,
    };

    setAnnotations((previous) => [
      ...previous.filter((item) => !overlapsSelection(item, selection)),
      annotation,
    ]);
    hideTools();
  }

  function clearAnnotations() {
    const selection = activeSelectionRef.current;
    if (!selection) return;
    setAnnotations((previous) => previous.filter((item) => !overlapsSelection(item, selection)));
    hideTools();
  }

  function openNoteEditor() {
    if (!toolbar) return;
    setNoteText('');
    setNoteEditor(toolbar);
    setToolbar(null);
  }

  function saveNote() {
    const cleanNote = noteText.trim();
    if (!cleanNote) return;
    addAnnotation('note', cleanNote);
  }

  function inspectNoteAtPointer(event) {
    if (!annotations.some((item) => item.type === 'note')) {
      setHoveredNote(null);
      return;
    }

    let caretRange = null;
    if (document.caretRangeFromPoint) {
      caretRange = document.caretRangeFromPoint(event.clientX, event.clientY);
    } else if (document.caretPositionFromPoint) {
      const position = document.caretPositionFromPoint(event.clientX, event.clientY);
      if (position) {
        caretRange = document.createRange();
        caretRange.setStart(position.offsetNode, position.offset);
        caretRange.collapse(true);
      }
    }

    const root = rootRef.current;
    if (!root || !caretRange || !root.contains(caretRange.startContainer)) {
      setHoveredNote(null);
      return;
    }

    const offset = selectionOffsets(root, caretRange).start;
    const note = annotations.find((item) => item.type === 'note' && offset >= item.start && offset < item.end);
    setHoveredNote(note ? { text: note.note, x: event.clientX, y: event.clientY } : null);
  }

  const tools = typeof document !== 'undefined' && (toolbar || noteEditor || hoveredNote) ? createPortal(
    <>
      {toolbar && (
        <div
          className="annotation-toolbar"
          style={{ left: toolbar.x, top: toolbar.y }}
          data-annotation-ignore="true"
          onMouseDown={(event) => event.preventDefault()}
        >
          <button type="button" onClick={() => addAnnotation('highlight')}>Highlight</button>
          <button type="button" onClick={openNoteEditor}>Notes</button>
          <button type="button" className="annotation-clear-btn" onClick={clearAnnotations}>Clear</button>
        </div>
      )}

      {noteEditor && (
        <div
          className="annotation-note-editor"
          style={{ left: noteEditor.x, top: noteEditor.y }}
          data-annotation-ignore="true"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <label htmlFor="annotation-note-input">Add a note</label>
          <textarea
            id="annotation-note-input"
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            placeholder="Write your note..."
            maxLength={500}
            autoFocus
          />
          <div className="annotation-note-actions">
            <button type="button" className="annotation-cancel-btn" onClick={hideTools}>Cancel</button>
            <button type="button" onClick={saveNote} disabled={!noteText.trim()}>Save</button>
          </div>
        </div>
      )}

      {hoveredNote && !toolbar && !noteEditor && (
        <div
          className="annotation-hover-note"
          style={{ left: hoveredNote.x, top: hoveredNote.y }}
          data-annotation-ignore="true"
        >
          {hoveredNote.text}
        </div>
      )}
    </>,
    document.body,
  ) : null;

  return (
    <div
      ref={setRoot}
      className={className}
      onMouseUp={readSelection}
      onKeyUp={readSelection}
      onMouseMove={inspectNoteAtPointer}
      onMouseLeave={() => setHoveredNote(null)}
    >
      {children}
      {tools}
    </div>
  );
}
