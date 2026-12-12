const LABELS = {
  tfng: ['TRUE', 'FALSE', 'NOT GIVEN'],
  ynng: ['YES', 'NO', 'NOT GIVEN'],
};

export default function TrueFalseQuestion({ number, text, value, onChange, mode = 'tfng' }) {
  const options = LABELS[mode];
  return (
    <div className="tfng-question">
      <div className="tfng-q-text"><span className="mcq-q-num">{number}</span>{text}</div>
      <div className="tfng-options">
        {options.map((label) => (
          <button
            type="button"
            key={label}
            className={`tfng-option ${value === label ? 'selected' : ''}`}
            onClick={() => onChange(number, label)}
            aria-pressed={value === label}
          >
            <span className="mcq-control" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
