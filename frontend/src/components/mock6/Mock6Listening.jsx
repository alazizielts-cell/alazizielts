import NoteQuestion from '../NoteQuestion';
import { McqSingle, McqMulti } from '../McqQuestion';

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

export function Mock6Part1({ answers, onChange }) {
  const q = (number) => <NoteQuestion number={number} value={answers[number]} onChange={onChange} />;
  return (
    <div className="part-panel ielts-paper listening-paper-part1">
      <div className="ielts-paper-heading"><b>PART 1</b><em>Questions 1–10</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>NO MORE THAN TWO WORDS AND/OR A NUMBER</b> for each answer.</p>
      <section className="ielts-notes-box">
        <h2>The International School, Dubai</h2>

        <h3>General Information and facilities</h3>
        <div className="note-line">• <span>Two departments: Lower school, Middle school</span></div>
        <div className="note-line">• <span>Location of school opposite the {q(1)}</span></div>
        <div className="note-line">• <span>School address: Meadows Drive, Dubai</span></div>
        <div className="note-line">• <span>Uniform: a {q(2)} shirt, black trousers or shorts</span></div>
        <div className="note-line">• <span>Lessons from 7.20 until {q(3)}, Sunday – Thursday</span></div>
        <div className="note-line">• <span>Children on Early Start programme are given {q(4)} before school starts</span></div>
        <div className="note-line">• <span>Late Stay activities:</span></div>
        <div className="note-line note-indent">– <span>playtime</span></div>
        <div className="note-line note-indent">– <span>help with homework</span></div>
        <div className="note-line note-indent">– <span>current term’s sport activity is {q(5)}</span></div>
        <div className="note-line">• <span>Music {q(6)} lessons held on Tuesdays</span></div>
        <div className="note-line">• <span>Languages {q(7)} from age 7</span></div>

        <h3>Meeting with Head Teacher</h3>
        <div className="note-line"><span>Name of Head Teacher: Elizabeth Rose</span></div>
        <div className="note-line"><span>Day: {q(8)}</span></div>
        <div className="note-line"><span>Time: {q(9)}</span></div>
        <div className="note-line"><span>Can talk to the {q(10)} teacher in coffee break</span></div>
      </section>
    </div>
  );
}

const SKI_MCQS = [
  {
    number: 11,
    text: 'Why does the speaker recommend the Sky Hotel?',
    options: {
      A: 'Because it is quite comfortable.',
      B: 'Because it provides ski and snowboard equipment rentals.',
      C: 'Because it has a health and sports club.',
    },
  },
  {
    number: 12,
    text: 'What is new in this year’s exhibition?',
    options: { A: 'photos of top ski resorts worldwide', B: 'ski equipment', C: 'computer simulation' },
  },
  {
    number: 13,
    text: 'How do people enter the skiing and snowboarding competition?',
    options: {
      A: 'They can send emails to the committee.',
      B: 'They can fill out the back of the entrance ticket.',
      C: 'They can check out the exhibition newsletter.',
    },
  },
  {
    number: 14,
    text: 'What did the media focus on this year?',
    options: { A: 'not enough snow', B: 'reduction in fee', C: 'the decline of participants' },
  },
  {
    number: 15,
    text: 'Why does the speaker recommend the ski program?',
    options: {
      A: 'The instructors are quite friendly and patient.',
      B: 'It includes lessons and sessions that suit only beginners.',
      C: 'It provides special offers at the moment.',
    },
  },
];

const PRESENTATION_TOPICS = {
  A: 'exploring new destinations',
  B: 'how to make the skiing boots comfortable',
  C: 'how to become a ski instructor',
  D: 'how to combine other activities with skiing',
  E: 'how to improve the skills of skiing',
  F: 'information about skiing safety',
};

const PRESENTATIONS = [
  [16, 'Simon’s talk'], [17, 'Solution'], [18, 'Film'], [19, 'Tricks'], [20, 'Johnson’s talk'],
];

export function Mock6Part2({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 2</b><em>Questions 11–20</em></div>
      <p className="ielts-question-range">Questions 11–15</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <section className="ielts-mcq-list">
        {SKI_MCQS.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
        ))}
      </section>

      <section className="ielts-matching-section mock2-matching-block mock4-matching-block">
        <p className="ielts-question-range">Questions 16–20</p>
        <p className="ielts-paper-command">Choose <b>FIVE</b> answers from the box and write the correct letter, <b>A–F</b>, next to Questions 16–20.</p>
        <OptionsBox title="Topics" options={PRESENTATION_TOPICS} />
        <SelectRows title="Presentation" rows={PRESENTATIONS} options={PRESENTATION_TOPICS} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

