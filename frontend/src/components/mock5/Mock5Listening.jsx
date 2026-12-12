import NoteQuestion from '../NoteQuestion';
import { McqSingle } from '../McqQuestion';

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

export function Mock5Part1({ answers, onChange }) {
  const q = (number, prefix) => <NoteQuestion number={number} prefix={prefix} value={answers[number]} onChange={onChange} />;
  return (
    <div className="part-panel ielts-paper listening-paper-part1">
      <div className="ielts-paper-heading"><b>PART 1</b><em>Questions 1–10</em></div>
      <p className="ielts-paper-command">Complete the form below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD AND/OR A NUMBER</b> for each answer.</p>
      <section className="ielts-notes-box">
        <h2>North Star Camping Equipment</h2>
        <h3>Customer Order</h3>
        <div className="note-line"><span>Customer surname: <b>Greenaway</b></span></div>
        <div className="note-line"><span>Order reference: {q(1)}</span></div>

        <h3>Ordered items</h3>
        <div className="note-line"><span><b>Tent</b></span></div>
        <div className="note-line note-indent">– <span>family size</span></div>
        <div className="note-line note-indent">– <span>two doors</span></div>
        <div className="note-line"><span><b>Sleeping bags</b></span></div>
        <div className="note-line note-indent">– <span>the {q(2)} design</span></div>
        <div className="note-line"><span><b>Beds</b></span></div>
        <div className="note-line note-indent">– <span>four mattresses</span></div>
        <div className="note-line note-indent">– <span>a {q(3)}</span></div>
        <div className="note-line"><span><b>Cooking</b></span></div>
        <div className="note-line note-indent">– <span>a gas stove</span></div>
        <div className="note-line note-indent">– <span>a suitable water {q(4)}</span></div>
        <div className="note-line note-indent">– <span>a set of metal {q(5)}</span></div>
        <div className="note-line"><span><b>Other items</b></span></div>
        <div className="note-line note-indent">– <span>two torches made of {q(6)}</span></div>
        <div className="note-line note-indent">– <span>a {q(7)} set suitable for children</span></div>
        <div className="note-line note-indent">– <span>a recent {q(8)}</span></div>

        <h3>Delivery</h3>
        <div className="note-line"><span>Delivery address: 56, {q(9)} Street, Bayswater</span></div>
        <div className="note-line"><span>Delivery charge: {q(10, '$')}</span></div>
      </section>
    </div>
  );
}

const TRAIL_MCQS = [
  {
    number: 11,
    text: 'All entry points along the trail',
    options: {
      A: 'provide secure parking facilities for cars.',
      B: 'are within easy access from public roads.',
      C: 'have a regular shuttle bus service.',
    },
  },
  {
    number: 12,
    text: 'Which facility at the trail rest stations has been added as a result of a user survey?',
    options: { A: 'electric recharge points', B: 'picnic areas', C: 'maps and other information' },
  },
  {
    number: 13,
    text: 'On the Red Rock Walk, hikers are easily able to',
    options: {
      A: 'see many different plants.',
      B: 'enjoy spectacular scenic views.',
      C: 'identify a wide range of birds.',
    },
  },
  {
    number: 14,
    text: 'What does the speaker say about the River Walk in wintertime?',
    options: {
      A: 'There are not many other walkers in the area.',
      B: 'The area does not get much ice and snow.',
      C: 'It may not be possible to use this section of the trail.',
    },
  },
];

const HOSTEL_INFO = {
  A: 'only at weekends',
  B: 'voluntary donation expected',
  C: 'not yet available',
  D: 'help from guests requested',
  E: 'provided free',
  F: 'advance booking required',
  G: 'new equipment',
  H: 'available on first-come-first-served basis',
  I: 'special rate for children',
};

const HOSTEL_FACILITIES = [
  [15, 'dormitory beds'], [16, 'family rooms'], [17, 'clothes washing'],
  [18, 'meals'], [19, 'hot showers'], [20, 'bicycle rental'],
];

export function Mock5Part2({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 2</b><em>Questions 11–20</em></div>
      <p className="ielts-question-range">Questions 11–14</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h3 className="modules-title">The McFaddin hiking and nature trail</h3>
      <section className="ielts-mcq-list">
        {TRAIL_MCQS.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
        ))}
      </section>

      <section className="ielts-matching-section mock2-matching-block mock4-matching-block">
        <p className="ielts-question-range">Questions 15–20</p>
        <p>Which information is given about each of the following facilities at the Halfway Hostel?</p>
        <p className="ielts-paper-command">Choose <b>SIX</b> answers from the box and write the correct letter, <b>A–I</b>, next to Questions 15–20.</p>
        <OptionsBox title="Information" options={HOSTEL_INFO} />
        <SelectRows title="Facilities at the hostel" rows={HOSTEL_FACILITIES} options={HOSTEL_INFO} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

