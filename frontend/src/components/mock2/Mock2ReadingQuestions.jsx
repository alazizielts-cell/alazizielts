import NoteQuestion from '../NoteQuestion';
import { McqSingle } from '../McqQuestion';
import TrueFalseQuestion from '../reading/TrueFalseQuestion';

function SelectQuestion({ number, text, letters, value, onChange }) {
  return (
    <div className="match-row mock2-reading-match">
      <span className="match-num">{number}</span>
      <span className="match-label">{text}</span>
      <select className={`match-select ${value ? 'answered' : ''}`} value={value || ''} onChange={(event) => onChange(number, event.target.value)} aria-label={`Answer ${number}`}>
        <option value="">Select</option>
        {letters.map((letter) => <option key={letter} value={letter}>{letter}</option>)}
      </select>
    </div>
  );
}

const TFNG_6_13 = {
  6: 'The Bedouin teenagers who found the scrolls were disappointed by how little money they received for them.',
  7: 'There is agreement among academics about the origin of the Dead Sea Scrolls.',
  8: 'Most of the books of the Bible written on the scrolls are incomplete.',
  9: 'The information on the Copper Scroll is written in an unusual way.',
  10: 'Mar Samuel was given some of the scrolls as a gift.',
  11: 'In the early 1950s, a number of educational establishments in the US were keen to buy scrolls from Mar Samuel.',
  12: 'The scroll that was pieced together in 2017 contains information about annual occasions in the Qumran area 2,000 years ago.',
  13: 'Academics at the University of Haifa are currently researching how to decipher the final scroll.',
};

export function Mock2ReadingPart1({ answers, onNoteChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header"><div className="part-eyebrow">Questions 1–5</div><div className="part-title">The Dead Sea Scrolls</div><div className="part-instruction">Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.</div></div>
      <div className="q-group mock2-reading-notes">
        <div className="q-group-title">Discovery</div>
        <div className="q-group-sub">Qumran, 1946/7</div>
        <div className="note-line dim">• three Bedouin shepherds in their teens were near an opening on side of cliff</div>
        <div className="note-line">• heard a noise of breaking when one teenager threw a <NoteQuestion number={1} value={answers[1]} onChange={onNoteChange} /></div>
        <div className="note-line">• teenagers went into the <NoteQuestion number={2} value={answers[2]} onChange={onNoteChange} /> and found a number of containers made of <NoteQuestion number={3} value={answers[3]} onChange={onNoteChange} /></div>
        <div className="q-group-sub">The scrolls</div>
        <div className="note-line dim">• date from between 150 BCE and 70 CE</div>
        <div className="note-line">• thought to have been written by group of people known as the <NoteQuestion number={4} value={answers[4]} onChange={onNoteChange} /></div>
        <div className="note-line">• written mainly in the <NoteQuestion number={5} value={answers[5]} onChange={onNoteChange} /> language</div>
        <div className="note-line dim">• most are on religious topics, written using ink on parchment or papyrus</div>
      </div>
      <div className="q-group">
        <div className="mcq-hint">Questions 6–13 · Do the following statements agree with the information given in Reading Passage 1?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_6_13).map(([number, text]) => <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} mode="tfng" />)}
      </div>
    </div>
  );
}

const SECTION_14_18 = {
  14: 'a reference to a type of tomato that can resist a dangerous infection',
  15: 'an explanation of how problems can arise from focusing only on a certain type of tomato plant',
  16: 'a number of examples of plants that are not cultivated at present but could be useful as food sources',
  17: 'a comparison between the early domestication of the tomato and more recent research',
  18: 'a personal reaction to the flavour of a tomato that has been genetically edited',
};
const RESEARCH_19_23 = {
  19: 'Domestication of certain plants could allow them to adapt to future environmental challenges.',
  20: 'The idea of growing and eating unusual plants may not be accepted on a large scale.',
  21: 'It is not advisable for the future direction of certain research to be made public.',
  22: 'Present efforts to domesticate one wild fruit are limited by the costs involved.',
  23: 'Humans only make use of a small proportion of the plant food available on Earth.',
};
const RESEARCHERS = { A: 'Jörg Kudla', B: 'Caixia Gao', C: 'Joyce Van Eck', D: 'Jonathan Jones' };

