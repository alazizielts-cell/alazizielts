import NoteQuestion from '../NoteQuestion';
import { McqSingle } from '../McqQuestion';
import TrueFalseQuestion from '../reading/TrueFalseQuestion';

function SelectQuestion({ number, text, letters, value, onChange }) {
  return (
    <div className="match-row mock2-reading-match mock4-reading-match">
      <span className="match-num">{number}</span>
      <span className="match-label">{text}</span>
      <select
        className={`match-select ${value ? 'answered' : ''}`}
        value={value || ''}
        onChange={(event) => onChange(number, event.target.value)}
        aria-label={`Answer ${number}`}
      >
        <option value="">Select</option>
        {letters.map((letter) => <option key={letter} value={letter}>{letter}</option>)}
      </select>
    </div>
  );
}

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

function ShortAnswers({ questions, answers, onChange }) {
  return Object.entries(questions).map(([number, text]) => (
    <div className="note-line mock5-short-answer" key={number}>
      <span>{text} <NoteQuestion number={Number(number)} value={answers[number]} onChange={onChange} /></span>
    </div>
  ));
}

const HEADINGS = {
  i: 'Sea turtles are found in unusual locations',
  ii: 'Unique features of the Leatherbacks',
  iii: 'The Leatherback’s contribution',
  iv: 'Methods used for routes tracking',
  v: 'Predict the migration routes',
  vi: 'Remains multiplicity within the species',
  vii: 'The progress of hatching',
  viii: 'The fate of the lost turtles',
  ix: 'How trips suppose to look like?',
  x: 'Factors leading to population decline',
};

const HEADING_QUESTIONS = {
  1: 'Paragraph B', 2: 'Paragraph C', 3: 'Paragraph D',
  4: 'Paragraph E', 5: 'Paragraph F', 6: 'Paragraph G',
};

const SHORT_7_13 = {
  7: 'How many Leatherback turtles are there in the world?',
  8: 'What is the most noticeable difference between other sea turtles and leatherbacks?',
  9: 'What caused leatherback turtles to die in Irish waters?',
  10: 'Where did the four turtles probably come from?',
  11: 'By which means can sea turtles retrace their migratory paths?',
  12: 'For what purpose are Green Sea turtles killed by people?',
  13: 'What kind of species will benefit from a decline in Leatherback population?',
};

export function Mock5ReadingPart1({ answers, onNoteChange, onMatchChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 1–13</div>
        <div className="part-title">Save the Turtles</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 1–6 · Choose the most suitable heading for paragraphs B–G from the list of headings below. <b>NB</b> There are more headings than paragraphs, so you will not use them all.</div>
        <OptionsBox title="List of Headings" options={HEADINGS} />
        {Object.entries(HEADING_QUESTIONS).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={Object.keys(HEADINGS)} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 7–13 · Answer the questions below. Write <b>NO MORE THAN THREE WORDS</b> from the passage for each answer.</div>
        <ShortAnswers questions={SHORT_7_13} answers={answers} onChange={onNoteChange} />
      </div>
    </div>
  );
}

const INFO_14_19 = {
  14: 'Desertification poses a threat to people worldwide.',
  15: 'It is difficult to describe the process of desertification.',
  16: 'Desertification may alter local climates.',
  17: 'People have misconceptions regarding desertification origins.',
  18: 'It is hard to notice desertification in its early stages.',
  19: 'Straw grids diminish the swiftness of the surface wind.',
};

const YNNG_20_23 = {
  20: 'All desert borders are difficult to define.',
  21: 'Desertification is a reversible process.',
  22: 'Part of the Great Plains did not become a so-called “Dust Bowl” until almost 1950.',
  23: 'Nomads cannot get away from the desert because of their current land-use methods.',
};

export function Mock5ReadingPart2({ answers, onNoteChange, onMatchChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 14–26</div>
        <div className="part-title">Desertification</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 14–19 · Reading Passage 2 contains nine paragraphs, A–I. Which paragraphs state the following information?</div>
        {Object.entries(INFO_14_19).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I']} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 20–23 · Do the following statements agree with the claims of the writer in Reading Passage 2?</div>
        <div className="rc-instruction-box"><b>YES</b> if the statement agrees with the views of the writer · <b>NO</b> if it contradicts them · <b>NOT GIVEN</b> if it is impossible to say what the writer thinks</div>
        {Object.entries(YNNG_20_23).map(([number, text]) => (
          <TrueFalseQuestion key={number} mode="ynng" number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 24–26 · Complete the summary below. Use <b>NO MORE THAN THREE WORDS</b> from the passage for each answer.</div>
        <p>
          Tree fences or grass belts planted inside oases can catch sand in the wind and <NoteQuestion number={24} value={answers[24]} onChange={onNoteChange} /> these areas as well. The “Green Wall” is an example. Water resource management and prevention of <NoteQuestion number={25} value={answers[25]} onChange={onNoteChange} /> are also effective in protecting lands. Scientists are trying to find <NoteQuestion number={26} value={answers[26]} onChange={onNoteChange} /> to protect the vulnerable soil.
        </p>
      </div>
    </div>
  );
}

const ENDINGS = {
  A: 'depends on many factors including climate.',
  B: 'depends on the management and solution of disputes.',
  C: 'is not only of technological advance but more of institutional renovation.',
  D: 'also depends on the availability of some traditional resources.',
};

const STEMS_27_30 = {
  27: 'The definition of ingenuity',
  28: 'The requirement for ingenuity',
  29: 'The creation of social wealth',
  30: 'The stability of society',
};

const MCQ_31_33 = [
  {
    number: 31,
    text: 'What does the author say about the incremental change of the last 100 years?',
    options: {
      A: 'It has become a hot scholastic discussion among environmentalists.',
      B: 'Its significance is often not noticed.',
      C: 'It has reshaped the natural environments we live in.',
      D: 'It benefited a much larger population than ever.',
    },
  },
  {
    number: 32,
    text: 'The combination of changes has made life:',
    options: { A: 'easier', B: 'faster', C: 'slower', D: 'less sophisticated' },
  },
  {
    number: 33,
    text: 'What does the author say about the natural systems?',
    options: {
      A: 'New technologies are being developed to predict change with precision.',
      B: 'Natural systems are often more sophisticated than other systems.',
      C: 'Minor alterations may cause natural systems to change dramatically.',
      D: 'Technological developments have rendered human being more independent of natural systems.',
    },
  },
];

const TFNG_34_40 = {
  34: 'The demand for ingenuity has been growing during the past 100 years.',
  35: 'The ingenuity we have may be inappropriate for solving problems at hand.',
  36: 'There are very few who can understand the complex systems of the present world.',
  37: 'More information will help us to make better decisions.',
  38: 'The next generation will blame the current government for their conduct.',
  39: 'Science tends to develop faster in certain areas than others.',
  40: 'Social science develops especially slowly because it is not as important as natural science.',
};

export function Mock5ReadingPart3({ answers, onMatchChange, onTfngChange, onSingleChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 27–40</div>
        <div className="part-title">The Ingenuity Gap</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 27–30 · Complete each sentence with the appropriate answer, A, B, C or D.</div>
        <OptionsBox title="Sentence endings" options={ENDINGS} />
        {Object.entries(STEMS_27_30).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={Object.keys(ENDINGS)} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 31–33 · Choose the correct letter, A, B, C or D.</div>
        {MCQ_31_33.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onSingleChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 34–40 · Do the following statements agree with the information given in Reading Passage 3?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_34_40).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>
    </div>
  );
}
