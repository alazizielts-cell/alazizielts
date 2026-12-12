import { McqSingle } from './McqQuestion';

const Q11_14 = [
  { number: 11, text: 'What is the maximum number of people who can stand on each side of the boat?', options: { A: '9', B: '15', C: '18' } },
  { number: 12, text: 'What colour are the tour boats?', options: { A: 'dark red', B: 'jet black', C: 'light green' } },
  { number: 13, text: 'Which lunchbox is suitable for someone who doesn’t eat meat or fish?', options: { A: 'Lunchbox 1', B: 'Lunchbox 2', C: 'Lunchbox 3' } },
  { number: 14, text: 'What should people do with their litter?', options: { A: 'take it home', B: 'hand it to a member of staff', C: 'put it in the bins provided on the boat' } },
];

const GROUPS = [
  { key: '15-16', range: 'Questions 15 and 16', prompt: 'Which TWO features of the lighthouse does Lou mention?', options: { A: 'why it was built', B: 'who built it', C: 'how long it took to build', D: 'who staffed it', E: 'what it was built with' } },
  { key: '17-18', range: 'Questions 17 and 18', prompt: 'Which TWO types of creature might come close to the boat?', options: { A: 'sea eagles', B: 'fur seals', C: 'dolphins', D: 'whales', E: 'penguins' } },
  { key: '19-20', range: 'Questions 19 and 20', prompt: 'Which TWO points does Lou make about the caves?', options: { A: 'Only large tourist boats can visit them.', B: 'The entrances to them are often blocked.', C: 'It is too dangerous for individuals to go near them.', D: 'Someone will explain what is inside them.', E: 'They cannot be reached on foot.' } },
];

function TwoAnswerGroup({ group, value = [], onChange }) {
  function toggle(letter) {
    const next = value.includes(letter)
      ? value.filter((item) => item !== letter)
      : [...value.slice(-1), letter];
    onChange(group.key, next);
  }

  return (
    <section className="ielts-two-group">
      <p className="ielts-question-range">{group.range}</p>
      <p className="ielts-paper-command">Choose <b>TWO</b> letters, A–E.</p>
      <p className="ielts-two-prompt">{group.prompt}</p>
      <div className="mcq-options">
        {Object.entries(group.options).map(([letter, text]) => (
          <button type="button" key={letter} className={`mcq-option ${value.includes(letter) ? 'selected' : ''}`} onClick={() => toggle(letter)} aria-pressed={value.includes(letter)}>
            <span className="mcq-control" aria-hidden="true" />
            <span className="mcq-option-letter">{letter}</span>
            <span className="mcq-option-text">{text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Part2({ answers, onChangeSingle, onChangeMulti }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 2</b><em>Questions 11–20</em></div>
      <p className="ielts-question-range">Questions 11–14</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h2 className="ielts-centred-title">Boat trip round Tasmania</h2>

      <section className="ielts-mcq-list">
        {Q11_14.map((question) => <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />)}
      </section>

      {GROUPS.map((group) => <TwoAnswerGroup key={group.key} group={group} value={answers[group.key]} onChange={onChangeMulti} />)}
    </div>
  );
}
