import NoteQuestion from '../NoteQuestion';
import { McqMulti } from '../McqQuestion';

const PARAGRAPH_HINTS = {
  14: 'a mention of negative attitudes towards stadium building projects',
  15: 'figures demonstrating the environmental benefits of a certain stadium',
  16: 'examples of the wide range of facilities available at some new stadiums',
  17: 'reference to the disadvantages of the stadiums built during a certain era',
};

const PARAGRAPHS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

const NEG_FEATURES_OPTS = {
  A: 'They are less imaginatively designed.',
  B: 'They are less spacious.',
  C: 'They are in less convenient locations.',
  D: 'They are less versatile.',
  E: 'They are made of less durable materials.',
};

const ADVANTAGES_OPTS = {
  A: 'offering improved amenities for the enjoyment of sports events',
  B: 'bringing community life back into the city environment',
  C: 'facilitating research into solar and wind energy solutions',
  D: 'enabling local residents to reduce their consumption of electricity',
  E: 'providing a suitable site for the installation of renewable power generators',
};

function ParagraphMatchRow({ number, hint, value, onChange }) {
  return (
    <div className="match-row">
      <span className="match-num">{number}</span>
      <span className="match-label">{hint}</span>
      <select
        className={`match-select ${value ? 'answered' : ''}`}
        value={value || ''}
        onChange={(e) => onChange(number, e.target.value)}
      >
        <option value="">–</option>
        {PARAGRAPHS.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
    </div>
  );
}

export default function ReadingPart2({ answers, onNoteChange, onMatchChange, onMultiChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 14–26</div>
        <div className="part-title" style={{ fontSize: 18 }}>Stadiums: past, present and future</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">
          Questions 14–17 · Reading Passage 2 has seven sections, A–G. Which section contains the following information? (NB: you may use any letter more than once)
        </div>
        {Object.entries(PARAGRAPH_HINTS).map(([num, hint]) => (
          <ParagraphMatchRow
            key={num}
            number={Number(num)}
            hint={hint}
            value={answers[num]}
            onChange={onMatchChange}
          />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 18–22 · Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.</div>
        <div className="q-group-title">Roman amphitheatres</div>
        <div className="note-line">
          The Roman stadiums of Europe have proved very versatile. The amphitheatre of Arles, for example, was converted first into a <NoteQuestion number={18} value={answers[18]} onChange={onNoteChange} />, then into a residential area and finally into an arena where spectators could watch <NoteQuestion number={19} value={answers[19]} onChange={onNoteChange} />. Meanwhile, the arena in Verona, one of the oldest Roman amphitheatres, is famous today as a venue where <NoteQuestion number={20} value={answers[20]} onChange={onNoteChange} /> is performed. The site of Lucca's amphitheatre has also been used for many purposes over the centuries, including the storage of <NoteQuestion number={21} value={answers[21]} onChange={onNoteChange} />. It is now a market square with <NoteQuestion number={22} value={answers[22]} onChange={onNoteChange} /> and homes incorporated into the remains of the Roman amphitheatre.
        </div>
      </div>

      <McqMulti
        groupKey="23-24"
        hint="Questions 23 and 24 · Choose TWO letters, A–E. When comparing twentieth-century stadiums to ancient amphitheatres in Section D, which TWO negative features does the writer mention?"
        options={NEG_FEATURES_OPTS}
        value={answers['23-24']}
        onChange={onMultiChange}
      />

      <McqMulti
        groupKey="25-26"
        hint="Questions 25 and 26 · Choose TWO letters, A–E. Which TWO advantages of modern stadium design does the writer mention?"
        options={ADVANTAGES_OPTS}
        value={answers['25-26']}
        onChange={onMultiChange}
      />
    </div>
  );
}