const FOOT_MCQS = [
  {
    number: 21,
    text: 'John and Cath’s presentation plans are different in',
    options: { A: 'the examples used.', B: 'the order of information.', C: 'the main points made.' },
  },
  {
    number: 22,
    text: 'What do the students agree about the anatomy section of their presentation?',
    options: {
      A: 'It would be better if Cath spoke about it.',
      B: 'It should be kept quite short.',
      C: 'It should be based on information from the internet.',
    },
  },
  {
    number: 23,
    text: 'What do the students agree to include in the last section?',
    options: { A: 'visual of injuries', B: 'demonstrations of treatment', C: 'interviews with patients' },
  },
  {
    number: 24,
    text: 'What is said about the different types of heel injury?',
    options: {
      A: 'Diagnosis is straightforward.',
      B: 'They are expensive to treat.',
      C: 'Some are more serious than others.',
    },
  },
  {
    number: 25,
    text: 'On the subjects of causes of heel injuries, the students agree to',
    options: {
      A: 'focus on a single reason.',
      B: 'reject certain approaches.',
      C: 'use a source written by their professor.',
    },
  },
  {
    number: 26,
    text: 'What does Cath say about stretching as a treatment?',
    options: {
      A: 'It is potentially risky.',
      B: 'It is commonly confused with strengthening.',
      C: 'It is the least effective part of treatment.',
    },
  },
];

const TREATMENTS = { A: 'massage', B: 'ultrasound', C: 'rest', D: 'balancing exercises', E: 'ice' };
const REHAB_SPORTS = { A: 'swimming', B: 'weight-training', C: 'running on grass', D: 'cycling', E: 'jumping' };

export function Mock6Part3({ answers, onChangeSingle, onChangeMulti }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 3</b><em>Questions 21–30</em></div>
      <p className="ielts-question-range">Questions 21–26</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h3 className="modules-title">Presentation on foot injuries among sports players</h3>
      <section className="ielts-mcq-list">
        {FOOT_MCQS.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
        ))}
      </section>
      <section className="mock4-two-answers">
        <McqMulti
          groupKey="27-28"
          hint="Questions 27 and 28 · Choose TWO letters, A–E. Which TWO treatment techniques did the female runner find useful for her swollen heel?"
          options={TREATMENTS}
          value={answers['27-28']}
          onChange={onChangeMulti}
        />
      </section>
      <section className="mock4-two-answers mock4-second-two">
        <McqMulti
          groupKey="29-30"
          hint="Questions 29 and 30 · Choose TWO letters, A–E. Which TWO sports did the male sprinter find most effective during his rehabilitation programme?"
          options={REHAB_SPORTS}
          value={answers['29-30']}
          onChange={onChangeMulti}
        />
      </section>
    </div>
  );
}

export function Mock6Part4({ answers, onChange }) {
  const q = (number) => <NoteQuestion number={number} value={answers[number]} onChange={onChange} />;
  return (
    <div className="part-panel ielts-paper listening-paper-part4">
      <div className="ielts-paper-heading"><b>PART 4</b><em>Questions 31–40</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>
      <section className="ielts-notes-box">
        <h2>Survival Strategies of Male Lizards</h2>

        <h3>Detection and Defense</h3>
        <div className="note-line">• <span>Male lizards rely on their sense of {q(31)} to detect predators.</span></div>
        <div className="note-line">• <span>Some species mimic their predators, such as {q(32)}, to confuse attackers.</span></div>
        <div className="note-line">• <span>Experiments with models made of {q(33)} helped researchers study predator behavior.</span></div>

        <h3>Physical Adaptations</h3>
        <div className="note-line">• <span>Certain parts of a lizard’s body are {q(34)} to reduce injuries during attacks.</span></div>
        <div className="note-line">• <span>Environmental {q(35)} influences how male lizards adapt to predators.</span></div>
        <div className="note-line">• <span>Lizards use {q(36)} as shields to hide and protect themselves.</span></div>

        <h3>Behavioral Responses</h3>
        <div className="note-line">• <span>Regenerating {q(37)} helps male lizards recover after being injured by predators.</span></div>
        <div className="note-line">• <span>Head-bobbing by lizards is a defense mechanism to protect their {q(38)}.</span></div>
        <div className="note-line">• <span>Tails help male lizards maintain {q(39)} when escaping predators.</span></div>
        <div className="note-line">• <span>Male lizards survive attacks by closely monitoring their surroundings through {q(40)}.</span></div>
      </section>
    </div>
  );
}
