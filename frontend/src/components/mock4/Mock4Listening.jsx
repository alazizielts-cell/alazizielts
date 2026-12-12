import NoteQuestion from '../NoteQuestion';
import { McqSingle, McqMulti } from '../McqQuestion';

const HOTEL_MCQS = [
  {
    number: 11,
    text: 'Many hotel managers are unaware that their staff often leave because of',
    options: { A: 'a lack of training.', B: 'long hours.', C: 'low pay.' },
  },
  {
    number: 12,
    text: 'What is the impact of high staff turnover on managers?',
    options: { A: 'an increased workload', B: 'low morale', C: 'an inability to meet targets' },
  },
  {
    number: 13,
    text: 'What mistake should managers always avoid?',
    options: {
      A: 'failing to treat staff equally',
      B: 'reorganising shifts without warning',
      C: 'neglecting to have enough staff during busy periods',
    },
  },
  {
    number: 14,
    text: 'What unexpected benefit did Dunwich Hotel notice after improving staff retention rates?',
    options: {
      A: 'a fall in customer complaints',
      B: 'an increase in loyalty club membership',
      C: 'a rise in spending per customer',
    },
  },
];

const TURNOVER_WAYS = {
  A: 'improving relationships and teamwork',
  B: 'offering incentives and financial benefits',
  C: 'providing career opportunities',
};

const HOTELS = [
  [15, 'The Sun Club'], [16, 'The Portland'], [17, 'Bluewater Hotels'],
  [18, 'Pentlow Hotels'], [19, 'Green Planet'], [20, 'The Amesbury'],
];

const SPORTING_ACTIVITIES = {
  A: 'He should have felt more positive about them.',
  B: 'The training was too challenging for him.',
  C: 'He could have worked harder at them.',
  D: 'His parents were disappointed in him.',
  E: 'His fellow students admired him.',
};

const KENYA_FEELINGS = {
  A: 'disbelief',
  B: 'relief',
  C: 'stress',
  D: 'gratitude',
  E: 'homesickness',
};

const EQUIPMENT_COMMENTS = {
  A: 'It could cause excessive sweating.',
  B: 'The material was being mass produced for another purpose.',
  C: 'People often needed to make their own.',
  D: 'It often had to be replaced.',
  E: 'The material was expensive.',
  F: 'It was unpopular among spectators.',
  G: 'It caused injuries.',
  H: 'No one using it liked it at first.',
};

const SPORTING_EQUIPMENT = [
  [25, 'the table tennis bat'], [26, 'the cricket helmet'], [27, 'the cycle helmet'],
  [28, 'the golf club'], [29, 'the hockey stick'], [30, 'the football'],
];

function OptionsBox({ title, options }) {
  return (
    <div className="opinions-box mock4-options-box">
      <div className="opinions-box-title">{title}</div>
      {Object.entries(options).map(([letter, text]) => (
        <div className="opinions-row" key={letter}>
          <span className="opinions-letter">{letter}</span><span>{text}</span>
        </div>
      ))}
    </div>
  );
}

