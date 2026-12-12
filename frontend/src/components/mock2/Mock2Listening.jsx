import NoteQuestion from '../NoteQuestion';
import { McqSingle, McqMulti } from '../McqQuestion';

const ONITON_MCQS = [
  { number: 11, text: 'Many past owners made changes to', options: { A: 'the gardens.', B: 'the house.', C: 'the farm.' } },
  { number: 12, text: 'Sir Edward Downes built Oniton Hall because he wanted', options: { A: 'a place for discussing politics.', B: 'a place to display his wealth.', C: 'a place for artists and writers.' } },
  { number: 13, text: 'Visitors can learn about the work of servants in the past from', options: { A: 'audio guides.', B: 'photographs.', C: 'people in costume.' } },
  { number: 14, text: 'What is new for children at Oniton Hall?', options: { A: 'clothes for dressing up', B: 'mini tractors', C: 'the adventure playground' } },
];

const FARM_ACTIVITIES = {
  A: 'shopping', B: 'watching cows being milked', C: 'seeing old farming equipment',
  D: 'eating and drinking', E: 'starting a trip', F: 'seeing rare breeds of animals',
  G: 'helping to look after animals', H: 'using farming tools',
};
const FARM_LOCATIONS = [[15, 'dairy'], [16, 'large barn'], [17, 'small barn'], [18, 'stables'], [19, 'shed'], [20, 'parkland']];

const REVIEW_OPTIONS = {
  A: 'analysis of the text', B: 'a summary of the plot', C: 'a description of the theatre',
  D: 'a personal reaction', E: 'a reference to particular scenes',
};
const PRODUCTION_OPINIONS = {
  A: 'They both expected this to be more traditional.',
  B: 'They both thought this was original.',
  C: 'They agree this created the right atmosphere.',
  D: 'They agree this was a major strength.',
  E: 'They were both disappointed by this.',
  F: 'They disagree about why this was an issue.',
  G: 'They disagree about how this could be improved.',
};
const PRODUCTION_ASPECTS = [[23, 'the set'], [24, 'the lighting'], [25, 'the costume design'], [26, 'the music'], [27, "the actors’ delivery"]];
const ROMEO_MCQS = [
  { number: 28, text: 'The students think the story of Romeo and Juliet is still relevant for young people today because', options: { A: 'it illustrates how easily conflict can start.', B: 'it deals with problems that families experience.', C: 'it teaches them about relationships.' } },
  { number: 29, text: 'The students found watching Romeo and Juliet in another language', options: { A: 'frustrating.', B: 'demanding.', C: 'moving.' } },
  { number: 30, text: 'Why do the students think Shakespeare’s plays have such international appeal?', options: { A: 'The stories are exciting.', B: 'There are recognisable characters.', C: 'They can be interpreted in many ways.' } },
];

function OptionsBox({ title, options }) {
  return (
    <div className="opinions-box mock2-options-box">
      <div className="opinions-box-title">{title}</div>
      {Object.entries(options).map(([letter, text]) => (
        <div className="opinions-row" key={letter}><span className="opinions-letter">{letter}</span><span>{text}</span></div>
      ))}
    </div>
  );
}

