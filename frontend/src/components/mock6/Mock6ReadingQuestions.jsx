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

const TFNG_1_7 = {
  1: 'Aries pointed out that children did different types of work to adults during the Middle Ages.',
  2: 'Working children during the Middle Ages were generally unloved.',
  3: 'Some scientists thought that overwork might damage the health of young children.',
  4: 'The rise of trade unions majorly contributed to the protection of children from exploitation in the 19th century.',
  5: 'With the aid of half-time schools, most children went to school in the mid-19th century.',
  6: 'In the 20th century, almost all children needed to go to school with a full-time schedule.',
  7: 'Nowadays, children’s needs are much differentiated and categorised based on how old they are.',
};

const SHORT_8_13 = {
  8: 'What had not become a hot topic until the French historian Philippe Aries’ book caused great attention?',
  9: 'According to Aries, what was the typical image of children in Western Europe during the Middle Ages?',
  10: 'What historical event generated the need for a large number of children to work for a long time in the 18th and 19th centuries?',
  11: 'What bill was enacted to protect children from exploitation in Britain in the 1800s?',
  12: 'Which activities were becoming regarded as preferable for almost all children in the 19th century?',
  13: 'In what place did children spend the majority of time during their day in school?',
};

export function Mock6ReadingPart1({ answers, onNoteChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 1–13</div>
        <div className="part-title">The Concept of Childhood in Western Countries</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 1–7 · Do the following statements agree with the information given in Reading Passage 1?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_1_7).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 8–13 · Answer the questions below. Choose <b>NO MORE THAN THREE WORDS</b> from the passage for each answer.</div>
        <ShortAnswers questions={SHORT_8_13} answers={answers} onChange={onNoteChange} />
      </div>
    </div>
  );
}

const INFO_14_18 = {
  14: 'an approach to research on chimpanzees culture that is only based on official sources',
  15: 'mention of a new system designed by two scientists who aim to solve the problem',
  16: 'reasons why previous research on ape culture is problematic',
  17: 'new classification of data observed or collected',
  18: 'an example showing that the tragic outcome of animals leads to an indication of a change in local people’s attitude in the preservation',
};

const TFNG_19_23 = {
  19: 'The research found that scientists can make chimpanzees possess the same complex culture as human beings.',
  20: 'Humans and apes lived together long time ago and shared most of their genetic substance.',
  21: 'Even Toshisada Nishida and Jane Goodall’s beginning studies observed many surprising features of civilised behaviours among chimpanzees.',
  22: 'Chimpanzees, like humans, have the ability to deliver cultural behaviours mostly from genetic inheritance.',
  23: 'For decades, researchers have investigated chimpanzees by data obtained from both unobserved and observed approaches.',
};

const SHORT_24_27 = {
  24: 'When did the unexpected discoveries of chimpanzee behaviour start?',
  25: 'Which country is the researching site of Toshisada Nishida and Jane Goodall?',
  26: 'What did the chimpanzee have to get used to in the initial study?',
  27: 'What term can be used to depict that Jane Goodall found the chimpanzees in different regions used the different tools in 1973?',
};

export function Mock6ReadingPart2({ answers, onNoteChange, onMatchChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 14–27</div>
        <div className="part-title">The Study of Chimpanzee Culture</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 14–18 · Reading Passage 2 has eleven paragraphs, A–K. Which paragraph contains the following information?</div>
        {Object.entries(INFO_14_18).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 19–23 · Do the following statements agree with the information given in Reading Passage 2?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_19_23).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 24–27 · Answer the questions below. Choose <b>NO MORE THAN TWO WORDS AND/OR A NUMBER</b> from the passage for each answer.</div>
        <ShortAnswers questions={SHORT_24_27} answers={answers} onChange={onNoteChange} />
      </div>
    </div>
  );
}

const HEADINGS = {
  i: 'An application of short codes on the TV screen',
  ii: 'An overview of a fast-growing business',
  iii: 'The trend that profitable games are gaining more concerns',
  iv: 'Why Netherlands takes the leading role',
  v: 'A new perspective towards sharing the business opportunities',
  vi: 'Factors relevant to the rapid increase in interactive TV',
  vii: 'The revenue gains and bonus share',
  viii: 'The possibility of the complex technology replaced by the simpler ones',
  ix: 'The mind change of set-top box providers',
};

const HEADING_QUESTIONS = { 28: 'Section B', 29: 'Section C', 30: 'Section D', 31: 'Section E', 32: 'Section G' };

const MCQ_33_35 = [
  {
    number: 33,
    text: 'In Europe, a research hints that young audiences spend more money on',
    options: {
      A: 'thumbing text messages.',
      B: 'writing e-mails.',
      C: 'watching TV programmes.',
      D: 'talking through mobile phones.',
    },
  },
  {
    number: 34,
    text: 'What would happen when reality TV shows invite the audience to vote?',
    options: {
      A: 'Viewers would get attractive bonus.',
      B: 'They would be part of the competition.',
      C: 'Their questions would be replied.',
      D: 'Their participation could change the result.',
    },
  },
  {
    number: 35,
    text: 'Interactive TV will change from concentrating on set-top devices to',
    options: {
      A: 'increasing their share in the market.',
      B: 'setting up a modified set-top box.',
      C: 'building an embedded message platform.',
      D: 'marching into the European market.',
    },
  },
];

const COMPANIES = { A: 'Flytxt', B: 'Analysys', C: 'Endemol', D: 'CMG', E: 'Mm02', F: 'Gartner' };

const DESCRIPTIONS_36_40 = {
  36: 'offered mobile phone message technology',
  37: 'earned considerable amount of money through a famous programme',
  38: 'expressed the view that short codes are convenient to remember when turning up',
  39: 'built their own mobile phone operating applications',
  40: 'indicated that it is easy for people to send message in an interactive TV',
};

export function Mock6ReadingPart3({ answers, onMatchChange, onSingleChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 28–40</div>
        <div className="part-title">Texting the Television</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 28–32 · Reading Passage 3 has seven sections, A–G. Choose the correct heading for sections B–E and G from the list of headings below.</div>
        <OptionsBox title="List of Headings" options={HEADINGS} />
        <div className="rc-instruction-box"><b>Example:</b> Section A — <b>ii</b> · Section F — <b>ix</b></div>
        {Object.entries(HEADING_QUESTIONS).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={Object.keys(HEADINGS)} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 33–35 · Choose the correct letter, A, B, C or D.</div>
        {MCQ_33_35.map((question) => (
          <McqSingle key={question.number} number={question.number} questionText={question.text} options={question.options} value={answers[question.number]} onChange={onSingleChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 36–40 · Match each description with the correct company, A–F.</div>
        <OptionsBox title="List of Companies" options={COMPANIES} />
        {Object.entries(DESCRIPTIONS_36_40).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={Object.keys(COMPANIES)} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>
    </div>
  );
}