export function Mock2ReadingPart2({ answers, onNoteChange, onMatchChange }) {
  return (
    <div className="part-panel">
      <div className="part-header"><div className="part-eyebrow">Questions 14–26</div><div className="part-title">A second attempt at domesticating the tomato</div></div>
      <div className="q-group">
        <div className="mcq-hint">Questions 14–18 · Reading Passage 2 has five sections, A–E. Which section contains the following information? You may use any letter more than once.</div>
        {Object.entries(SECTION_14_18).map(([number, text]) => <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D', 'E']} value={answers[number]} onChange={onMatchChange} />)}
      </div>
      <div className="q-group">
        <div className="mcq-hint">Questions 19–23 · Match each statement with the correct researcher, A–D. You may use any letter more than once.</div>
        <div className="word-bank">{Object.entries(RESEARCHERS).map(([letter, text]) => <div className="word-bank-item" key={letter}><b>{letter}</b>{text}</div>)}</div>
        {Object.entries(RESEARCH_19_23).map(([number, text]) => <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D']} value={answers[number]} onChange={onMatchChange} />)}
      </div>
      <div className="q-group mock2-sentence-completion">
        <div className="mcq-hint">Questions 24–26 · Complete the sentences below. Choose ONE WORD ONLY from the passage for each answer.</div>
        <div className="note-line"><b>24</b> An undesirable trait such as loss of <NoteQuestion number={24} value={answers[24]} onChange={onNoteChange} /> may be caused by a mutation in a tomato gene.</div>
        <div className="note-line"><b>25</b> By modifying one gene in a tomato plant, researchers made the tomato three times its original <NoteQuestion number={25} value={answers[25]} onChange={onNoteChange} />.</div>
        <div className="note-line"><b>26</b> A type of tomato which was not badly affected by <NoteQuestion number={26} value={answers[26]} onChange={onNoteChange} />, and was rich in vitamin C, was produced by a team of researchers in China.</div>
      </div>
    </div>
  );
}

const MCQ_27_31 = [
  { number: 27, text: 'The purpose of the first paragraph is to', options: { A: 'defend particular ideas.', B: 'compare certain beliefs.', C: 'disprove a widely held view.', D: 'outline a common assumption.' } },
  { number: 28, text: 'What are the writers doing in the second paragraph?', options: { A: 'criticising an opinion', B: 'justifying a standpoint', C: 'explaining an approach', D: 'supporting an argument' } },
  { number: 29, text: 'In the third paragraph, what do the writers suggest about Darwin and Einstein?', options: { A: 'They represent an exception to a general rule.', B: 'Their way of working has been misunderstood.', C: 'They are an ideal which others should aspire to.', D: 'Their achievements deserve greater recognition.' } },
  { number: 30, text: 'John Nicholson is an example of a person whose idea', options: { A: 'established his reputation as an influential scientist.', B: 'was only fully understood at a later point in history.', C: 'laid the foundations for someone else’s breakthrough.', D: 'initially met with scepticism from the scientific community.' } },
  { number: 31, text: 'What is the key point of interest about the ‘acey-deucy’ stirrup placement?', options: { A: 'the simple reason why it was invented', B: 'the enthusiasm with which it was adopted', C: 'the research that went into its development', D: 'the cleverness of the person who first used it' } },
];
const YNNG_32_36 = {
  32: 'Acknowledging people such as Plato or da Vinci as geniuses will help us understand the process by which great minds create new ideas.',
  33: 'The Law of Effect was discovered at a time when psychologists were seeking a scientific reason why creativity occurs.',
  34: 'The Law of Effect states that no planning is involved in the behaviour of organisms.',
  35: 'The Law of Effect sets out clear explanations about the sources of new ideas and behaviours.',
  36: 'Many scientists are now turning away from the notion of intelligent design and genius.',
};
const SUMMARY_BANK = { A: 'invention', B: 'goals', C: 'compromise', D: 'mistakes', E: 'luck', F: 'inspiration', G: 'experiments' };
const SUMMARY_ROWS = [
  [37, 'The traditional view is that breakthroughs happen when a single great mind has sudden'],
  [38, 'In some cases, this longer process involves'],
  [39, 'There is also often an element of'],
  [40, 'With Natural Selection and the Law of Effect, there may be no clear'],
];

export function Mock2ReadingPart3({ answers, onMatchChange, onTfngChange, onSingleChange }) {
  return (
    <div className="part-panel">
      <div className="part-header"><div className="part-eyebrow">Questions 27–40</div><div className="part-title">Insight or evolution?</div></div>
      <div className="q-group"><div className="mcq-hint">Questions 27–31 · Choose the correct letter, A, B, C or D.</div>{MCQ_27_31.map((q) => <McqSingle key={q.number} number={q.number} questionText={q.text} options={q.options} value={answers[q.number]} onChange={onSingleChange} />)}</div>
      <div className="q-group">
        <div className="mcq-hint">Questions 32–36 · Do the following statements agree with the claims of the writer in Reading Passage 3?</div>
        <div className="rc-instruction-box"><b>YES</b> if the statement agrees · <b>NO</b> if it contradicts · <b>NOT GIVEN</b> if it is impossible to say</div>
        {Object.entries(YNNG_32_36).map(([number, text]) => <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} mode="ynng" />)}
      </div>
      <div className="q-group">
        <div className="mcq-hint">Questions 37–40 · Complete the summary using the list of words, A–G, below.</div>
        <div className="q-group-title">The origins of creative behaviour</div>
        <div className="word-bank">{Object.entries(SUMMARY_BANK).map(([letter, text]) => <div className="word-bank-item" key={letter}><b>{letter}</b>{text}</div>)}</div>
        {SUMMARY_ROWS.map(([number, text]) => <SelectQuestion key={number} number={number} text={`${text} ...`} letters={Object.keys(SUMMARY_BANK)} value={answers[number]} onChange={onMatchChange} />)}
      </div>
    </div>
  );
}
