export default function NoteQuestion({ number, prefix, value, onChange }) {
  return (
    <span className="note-inline">
      <span className="note-num">{number}</span>
      {prefix && <span className="note-prefix">{prefix}</span>}
      <input
        className={`note-input ${value ? 'answered' : ''}`}
        type="text"
        aria-label={`Answer ${number}`}
        value={value || ''}
        onChange={(e) => onChange(number, e.target.value)}
      />
    </span>
  );
}