function SelectRows({ rows, options, answers, onChange, title }) {
  return (
    <div className="mock2-select-list mock4-select-list">
      {title && <h3 className="modules-title">{title}</h3>}
      {rows.map(([number, label]) => (
        <div className="match-row" key={number}>
          <span className="match-num">{number}</span>
          <span className="match-label">{label}</span>
          <select
            className={`match-select ${answers[number] ? 'answered' : ''}`}
            value={answers[number] || ''}
            onChange={(event) => onChange(number, event.target.value)}
            aria-label={`Answer ${number}`}
          >
            <option value="">Select</option>
            {Object.keys(options).map((letter) => <option key={letter} value={letter}>{letter}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

export function Mock4Part1({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part1">
      <div className="ielts-paper-heading"><b>PART 1</b><em>Questions 1–10</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD</b> for each answer.</p>
      <section className="ielts-notes-box mock4-cleaning-box">
        <h2>Easy Life Cleaning Services</h2>

        <h3>Basic cleaning package offered</h3>
        <div className="note-line">• <span>Cleaning all surfaces</span></div>
        <div className="note-line">• <span>Cleaning the <NoteQuestion number={1} value={answers[1]} onChange={onChange} /> throughout the apartment</span></div>
        <div className="note-line">• <span>Cleaning shower, sinks, toilet etc.</span></div>

        <h3>Additional services agreed</h3>
        <div className="note-line">• <span>Every week</span></div>
        <div className="note-line note-indent">– <span>Cleaning the <NoteQuestion number={2} value={answers[2]} onChange={onChange} /></span></div>
        <div className="note-line note-indent">– <span>Ironing clothes – <NoteQuestion number={3} value={answers[3]} onChange={onChange} /> only</span></div>
        <div className="note-line">• <span>Every month</span></div>
        <div className="note-line note-indent">– <span>Cleaning all the <NoteQuestion number={4} value={answers[4]} onChange={onChange} /> from the inside</span></div>
        <div className="note-line note-indent">– <span>Washing down the <NoteQuestion number={5} value={answers[5]} onChange={onChange} /></span></div>

        <h3>Other possibilities</h3>
        <div className="note-line">• <span>They can organise a plumber or an <NoteQuestion number={6} value={answers[6]} onChange={onChange} /> if necessary.</span></div>
        <div className="note-line">• <span>A special cleaning service is available for customers who are allergic to <NoteQuestion number={7} value={answers[7]} onChange={onChange} />.</span></div>

        <h3>Information on the cleaners</h3>
        <div className="note-line">• <span>Before being hired, all cleaners have a background check carried out by the <NoteQuestion number={8} value={answers[8]} onChange={onChange} />.</span></div>
        <div className="note-line">• <span>References are required.</span></div>
        <div className="note-line">• <span>All cleaners are given <NoteQuestion number={9} value={answers[9]} onChange={onChange} /> for two weeks.</span></div>
        <div className="note-line">• <span>Customers send a <NoteQuestion number={10} value={answers[10]} onChange={onChange} /> after each visit.</span></div>
        <div className="note-line">• <span>Usually, each customer has one regular cleaner.</span></div>
      </section>
    </div>
  );
}

export function Mock4Part2({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 2</b><em>Questions 11–20</em></div>
      <p className="ielts-question-range">Questions 11–14</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <section className="ielts-mcq-list">
        {HOTEL_MCQS.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
        ))}
      </section>

      <section className="ielts-matching-section mock2-matching-block mock4-matching-block">
        <p className="ielts-question-range">Questions 15–20</p>
        <p>Which way of reducing staff turnover was used in each of the following hotels?</p>
        <p className="ielts-paper-command">Write the correct letter, <b>A, B or C</b>, next to Questions 15–20.</p>
        <OptionsBox title="Ways of reducing staff turnover" options={TURNOVER_WAYS} />
        <SelectRows title="Hotels" rows={HOTELS} options={TURNOVER_WAYS} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

export function Mock4Part3({ answers, onChangeMulti, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 3</b><em>Questions 21–30</em></div>
      <section className="mock4-two-answers">
        <McqMulti
          groupKey="21-22"
          hint="Questions 21 and 22 · Choose TWO letters, A–E. Which TWO points do Thomas and Jeanne make about Thomas’s sporting activities at school?"
          options={SPORTING_ACTIVITIES}
          value={answers['21-22']}
          onChange={onChangeMulti}
        />
      </section>
      <section className="mock4-two-answers mock4-second-two">
        <McqMulti
          groupKey="23-24"
          hint="Questions 23 and 24 · Choose TWO letters, A–E. Which TWO feelings did Thomas experience when he was in Kenya?"
          options={KENYA_FEELINGS}
          value={answers['23-24']}
          onChange={onChangeMulti}
        />
      </section>

      <section className="ielts-matching-section mock2-matching-block mock4-matching-block">
        <p className="ielts-question-range">Questions 25–30</p>
        <p>What comment do the students make about the development of each of the following items of sporting equipment?</p>
        <p className="ielts-paper-command">Choose <b>SIX</b> answers from the box and write the correct letter, A–H, next to Questions 25–30.</p>
        <OptionsBox title="Comments about the development of the equipment" options={EQUIPMENT_COMMENTS} />
        <SelectRows title="Items of sporting equipment" rows={SPORTING_EQUIPMENT} options={EQUIPMENT_COMMENTS} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

export function Mock4Part4({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part4">
      <div className="ielts-paper-heading"><b>PART 4</b><em>Questions 31–40</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>
      <section className="ielts-notes-box mock4-maple-box">
        <h2>Maple syrup</h2>

        <h3>What is maple syrup?</h3>
        <div className="mock4-note-grid">
          <div className="note-line">• <span>made from the sap of the maple tree</span></div>
          <div className="note-line">• <span>colour described as <NoteQuestion number={31} value={answers[31]} onChange={onChange} /></span></div>
          <div className="note-line">• <span>added to food or used in cooking</span></div>
          <div className="note-line">• <span>very <NoteQuestion number={32} value={answers[32]} onChange={onChange} /> compared to refined sugar</span></div>
        </div>

        <h3>The maple tree</h3>
        <div className="mock4-note-grid">
          <div className="note-line">• <span>has many species</span></div>
          <div className="note-line">• <span>needs moist soil but does not need fertiliser as well</span></div>
          <div className="note-line">• <span>needs sunny days and cool nights</span></div>
          <div className="note-line">• <span>best growing conditions and <NoteQuestion number={33} value={answers[33]} onChange={onChange} /> are in Canada and North America</span></div>
          <div className="note-line">• <span>maple leaf has been on the Canadian flag since 1964</span></div>
        </div>

        <h3>Early maple sugar producers</h3>
        <div className="mock4-note-grid">
          <div className="note-line">• <span>made holes in the tree trunks</span></div>
          <div className="note-line">• <span>used tree bark to make containers for collection</span></div>
          <div className="note-line">• <span>used hot <NoteQuestion number={34} value={answers[34]} onChange={onChange} /> to heat the sap</span></div>
          <div className="note-line">• <span>sweetened food and drink with sugar</span></div>
        </div>

        <h3>Today’s maple syrup</h3>
        <p className="mock4-subheading"><em>The trees</em></p>
        <div className="note-line">• <span>Tree trunks may not have the correct <NoteQuestion number={35} value={answers[35]} onChange={onChange} /> until they have been growing for 40 years.</span></div>
        <div className="note-line">• <span>The changing temperature and movement of water within the tree produces the sap.</span></div>
        <p className="mock4-subheading"><em>The production</em></p>
        <div className="note-line">• <span>A tap is drilled into the trunk and a <NoteQuestion number={36} value={answers[36]} onChange={onChange} /> carries the sap into a bucket.</span></div>
        <div className="note-line">• <span>Large pans of sap called evaporators are heated by means of a <NoteQuestion number={37} value={answers[37]} onChange={onChange} />.</span></div>
        <div className="note-line">• <span>A lot of <NoteQuestion number={38} value={answers[38]} onChange={onChange} /> is produced during the evaporation process.</span></div>
        <div className="note-line">• <span>‘Sugar sand’ is removed because it makes the syrup look <NoteQuestion number={39} value={answers[39]} onChange={onChange} /> and affects the taste.</span></div>
        <div className="note-line">• <span>The syrup is ready for use.</span></div>
        <div className="note-line">• <span>A huge quantity of sap is needed to make a <NoteQuestion number={40} value={answers[40]} onChange={onChange} /> of maple syrup.</span></div>
      </section>
    </div>
  );
}
