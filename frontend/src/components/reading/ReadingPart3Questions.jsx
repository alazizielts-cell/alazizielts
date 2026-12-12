import TrueFalseQuestion from './TrueFalseQuestion';
import { McqSingle } from '../McqQuestion';

const SUMMARY_BANK = {
  A: 'military innovation', B: 'large reward', C: 'widespread conspiracy',
  D: 'relative safety', E: 'new government', F: 'decisive victory',
  G: 'political debate', H: 'strategic alliance', I: 'popular solution', J: 'religious conviction',
};

const SUMMARY_ROWS = [
  { num: 27, before: "Charles II then formed a", after: "with the Scots" },
  { num: 28, before: "in order to become King of Scots, he abandoned an important", after: "that was held by his father and had contributed to his father's death" },
  { num: 29, before: 'The opposing sides then met outside Worcester in 1651. The battle led to a', after: 'for the Parliamentarians' },
  { num: 30, before: "A", after: "was offered for Charles's capture" },
  { num: 31, before: 'after six weeks spent in hiding, he eventually managed to reach the', after: 'of continental Europe' },
];

const YNNG_TEXTS = {
  32: 'Charles chose Pepys for the task because he considered him to be trustworthy.',
  33: "Charles's personal recollection of the escape lacked sufficient detail.",
  34: 'Charles indicated to Pepys that he had planned his escape before the battle.',
  35: "The inclusion of Charles's account is a positive aspect of the book.",
};

const MCQ_36_40 = [
  { number: 36, text: "What is the reviewer's main purpose in the first paragraph?", options: { A: 'to describe what happened during the Battle of Worcester', B: "to give an account of the circumstances leading to Charles II's escape", C: "to provide details of the Parliamentarians' political views", D: "to compare Charles II's beliefs with those of his father" } },
  { number: 37, text: "Why does the reviewer include examples of the fugitives' behaviour in the third paragraph?", options: { A: 'to explain how close Charles II came to losing his life', B: "to suggest that Charles II's supporters were badly prepared", C: 'to illustrate how the events of the six weeks are brought to life', D: 'to argue that certain aspects are not as well known as they should be' } },
  { number: 38, text: 'What point does the reviewer make about Charles II in the fourth paragraph?', options: { A: 'He chose to celebrate what was essentially a defeat.', B: 'He misunderstood the motives of his opponents.', C: "He aimed to restore people's faith in the monarchy.", D: 'He was driven by a desire to be popular.' } },
  { number: 39, text: 'What does the reviewer say about Charles Spencer in the fifth paragraph?', options: { A: 'His decision to write the book comes as a surprise.', B: 'He takes an unbiased approach to the subject matter.', C: 'His descriptions of events would be better if they included more detail.', D: 'He chooses language that is suitable for a twenty-first-century audience.' } },
  { number: 40, text: "When the reviewer says the book 'doesn't quite hit the mark', she is making the point that", options: { A: 'it overlooks the impact of events on ordinary people.', B: 'it lacks an analysis of prevalent views on monarchy.', C: 'it omits any references to the deceit practised by Charles II during his time in hiding.', D: "it fails to address whether Charles II's experiences had a lasting influence on him." } },
];

function SummaryBankRow({ num, before, after, value, onChange }) {
  return (
    <div className="match-row" style={{ alignItems: 'flex-start' }}>
      <span className="match-num" style={{ marginTop: 2 }}>{num}</span>
      <span className="match-label">{before} ___ {after}</span>
      <select
        className={`match-select ${value ? 'answered' : ''}`}
        value={value || ''}
        onChange={(e) => onChange(num, e.target.value)}
      >
        <option value="">–</option>
        {Object.keys(SUMMARY_BANK).map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
    </div>
  );
}

export default function ReadingPart3({ answers, onMatchChange, onTfngChange, onSingleChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 27–40</div>
        <div className="part-title" style={{ fontSize: 18 }}>To catch a king</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 27–31 · Complete the summary using the list of phrases, A–J, below.</div>
        <div className="q-group-title">The story behind the hunt for Charles II</div>
        <div className="word-bank">
          {Object.entries(SUMMARY_BANK).map(([l, text]) => (
            <div className="word-bank-item" key={l}><b>{l}</b>{text}</div>
          ))}
        </div>
        {SUMMARY_ROWS.map((row) => (
          <SummaryBankRow
            key={row.num}
            num={row.num}
            before={row.before}
            after={row.after}
            value={answers[row.num]}
            onChange={onMatchChange}
          />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 32–35 · Do the following statements agree with the claims of the writer in Reading Passage 3?</div>
        <div className="rc-instruction-box">
          <b>YES</b> if the statement agrees with the claims of the writer &nbsp;·&nbsp;
          <b>NO</b> if the statement contradicts the claims of the writer &nbsp;·&nbsp;
          <b>NOT GIVEN</b> if it is impossible to say what the writer thinks about this
        </div>
        {Object.entries(YNNG_TEXTS).map(([num, text]) => (
          <TrueFalseQuestion
            key={num}
            number={Number(num)}
            text={text}
            value={answers[num]}
            onChange={onTfngChange}
            mode="ynng"
          />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 36–40 · Choose the correct letter, A, B, C or D.</div>
        {MCQ_36_40.map((q) => (
          <McqSingle
            key={q.number}
            number={q.number}
            questionText={q.text}
            options={q.options}
            value={answers[q.number]}
            onChange={onSingleChange}
          />
        ))}
      </div>
    </div>
  );
}
