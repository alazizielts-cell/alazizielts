import NoteQuestion from '../NoteQuestion';
import TrueFalseQuestion from './TrueFalseQuestion';

const TFNG_TEXTS = {
  7: 'Other countries had built underground railways before the Metropolitan line opened.',
  8: 'More people than predicted travelled on the Metropolitan line on the first day.',
  9: 'The use of ventilation shafts failed to prevent pollution in the tunnels.',
  10: "A different approach from the 'cut and cover' technique was required in London's central area.",
  11: 'The windows on City & South London trains were at eye level.',
  12: 'The City & South London Railway was a financial success.',
  13: "Trains on the 'Tuppenny Tube' nearly always ran on time.",
};

export default function ReadingPart1({ answers, onNoteChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 1–6</div>
        <div className="part-title" style={{ fontSize: 18 }}>Complete the notes below</div>
        <div className="part-instruction">Choose ONE WORD ONLY from the passage for each answer.</div>
      </div>

      <div className="q-group">
        <div className="q-group-title">The London underground railway</div>
        <div className="q-group-sub">The problem</div>
        <div className="note-line">• The <NoteQuestion number={1} value={answers[1]} onChange={onNoteChange} /> of London increased rapidly between 1800 and 1850</div>
        <div className="note-line dim">• The streets were full of horse-drawn vehicles</div>

        <div className="q-group-sub">The proposed solution</div>
        <div className="note-line dim">• Charles Pearson, a solicitor, suggested building an underground railway</div>
        <div className="note-line">• Building the railway would make it possible to move people to better housing in the <NoteQuestion number={2} value={answers[2]} onChange={onNoteChange} /></div>
        <div className="note-line">• A number of <NoteQuestion number={3} value={answers[3]} onChange={onNoteChange} /> agreed with Pearson's idea</div>
        <div className="note-line">• The company initially had problems getting the <NoteQuestion number={4} value={answers[4]} onChange={onNoteChange} /> needed for the project</div>
        <div className="note-line">• Negative articles about the project appeared in the <NoteQuestion number={5} value={answers[5]} onChange={onNoteChange} /></div>

        <div className="q-group-sub">The construction</div>
        <div className="note-line dim">• The chosen route did not require many buildings to be pulled down</div>
        <div className="note-line dim">• The 'cut and cover' method was used to construct the tunnels</div>
        <div className="note-line">• With the completion of the brick arch, the tunnel was covered with <NoteQuestion number={6} value={answers[6]} onChange={onNoteChange} /></div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 7–13 · Do the following statements agree with the information given in Reading Passage 1?</div>
        <div className="rc-instruction-box">
          <b>TRUE</b> if the statement agrees with the information &nbsp;·&nbsp;
          <b>FALSE</b> if the statement contradicts the information &nbsp;·&nbsp;
          <b>NOT GIVEN</b> if there is no information on this
        </div>
        {Object.entries(TFNG_TEXTS).map(([num, text]) => (
          <TrueFalseQuestion
            key={num}
            number={Number(num)}
            text={text}
            value={answers[num]}
            onChange={onTfngChange}
            mode="tfng"
          />
        ))}
      </div>
    </div>
  );
}
