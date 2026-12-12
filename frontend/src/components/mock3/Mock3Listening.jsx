import NoteQuestion from '../NoteQuestion';
import { McqSingle, McqMulti } from '../McqQuestion';

const CHILDCARE_FACTS = {
  A: 'It started recently.',
  B: 'More children attend after school than before school.',
  C: 'An average of 50 children attend in the mornings.',
  D: 'A child cannot attend both the before and after school sessions.',
  E: 'The maximum number of children who can attend is 70.',
};

const CHILDCARE_MCQS = [
  {
    number: 13,
    text: 'How much does childcare cost for a complete afternoon session per child?',
    options: { A: '£3.50', B: '£5.70', C: '£7.20' },
  },
  {
    number: 14,
    text: 'What does the manager say about food?',
    options: {
      A: 'Children with allergies should bring their own food.',
      B: 'Children may bring healthy snacks with them.',
      C: 'Children are given a proper meal at 5 p.m.',
    },
  },
  {
    number: 15,
    text: 'What is different about arrangements in the school holidays?',
    options: {
      A: 'Children from other schools can attend.',
      B: 'Older children can attend.',
      C: 'A greater number of children can attend.',
    },
  },
];

const ACTIVITY_INFORMATION = {
  A: 'has limited availability',
  B: 'is no longer available',
  C: 'is for over 8s only',
  D: 'requires help from parents',
  E: 'involves an additional fee',
  F: 'is a new activity',
  G: 'was requested by children',
};
const ACTIVITIES = [[16, 'Spanish'], [17, 'Music'], [18, 'Painting'], [19, 'Yoga'], [20, 'Cooking']];

const PLACEMENT_MCQS = [
  {
    number: 21,
    text: 'Holly has chosen the Orion Stadium placement because',
    options: { A: 'it involves children.', B: 'it is outdoors.', C: 'it sounds like fun.' },
  },
  {
    number: 22,
    text: 'Which aspect of safety does Dr Green emphasise most?',
    options: {
      A: 'ensuring children stay in the stadium',
      B: 'checking the equipment children will use',
      C: 'removing obstacles in changing rooms',
    },
  },
  {
    number: 23,
    text: 'What does Dr Green say about the spectators?',
    options: {
      A: 'They can be hard to manage.',
      B: 'They make useful volunteers.',
      C: 'They shouldn’t take photographs.',
    },
  },
  {
    number: 24,
    text: 'What has affected the schedule in the past?',
    options: { A: 'bad weather', B: 'an injury', C: 'extra time' },
  },
];

const IMPORTANT_ASPECTS = {
  A: 'being flexible',
  B: 'focusing on details',
  C: 'having a smart appearance',
  D: 'hiding your emotions',
  E: 'relying on experts',
  F: 'trusting your own views',
  G: 'doing one thing at a time',
  H: 'thinking of the future',
};
const MANAGEMENT_SKILLS = [
  [25, 'Communication'], [26, 'Organisation'], [27, 'Time management'],
  [28, 'Creativity'], [29, 'Leadership'], [30, 'Networking'],
];

