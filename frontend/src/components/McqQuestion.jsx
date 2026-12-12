export function McqSingle({ number, questionText, options, value, onChange }) {
  return (
    <div className="mcq-question">
      <div className="mcq-q-text"><span className="mcq-q-num">{number}</span>{questionText}</div>
      <div className="mcq-options">
        {Object.entries(options).map(([letter, text]) => (
          <button
            type="button"
            key={letter}
            className={`mcq-option ${value === letter ? 'selected' : ''}`}
            onClick={() => onChange(number, letter)}
            aria-pressed={value === letter}
          >
            <span className="mcq-control" aria-hidden="true" />
            <span className="mcq-option-letter">{letter}</span>
            <span className="mcq-option-text">{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function McqMulti({ groupKey, hint, options, value = [], max = 2, onChange }) {
  function toggle(letter) {
    let next = [...value];
    const idx = next.indexOf(letter);
    if (idx > -1) {
      next.splice(idx, 1);
    } else {
      if (next.length >= max) next.shift();
      next.push(letter);
    }
    onChange(groupKey, next);
  }

  return (
    <div className="q-group">
      <div className="mcq-hint">{hint}</div>
      <div className="mcq-options">
        {Object.entries(options).map(([letter, text]) => (
          <button
            type="button"
            key={letter}
            className={`mcq-option ${value.includes(letter) ? 'selected' : ''}`}
            onClick={() => toggle(letter)}
            aria-pressed={value.includes(letter)}
          >
            <span className="mcq-control" aria-hidden="true" />
            <span className="mcq-option-letter">{letter}</span>
            <span className="mcq-option-text">{text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
