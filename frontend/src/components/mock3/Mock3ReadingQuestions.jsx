import NoteQuestion from '../NoteQuestion';
import { McqSingle, McqMulti } from '../McqQuestion';
import TrueFalseQuestion from '../reading/TrueFalseQuestion';

function SelectQuestion({ number, text, letters, value, onChange }) {
  return (
    <div className="match-row mock2-reading-match mock3-reading-match">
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

const TFNG_6_13 = {
  6: 'Significant numbers of thylacines were killed by humans from the 1830s onwards.',
  7: 'Several thylacines were born in zoos during the late 1800s.',
  8: 'John Gould’s prediction about the thylacine surprised some biologists.',
  9: 'In the early 1900s, many scientists became worried about the possible extinction of the thylacine.',
  10: 'T. T. Flynn’s proposal to rehome captive thylacines on an island proved to be impractical.',
  11: 'There were still reasonable numbers of thylacines in existence when a piece of legislation protecting the species during their breeding season was passed.',
  12: 'From 1930 to 1936, the only known living thylacines were all in captivity.',
  13: 'Attempts to find living thylacines are now rarely made.',
};

export function Mock3ReadingPart1({ answers, onNoteChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 1–13</div>
        <div className="part-title">The thylacine</div>
      </div>

      <div className="q-group mock2-reading-notes mock3-reading-notes">
        <div className="mcq-hint">Questions 1–5 · Complete the notes below. Choose <b>ONE WORD ONLY</b> from the passage for each answer.</div>
        <div className="q-group-title">The thylacine</div>
        <div className="q-group-sub"><b>Appearance and behaviour</b></div>
        <div className="note-line dim">• looked rather like a dog</div>
        <div className="note-line dim">• had a series of stripes along its body and tail</div>
        <div className="note-line">• ate an entirely <NoteQuestion number={1} value={answers[1]} onChange={onNoteChange} /> diet</div>
        <div className="note-line">• probably depended mainly on <NoteQuestion number={2} value={answers[2]} onChange={onNoteChange} /> when hunting</div>
        <div className="note-line">• young spent first months of life inside its mother’s <NoteQuestion number={3} value={answers[3]} onChange={onNoteChange} /></div>
        <div className="q-group-sub mock3-notes-sub"><b>Decline and extinction</b></div>
        <div className="note-line">• last evidence in mainland Australia is a 3,100-year-old <NoteQuestion number={4} value={answers[4]} onChange={onNoteChange} /></div>
        <div className="note-line dim">• probably went extinct in mainland Australia due to animals known as dingoes</div>
        <div className="note-line">• reduction in <NoteQuestion number={5} value={answers[5]} onChange={onNoteChange} /> and available sources of food were partly responsible for decline in Tasmania</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 6–13 · Do the following statements agree with the information given in Reading Passage 1?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_6_13).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>
    </div>
  );
}

const SECTIONS_14_20 = {
  14: 'examples of a range of potential environmental advantages of oil palm tree cultivation',
  15: 'description of an organisation which controls the environmental impact of palm oil production',
  16: 'examples of the widespread global use of palm oil',
  17: 'reference to a particular species which could benefit the ecosystem of oil palm plantations',
  18: 'figures illustrating the rapid expansion of the palm oil industry',
  19: 'an economic justification for not opposing the palm oil industry',
  20: 'examples of creatures badly affected by the establishment of oil palm plantations',
};

const RSPO_OPTIONS = {
  A: 'Its membership has grown steadily over the course of the last decade.',
  B: 'It demands that certified producers be open and honest about their practices.',
  C: 'It took several years to establish its set of criteria for sustainable palm oil certification.',
  D: 'Its regulations regarding sustainability are stricter than those governing other industries.',
  E: 'It was formed at the request of environmentalists concerned about the loss of virgin forests.',
};

export function Mock3ReadingPart2({ answers, onNoteChange, onMatchChange, onMultiChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 14–26</div>
        <div className="part-title">Palm oil</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 14–20 · Reading Passage 2 has eight sections, A–H. Which section contains the following information?</div>
        {Object.entries(SECTIONS_14_20).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group mock3-reading-multi">
        <McqMulti
          groupKey="21-22"
          hint="Questions 21 and 22 · Choose TWO letters, A–E. Which TWO statements are made about the Roundtable on Sustainable Palm Oil (RSPO)?"
          options={RSPO_OPTIONS}
          value={answers['21-22']}
          onChange={onMultiChange}
        />
      </div>

      <div className="q-group mock2-sentence-completion mock3-sentence-completion">
        <div className="mcq-hint">Questions 23–26 · Complete the sentences below. Choose <b>NO MORE THAN TWO WORDS</b> from the passage for each answer.</div>
        <div className="note-line">One advantage of palm oil for manufacturers is that it stays <NoteQuestion number={23} value={answers[23]} onChange={onNoteChange} /> even when not refrigerated.</div>
        <div className="note-line">The <NoteQuestion number={24} value={answers[24]} onChange={onNoteChange} /> is the best known of the animals suffering habitat loss as a result of the spread of oil palm plantations.</div>
        <div className="note-line">As one of its criteria for the certification of sustainable palm oil, the RSPO insists that growers check <NoteQuestion number={25} value={answers[25]} onChange={onNoteChange} /> on a routine basis.</div>
        <div className="note-line">Ellwood and his researchers are looking into whether the bird’s nest fern could restore <NoteQuestion number={26} value={answers[26]} onChange={onNoteChange} /> in areas where oil palm trees are grown.</div>
      </div>
    </div>
  );
}

const MCQ_27_31 = [
  {
    number: 27,
    text: 'What point does Shester make about Barr’s book in the first paragraph?',
    options: {
      A: 'It gives a highly original explanation for urban development.',
      B: 'Elements of Barr’s research papers are incorporated throughout the book.',
      C: 'Other books that are available on the subject have taken a different approach.',
      D: 'It covers a range of factors that affected the development of New York.',
    },
  },
  {
    number: 28,
    text: 'How does Shester respond to the information in the book about tenements?',
    options: {
      A: 'She describes the reasons for Barr’s interest.',
      B: 'She indicates a potential problem with Barr’s analysis.',
      C: 'She compares Barr’s conclusion with that of other writers.',
      D: 'She provides details about the sources Barr used for his research.',
    },
  },
  {
    number: 29,
    text: 'What does Shester say about chapter six of the book?',
    options: {
      A: 'It contains conflicting data.',
      B: 'It focuses too much on possible trends.',
      C: 'It is too specialised for most readers.',
      D: 'It draws on research that is out of date.',
    },
  },
  {
    number: 30,
    text: 'What does Shester suggest about the chapters focusing on the 1920s building boom?',
    options: {
      A: 'The information should have been organised differently.',
      B: 'More facts are needed about the way construction was financed.',
      C: 'The explanation that is given for the building boom is unlikely.',
      D: 'Some parts will have limited appeal to certain people.',
    },
  },
  {
    number: 31,
    text: 'What impresses Shester the most about the chapter on land values?',
    options: {
      A: 'the broad time period that is covered',
      B: 'the interesting questions that Barr asks',
      C: 'the nature of the research into the topic',
      D: 'the recommendations Barr makes for the future',
    },
  },
];

const YNNG_32_35 = {
  32: 'The description in the first chapter of how New York probably looked from the air in the early 1600s lacks interest.',
  33: 'Chapters two and three prepare the reader well for material yet to come.',
  34: 'The biggest problem for many nineteenth-century New York immigrant neighbourhoods was a lack of amenities.',
  35: 'In the nineteenth century, New York’s immigrant neighbourhoods tended to concentrate around the harbour.',
};

const BEDROCK_OPTIONS = {
  A: 'development plans', B: 'deep excavations', C: 'great distance', D: 'excessive expense',
  E: 'impossible tasks', F: 'associated risks', G: 'water level', H: 'specific areas',
  I: 'total expenditure', J: 'construction guidelines',
};

const BEDROCK_ROWS = [
  [36, 'the lack of bedrock close to the surface does not explain why skyscrapers are absent from'],
  [37, 'the increased cost of foundations cannot be regarded as'],
  [38, 'especially when the foundation cost is compared to'],
  [39, 'the use of caissons makes these possible'],
  [40, 'Barr also discusses their'],
];

export function Mock3ReadingPart3({ answers, onMatchChange, onTfngChange, onSingleChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 27–40</div>
        <div className="part-title">Building the Skyline</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 27–31 · Choose the correct letter, A, B, C or D.</div>
        {MCQ_27_31.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onSingleChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 32–35 · Do the following statements agree with the claims of the writer in Reading Passage 3?</div>
        <div className="rc-instruction-box"><b>YES</b> if the statement agrees · <b>NO</b> if it contradicts · <b>NOT GIVEN</b> if it is impossible to say</div>
        {Object.entries(YNNG_32_35).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} mode="ynng" />
        ))}
      </div>

      <div className="q-group mock3-bedrock-summary">
        <div className="mcq-hint">Questions 36–40 · Complete the summary using the list of phrases, A–J, below.</div>
        <div className="q-group-title">The bedrock myth</div>
        <div className="word-bank">
          {Object.entries(BEDROCK_OPTIONS).map(([letter, text]) => <div className="word-bank-item" key={letter}><b>{letter}</b>{text}</div>)}
        </div>
        {BEDROCK_ROWS.map(([number, text]) => (
          <SelectQuestion key={number} number={number} text={`${text} ...`} letters={Object.keys(BEDROCK_OPTIONS)} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>
    </div>
  );
}