function SelectRows({ rows, options, answers, onChange, title }) {
  return (
    <div className="mock2-select-list">
      {title && <h3 className="modules-title">{title}</h3>}
      {rows.map(([number, label]) => (
        <div className="match-row" key={number}>
          <span className="match-num">{number}</span>
          <span className="match-label">{label}</span>
          <select className={`match-select ${answers[number] ? 'answered' : ''}`} value={answers[number] || ''} onChange={(event) => onChange(number, event.target.value)} aria-label={`Answer ${number}`}>
            <option value="">Select</option>
            {Object.keys(options).map((letter) => <option key={letter} value={letter}>{letter}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

export function Mock2Part1({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part1">
      <div className="ielts-paper-heading"><b>PART 1</b><em>Questions 1–10</em></div>
      <p className="ielts-question-range">Questions 1–7</p>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>
      <section className="ielts-notes-box">
        <h2>Opportunities for voluntary work in Southoe village</h2>
        <h3>Library</h3>
        <div className="note-line">• <span>Help with <NoteQuestion number={1} value={answers[1]} onChange={onChange} /> books (times to be arranged)</span></div>
        <div className="note-line">• <span>Help needed to keep <NoteQuestion number={2} value={answers[2]} onChange={onChange} /> of books up to date</span></div>
        <div className="note-line">• <span>Library is in the <NoteQuestion number={3} value={answers[3]} onChange={onChange} /> Room in the village hall</span></div>
        <h3>Lunch club</h3>
        <div className="note-line">• <span>Help by providing <NoteQuestion number={4} value={answers[4]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>Help with hobbies such as <NoteQuestion number={5} value={answers[5]} onChange={onChange} /></span></div>
        <h3>Help for individuals needed next week</h3>
        <div className="note-line">• <span>Taking Mrs Carroll to <NoteQuestion number={6} value={answers[6]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>Work in the <NoteQuestion number={7} value={answers[7]} onChange={onChange} /> at Mr Selsbury’s house</span></div>
      </section>

      <p className="ielts-question-range mock2-after-box">Questions 8–10</p>
      <p className="ielts-paper-command">Complete the table below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>
      <table className="mock2-paper-table">
        <caption>Village social events</caption>
        <thead><tr><th>Date</th><th>Event</th><th>Location</th><th>Help needed</th></tr></thead>
        <tbody>
          <tr><td>19 Oct</td><td><NoteQuestion number={8} value={answers[8]} onChange={onChange} /></td><td>Village hall</td><td>providing refreshments</td></tr>
          <tr><td>18 Nov</td><td>dance</td><td>Village hall</td><td>checking <NoteQuestion number={9} value={answers[9]} onChange={onChange} /></td></tr>
          <tr><td>31 Dec</td><td>New Year’s Eve party</td><td>Mountfort Hotel</td><td>designing the <NoteQuestion number={10} value={answers[10]} onChange={onChange} /></td></tr>
        </tbody>
      </table>
    </div>
  );
}

export function Mock2Part2({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 2</b><em>Questions 11–20</em></div>
      <p className="ielts-question-range">Questions 11–14</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h2 className="ielts-centred-title">Oniton Hall</h2>
      <section className="ielts-mcq-list">{ONITON_MCQS.map((q) => <McqSingle key={q.number} number={q.number} questionText={q.text} options={q.options} value={answers[q.number]} onChange={onChangeSingle} />)}</section>
      <section className="ielts-matching-section mock2-matching-block">
        <p className="ielts-question-range">Questions 15–20</p>
        <p>Which activity is offered at each of the following locations on the farm?</p>
        <p className="ielts-paper-command">Choose <b>SIX</b> answers from the box and write the correct letter, A–H, next to Questions 15–20.</p>
        <OptionsBox title="Activities" options={FARM_ACTIVITIES} />
        <SelectRows title="Locations on the farm" rows={FARM_LOCATIONS} options={FARM_ACTIVITIES} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

export function Mock2Part3({ answers, onChangeSingle, onChangeMulti, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 3</b><em>Questions 21–30</em></div>
      <McqMulti groupKey="21-22" hint="Questions 21 and 22 · Choose TWO letters, A–E. Which TWO things do the students agree they need to include in their reviews of Romeo and Juliet?" options={REVIEW_OPTIONS} value={answers['21-22']} onChange={onChangeMulti} />
      <section className="ielts-matching-section mock2-matching-block">
        <p className="ielts-question-range">Questions 23–27</p>
        <p>Which opinion do the speakers give about each of the following aspects of The Emporium’s production of <em>Romeo and Juliet</em>?</p>
        <p className="ielts-paper-command">Choose <b>FIVE</b> answers from the box and write the correct letter, A–G, next to Questions 23–27.</p>
        <OptionsBox title="Opinions" options={PRODUCTION_OPINIONS} />
        <SelectRows title="Aspects of the production" rows={PRODUCTION_ASPECTS} options={PRODUCTION_OPINIONS} answers={answers} onChange={onChangeMatch} />
      </section>
      <section className="mock2-later-mcqs">
        <p className="ielts-question-range">Questions 28–30</p>
        <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
        <div className="ielts-mcq-list">{ROMEO_MCQS.map((q) => <McqSingle key={q.number} number={q.number} questionText={q.text} options={q.options} value={answers[q.number]} onChange={onChangeSingle} />)}</div>
      </section>
    </div>
  );
}

export function Mock2Part4({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part4">
      <div className="ielts-paper-heading"><b>PART 4</b><em>Questions 31–40</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD AND/OR A NUMBER</b> for each answer.</p>
      <section className="ielts-notes-box mock2-iceland-box">
        <h2>The impact of digital technology on the Icelandic language</h2>
        <h3>The Icelandic language</h3>
        <div className="note-line">• <span>has approximately <NoteQuestion number={31} value={answers[31]} onChange={onChange} /> speakers</span></div>
        <div className="note-line">• <span>has a <NoteQuestion number={32} value={answers[32]} onChange={onChange} /> that is still growing</span></div>
        <div className="note-line">• <span>has not changed a lot over the last thousand years</span></div>
        <div className="note-line">• <span>has its own words for computer-based concepts, such as web browser and <NoteQuestion number={33} value={answers[33]} onChange={onChange} /></span></div>
        <h3>Young speakers</h3>
        <div className="note-line">• <span>are big users of digital technology, such as <NoteQuestion number={34} value={answers[34]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>are becoming <NoteQuestion number={35} value={answers[35]} onChange={onChange} /> very quickly</span></div>
        <div className="note-line">• <span>are having discussions using only English while they are in the <NoteQuestion number={36} value={answers[36]} onChange={onChange} /> at school</span></div>
        <div className="note-line">• <span>are better able to identify the content of a <NoteQuestion number={37} value={answers[37]} onChange={onChange} /> in English than Icelandic</span></div>
        <h3>Technology and internet companies</h3>
        <div className="note-line">• <span>write very little in Icelandic because of the small number of speakers and because of how complicated its <NoteQuestion number={38} value={answers[38]} onChange={onChange} /> is</span></div>
        <h3>The Icelandic government</h3>
        <div className="note-line">• <span>has set up a fund to support the production of more digital content in the language</span></div>
        <div className="note-line">• <span>believes that Icelandic has a secure future</span></div>
        <div className="note-line">• <span>is worried that young Icelanders may lose their <NoteQuestion number={39} value={answers[39]} onChange={onChange} /> as Icelanders</span></div>
        <div className="note-line">• <span>is worried about the consequences of children not being <NoteQuestion number={40} value={answers[40]} onChange={onChange} /> in either Icelandic or English</span></div>
      </section>
    </div>
  );
}
