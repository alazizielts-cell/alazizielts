import NoteQuestion from './NoteQuestion';

export default function Part1({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part1">
      <div className="ielts-paper-heading">
        <b>PART 1</b><em>Questions 1–10</em>
      </div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD AND/OR A NUMBER</b> for each answer.</p>

      <section className="ielts-notes-box">
        <h2>Buckworth Conservation Group</h2>

        <h3>Regular activities</h3>
        <h4>Beach</h4>
        <div className="note-line">• <span>making sure the beach does not have <NoteQuestion number={1} value={answers[1]} onChange={onChange} /> on it</span></div>
        <div className="note-line">• <span>no <NoteQuestion number={2} value={answers[2]} onChange={onChange} /></span></div>

        <h4>Nature reserve</h4>
        <div className="note-line">• <span>maintaining paths</span></div>
        <div className="note-line">• <span>nesting boxes for birds installed</span></div>
        <div className="note-line">• <span>next task is taking action to attract <NoteQuestion number={3} value={answers[3]} onChange={onChange} /> to the place</span></div>
        <div className="note-line">• <span>identifying types of <NoteQuestion number={4} value={answers[4]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>building a new <NoteQuestion number={5} value={answers[5]} onChange={onChange} /></span></div>

        <h3>Forthcoming events</h3>
        <h4>Saturday</h4>
        <div className="note-line">• <span>meet at Dunsmore Beach car park</span></div>
        <div className="note-line">• <span>walk across the sands and reach the <NoteQuestion number={6} value={answers[6]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>take a picnic</span></div>
        <div className="note-line">• <span>wear appropriate <NoteQuestion number={7} value={answers[7]} onChange={onChange} /></span></div>

        <h4>Woodwork session</h4>
        <div className="note-line">• <span>suitable for <NoteQuestion number={8} value={answers[8]} onChange={onChange} /> to participate in</span></div>
        <div className="note-line">• <span>making <NoteQuestion number={9} value={answers[9]} onChange={onChange} /> out of wood</span></div>
        <div className="note-line">• <span>17th, from 10 a.m. to 3 p.m.</span></div>
        <div className="note-line">• <span>cost of session (no camping): <NoteQuestion number={10} prefix="£" value={answers[10]} onChange={onChange} /></span></div>
      </section>
    </div>
  );
}