const SHAMPOO_MCQS = [
  {
    number: 21,
    text: 'Janet says that over time, shampoo has become',
    options: { A: 'a cheaper product.', B: 'more hygienic in its effects.', C: 'a different kind of commodity.' },
  },
  {
    number: 22,
    text: 'What does Janet say about ‘bad hair days’?',
    options: { A: 'They really do exist.', B: 'Women worry about them more than men.', C: 'Their name is inaccurate.' },
  },
  {
    number: 23,
    text: 'What do Janet and Michael say about the chemicals used in shampoos?',
    options: {
      A: 'All shampoos contain the same chemicals.',
      B: 'The chemicals are believed to be dangerous.',
      C: 'The presence of the chemicals is rarely publicised.',
    },
  },
  {
    number: 24,
    text: 'According to Janet, printing directly onto shampoo bottles, rather than onto labels,',
    options: { A: 'costs more.', B: 'looks less attractive.', C: 'takes a lot longer.' },
  },
  {
    number: 25,
    text: 'With regard to environmental issues, Michael and Janet want to investigate',
    options: {
      A: 'the appearance of shampoo bottles.',
      B: 'variations in the weight of shampoo bottles.',
      C: 'the source of recycled plastic in shampoo bottles.',
    },
  },
  {
    number: 26,
    text: 'Michael bases his own shampoo purchase decisions on his',
    options: {
      A: 'loyalty to certain brands.',
      B: 'desire to get value for money.',
      C: 'willingness to try new products.',
    },
  },
];

const ADVERTISING_FOCUSES = {
  A: 'link to relaxation',
  B: 'enviable lifestyle',
  C: 'natural ingredients',
  D: 'masculine image',
  E: 'product reliability',
  F: 'romantic interest',
  G: 'use by celebrities',
};

const SHAMPOO_ADS = [[27, 'Zing'], [28, 'Splash'], [29, 'Just go'], [30, 'Brozene']];

export function Mock5Part3({ answers, onChangeSingle, onChangeMatch }) {
  return (
    <div className="part-panel ielts-paper">
      <div className="ielts-paper-heading"><b>PART 3</b><em>Questions 21–30</em></div>
      <p className="ielts-question-range">Questions 21–26</p>
      <p className="ielts-paper-command">Choose the correct letter, <b>A, B or C.</b></p>
      <h3 className="modules-title">Shampoo Marketing Project</h3>
      <section className="ielts-mcq-list">
        {SHAMPOO_MCQS.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onChangeSingle} />
        ))}
      </section>

      <section className="ielts-matching-section mock2-matching-block mock4-matching-block">
        <p className="ielts-question-range">Questions 27–30</p>
        <p>According to the speakers, what is the main advertising focus of each of the following shampoo advertisements?</p>
        <p className="ielts-paper-command">Choose <b>FOUR</b> answers from the box and write the correct letter, <b>A–G</b>, next to Questions 27–30.</p>
        <OptionsBox title="Advertising focuses" options={ADVERTISING_FOCUSES} />
        <SelectRows title="Shampoo advertisements" rows={SHAMPOO_ADS} options={ADVERTISING_FOCUSES} answers={answers} onChange={onChangeMatch} />
      </section>
    </div>
  );
}

export function Mock5Part4({ answers, onChange }) {
  const q = (number) => <NoteQuestion number={number} value={answers[number]} onChange={onChange} />;
  return (
    <div className="part-panel ielts-paper listening-paper-part4">
      <div className="ielts-paper-heading"><b>PART 4</b><em>Questions 31–40</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>
      <section className="ielts-notes-box">
        <h2>Science in the Future</h2>
        <p>Scientists were asked to predict changes in their own field in the next 50 years.</p>

        <h3>Computer science</h3>
        <div className="note-line">• <span>The invention of computers is as significant as the discovery of how to create and use {q(31)}.</span></div>
        <div className="note-line">• <span>Computers will be seen as being {q(32)}.</span></div>

        <h3>Psychology</h3>
        <div className="note-line">• <span>Research will become much more {q(33)}, and also more practical since more {q(34)} will be working in the field.</span></div>
        <div className="note-line">• <span>Imaging devices will give information about the behaviour of the {q(35)}.</span></div>

        <h3>Genetics</h3>
        <div className="note-line">• <span>With increased life expectancy, it is important to consider the {q(36)} of elderly people’s lives.</span></div>
        <div className="note-line">• <span>Knowledge of a person’s genome will indicate whether they are likely to be affected by a {q(37)}.</span></div>
        <div className="note-line">• <span>The approach to treatment will be on an increasingly {q(38)} basis.</span></div>

        <h3>Zoology</h3>
        <div className="note-line">• <span>People can explore the world via satellite.</span></div>
        <div className="note-line">• <span>For example, it is possible to see the effects of the destruction of {q(39)} in East Africa.</span></div>
        <div className="note-line">• <span>Such increased awareness should enable us to do more to look after the {q(40)}.</span></div>
      </section>
    </div>
  );
}