function OptionsBox({ title, options }) {
  return (
    <div className="opinions-box mock3-options-box">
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
    <div className="mock2-select-list mock3-select-list">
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

export function Mock3Part1({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part1">
      <div className="ielts-paper-heading"><b>PART 1</b><em>Questions 1–10</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD AND/OR A NUMBER</b> for each answer.</p>
      <section className="ielts-notes-box mock3-surfing-box">
        <h2>Advice on surfing holidays</h2>
        <h3>Jack’s advice</h3>
        <div className="note-line">• <span>Recommends surfing for <NoteQuestion number={1} value={answers[1]} onChange={onChange} /> holidays in the summer</span></div>
        <div className="note-line">• <span>Need to be quite <NoteQuestion number={2} value={answers[2]} onChange={onChange} /></span></div>

        <h3>Irish surfing locations</h3>
        <div className="note-line">• <span>County Clare</span></div>
        <div className="note-line note-indent">– <span>Lahinch has some good quality <NoteQuestion number={3} value={answers[3]} onChange={onChange} /> and surf schools</span></div>
        <div className="note-line note-indent">– <span>There are famous cliffs nearby</span></div>
        <div className="note-line">• <span>County Mayo</span></div>
        <div className="note-line note-indent">– <span>Good surf school at <NoteQuestion number={4} value={answers[4]} onChange={onChange} /> beach</span></div>
        <div className="note-line note-indent">– <span>Surf camp lasts for one <NoteQuestion number={5} value={answers[5]} onChange={onChange} /></span></div>
        <div className="note-line note-indent">– <span>Can also explore the local <NoteQuestion number={6} value={answers[6]} onChange={onChange} /> by kayak</span></div>

        <h3>Weather</h3>
        <div className="note-line">• <span>Best month to go: <NoteQuestion number={7} value={answers[7]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>Average temperature in summer: approx. <NoteQuestion number={8} value={answers[8]} onChange={onChange} /> degrees</span></div>

        <h3>Costs</h3>
        <div className="note-line">• <span>Equipment</span></div>
        <div className="note-line note-indent">– <span>Wetsuit and surfboard: <NoteQuestion number={9} value={answers[9]} onChange={onChange} /> euros per day</span></div>
        <div className="note-line note-indent">– <span>Also advisable to hire <NoteQuestion number={10} value={answers[10]} onChange={onChange} /> for warmth</span></div>
      </section>
    </div>
  );
}

export function Mock3Part2({ answers, onChangeSingle, onChangeMulti, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 2</b><em>Questions 11–20</em></div>
      <section className="mock3-two-answers">
        <McqMulti
          groupKey="11-12"
          hint="Questions 11 and 12 · Choose TWO letters, A–E. Which TWO facts are given about the school’s extended hours childcare service?"
          options={CHILDCARE_FACTS}
          value={answers['11-12']}
          onChange={onChangeMulti}
        />
      </section>

      <section className="mock3-later-mcqs">
        <p className="ielts-question-range">Questions 13–15</p>
        <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
        <div className="ielts-mcq-list">
          {CHILDCARE_MCQS.map((question) => (
            <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
          ))}
        </div>
      </section>

      <section className="ielts-matching-section mock2-matching-block mock3-matching-block">
        <p className="ielts-question-range">Questions 16–20</p>
        <p>What information is given about each of the following activities on offer?</p>
        <p className="ielts-paper-command">Choose <b>FIVE</b> answers from the box and write the correct letter, A–G, next to Questions 16–20.</p>
        <OptionsBox title="Information" options={ACTIVITY_INFORMATION} />
        <SelectRows title="Activities" rows={ACTIVITIES} options={ACTIVITY_INFORMATION} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

export function Mock3Part3({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 3</b><em>Questions 21–30</em></div>
      <p className="ielts-question-range">Questions 21–24</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h2 className="ielts-centred-title">Holly’s Work Placement Tutorial</h2>
      <section className="ielts-mcq-list">
        {PLACEMENT_MCQS.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
        ))}
      </section>

      <section className="ielts-matching-section mock2-matching-block mock3-matching-block">
        <p className="ielts-question-range">Questions 25–30</p>
        <p>What do Holly and her tutor agree is an important aspect of each of the following events management skills?</p>
        <p className="ielts-paper-command">Choose <b>SIX</b> answers from the box and write the correct letter, A–H, next to Questions 25–30.</p>
        <OptionsBox title="Important aspects" options={IMPORTANT_ASPECTS} />
        <SelectRows title="Events management skills" rows={MANAGEMENT_SKILLS} options={IMPORTANT_ASPECTS} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

export function Mock3Part4({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part4">
      <div className="ielts-paper-heading"><b>PART 4</b><em>Questions 31–40</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>
      <section className="ielts-notes-box mock3-bird-box">
        <h2>Bird Migration Theory</h2>
        <p>Most birds are believed to migrate seasonally.</p>

        <h3>Hibernation theory</h3>
        <div className="note-line">• <span>It was believed that birds hibernated underwater or buried themselves in <NoteQuestion number={31} value={answers[31]} onChange={onChange} />.</span></div>
        <div className="note-line">• <span>This theory was disproved by experiments on caged birds.</span></div>

        <h3>Transmutation theory</h3>
        <div className="note-line">• <span>Aristotle believed birds changed from one species into another in summer and winter.</span></div>
        <div className="note-line note-indent">– <span>In autumn he observed that redstarts experience the loss of <NoteQuestion number={32} value={answers[32]} onChange={onChange} /> and thought they then turned into robins.</span></div>
        <div className="note-line note-indent">– <span>Aristotle’s assumptions were logical because the two species of birds had a similar <NoteQuestion number={33} value={answers[33]} onChange={onChange} />.</span></div>

        <h3>17th century</h3>
        <div className="note-line">• <span>Charles Morton popularised the idea that birds fly to the <NoteQuestion number={34} value={answers[34]} onChange={onChange} /> in winter.</span></div>

        <h3>Scientific developments</h3>
        <div className="note-line">• <span>In 1822, a stork was killed in Germany which had an African spear in its <NoteQuestion number={35} value={answers[35]} onChange={onChange} />.</span></div>
        <div className="note-line note-indent">– <span>previously there had been no <NoteQuestion number={36} value={answers[36]} onChange={onChange} /> that storks migrate to Africa</span></div>
        <div className="note-line">• <span>Little was known about the <NoteQuestion number={37} value={answers[37]} onChange={onChange} /> and journeys of migrating birds until the practice of ringing was established.</span></div>
        <div className="note-line note-indent">– <span>It was thought large birds carried small birds on some journeys because they were considered incapable of travelling across huge <NoteQuestion number={38} value={answers[38]} onChange={onChange} />.</span></div>
        <div className="note-line note-indent">– <span>Ringing depended on what is called the <NoteQuestion number={39} value={answers[39]} onChange={onChange} prefix="‘" />’ of dead birds.</span></div>
        <div className="note-line">• <span>In 1931, the first <NoteQuestion number={40} value={answers[40]} onChange={onChange} /> to show the migration of European birds was printed.</span></div>
      </section>
    </div>
  );
}
