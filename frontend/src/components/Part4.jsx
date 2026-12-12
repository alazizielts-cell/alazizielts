import NoteQuestion from './NoteQuestion';

export default function Part4({ answers, onChange }) {
  return (
    <div className="part-panel ielts-paper listening-paper-part4">
      <div className="ielts-paper-heading"><b>PART 4</b><em>Questions 31–40</em></div>
      <p className="ielts-paper-command">Complete the notes below.</p>
      <p className="ielts-paper-command">Write <b>ONE WORD ONLY</b> for each answer.</p>

      <section className="ielts-notes-box labyrinth-box">
        <h2>Labyrinths</h2>
        <h3>Definition</h3>
        <div className="note-line">• <span>a winding spiral path leading to a central area</span></div>

        <h3>Labyrinths compared with mazes</h3>
        <div className="note-line">• <span>Mazes are a type of <NoteQuestion number={31} value={answers[31]} onChange={onChange} /></span></div>
        <div className="note-line note-indent">– <span><NoteQuestion number={32} value={answers[32]} onChange={onChange} /> is needed to navigate through a maze</span></div>
        <div className="note-line note-indent">– <span>the word ‘maze’ is derived from a word meaning a feeling of <NoteQuestion number={33} value={answers[33]} onChange={onChange} /></span></div>
        <div className="note-line">• <span>Labyrinths represent a journey through life</span></div>
        <div className="note-line note-indent">– <span>they have frequently been used in <NoteQuestion number={34} value={answers[34]} onChange={onChange} /> and prayer</span></div>

        <h3>Early examples of the labyrinth spiral</h3>
        <div className="note-line">• <span>Ancient carvings on <NoteQuestion number={35} value={answers[35]} onChange={onChange} /> have been found across many cultures</span></div>
        <div className="note-line">• <span>The Pima, a Native American tribe, wove the symbol on baskets</span></div>
        <div className="note-line">• <span>Ancient Greeks used the symbol on <NoteQuestion number={36} value={answers[36]} onChange={onChange} /></span></div>

        <h3>Walking labyrinths</h3>
        <div className="note-line">• <span>The largest surviving example of a turf labyrinth once had a big <NoteQuestion number={37} value={answers[37]} onChange={onChange} /> at its centre</span></div>

        <h3>Labyrinths nowadays</h3>
        <div className="note-line">• <span>Believed to have a beneficial impact on mental and physical health,<br />e.g., walking a maze can reduce a person’s <NoteQuestion number={38} value={answers[38]} onChange={onChange} /> rate</span></div>
        <div className="note-line">• <span>Used in medical and health and fitness settings and also prisons</span></div>
        <div className="note-line">• <span>Popular with patients, visitors and staff in hospitals</span></div>
        <div className="note-line note-indent">– <span>patients who can’t walk can use ‘finger labyrinths’ made from <NoteQuestion number={39} value={answers[39]} onChange={onChange} /></span></div>
        <div className="note-line note-indent">– <span>research has shown that Alzheimer’s sufferers experience less <NoteQuestion number={40} value={answers[40]} onChange={onChange} /></span></div>
      </section>
    </div>
  );
}
