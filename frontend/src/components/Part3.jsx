import { McqSingle } from './McqQuestion';

const QUESTIONS = [
  { number: 21, text: 'What problem did both Diana and Tim have when arranging their work experience?', options: { A: 'making initial contact with suitable farms', B: 'organising transport to and from the farm', C: 'finding a placement for the required length of time' } },
  { number: 22, text: 'Tim was pleased to be able to help', options: { A: 'a lamb that had a broken leg.', B: 'a sheep that was having difficulty giving birth.', C: 'a newly born lamb that was having trouble feeding.' } },
  { number: 23, text: 'Diana says the sheep on her farm', options: { A: 'were of various different varieties.', B: 'were mainly reared for their meat.', C: 'had better quality wool than sheep on the hills.' } },
  { number: 24, text: 'What did the students learn about adding supplements to chicken feed?', options: { A: 'These should only be given if specially needed.', B: 'It is worth paying extra for the most effective ones.', C: 'The amount given at one time should be limited.' } },
  { number: 25, text: 'What happened when Diana was working with dairy cows?', options: { A: 'She identified some cows incorrectly.', B: 'She accidentally threw some milk away.', C: 'She made a mistake when storing milk.' } },
  { number: 26, text: 'What did both farmers mention about vets and farming?', options: { A: 'Vets are failing to cope with some aspects of animal health.', B: 'There needs to be a fundamental change in the training of vets.', C: 'Some jobs could be done by the farmer rather than by a vet.' } },
];

const OPINIONS = [
  ['A', 'Tim found this easier than expected.'], ['B', 'Tim thought this was not very clearly organised.'],
  ['C', 'Diana may do some further study on this.'], ['D', 'They both found the reading required for this was difficult.'],
  ['E', 'Tim was shocked at something he learned on this module.'], ['F', 'They were both surprised how little is known about some aspects of this.'],
];
const MODULES = [[27, 'Medical terminology'], [28, 'Diet and nutrition'], [29, 'Animal disease'], [30, 'Wildlife medication']];

export default function Part3({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 3</b><em>Questions 21–30</em></div>
      <p className="ielts-question-range">Questions 21–26</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h2 className="ielts-centred-title">Work experience for veterinary science students</h2>

      <section className="ielts-mcq-list">
        {QUESTIONS.map((question) => <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />)}
      </section>

      <section className="ielts-matching-section">
        <p className="ielts-question-range">Questions 27–30</p>
        <p>What opinion do the students give about each of the following modules on their veterinary science course?</p>
        <p className="ielts-paper-command">Choose <b>FOUR</b> answers from the box and write the correct letter, A–F, next to questions 27–30.</p>
        <div className="opinions-box">
          <div className="opinions-box-title">Opinions</div>
          {OPINIONS.map(([letter, text]) => <div className="opinions-row" key={letter}><span className="opinions-letter">{letter}</span><span>{text}</span></div>)}
        </div>
        <h3 className="modules-title">Modules on Veterinary Science course</h3>
        {MODULES.map(([number, label]) => (
          <div className="match-row" key={number}>
            <span className="match-num">{number}</span><span className="match-label">{label}</span>
            <select
              className={`match-select ${answers[number] ? 'answered' : ''}`}
              value={answers[number] || ''}
              aria-label={`Answer ${number}`}
              onChange={(event) => onChangeMatch(number, event.target.value)}
            >
              <option value="">Select</option>
              {OPINIONS.map(([letter]) => <option key={letter} value={letter}>{letter}</option>)}
            </select>
          </div>
        ))}
      </section>
    </div>
  );
}
