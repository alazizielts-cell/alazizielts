import NoteQuestion from '../NoteQuestion';
import { McqMulti } from '../McqQuestion';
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

const TFNG_1_6 = {
  1: 'Many Madagascan forests are being destroyed by attacks from insects.',
  2: 'Loss of habitat has badly affected insectivorous bats in Madagascar.',
  3: 'Ricardo Rocha has carried out studies of bats in different parts of the world.',
  4: 'Habitat modification has resulted in indigenous bats in Madagascar becoming useful to farmers.',
  5: 'The Malagasy mouse-eared bat is more common than other indigenous bat species in Madagascar.',
  6: 'Bats may feed on paddy swarming caterpillars and grass webworms.',
};

export function Mock4ReadingPart1({ answers, onNoteChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 1–13</div>
        <div className="part-title">Bats to the rescue</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 1–6 · Do the following statements agree with the information given in Reading Passage 1?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_1_6).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>

      <div className="q-group mock4-reading-study">
        <div className="mcq-hint">Questions 7–13 · Complete the table below. Choose <b>ONE WORD ONLY</b> from the passage for each answer.</div>
        <div className="q-group-title">The study carried out by Rocha’s team</div>
        <div className="mock4-study-row"><b>Aim</b><span>• to investigate the feeding habits of bats in farmland near the Ranomafana National Park</span></div>
        <div className="mock4-study-row"><b>Method</b><span>• ultrasonic recording to identify favourite feeding spots<br />• DNA analysis of bat <NoteQuestion number={7} value={answers[7]} onChange={onNoteChange} /></span></div>
        <div className="mock4-study-row">
          <b>Findings</b>
          <span>
            • the bats<br />
            &nbsp;&nbsp;– were most active in rice fields located on hills<br />
            &nbsp;&nbsp;– ate pests of rice, <NoteQuestion number={8} value={answers[8]} onChange={onNoteChange} />, sugarcane, nuts and fruit<br />
            &nbsp;&nbsp;– prevent the spread of disease by eating <NoteQuestion number={9} value={answers[9]} onChange={onNoteChange} /> and blackflies<br />
            • local attitudes to bats are mixed:<br />
            &nbsp;&nbsp;– they provide food rich in <NoteQuestion number={10} value={answers[10]} onChange={onNoteChange} /><br />
            &nbsp;&nbsp;– the buildings where they roost become <NoteQuestion number={11} value={answers[11]} onChange={onNoteChange} /><br />
            &nbsp;&nbsp;– they play an important role in local <NoteQuestion number={12} value={answers[12]} onChange={onNoteChange} />
          </span>
        </div>
        <div className="mock4-study-row"><b>Recommendation</b><span>• farmers should provide special <NoteQuestion number={13} value={answers[13]} onChange={onNoteChange} /> to support the bat population</span></div>
      </div>
    </div>
  );
}

const SECTIONS_14_18 = {
  14: 'an explanation of the need for research to focus on individuals with a fairly consistent income',
  15: 'examples of the sources the database has been compiled from',
  16: 'an account of one individual’s refusal to obey an order',
  17: 'a reference to a region being particularly suited to research into the link between education and economic growth',
  18: 'examples of the items included in a list of personal possessions',
};

const LITERACY_OPTIONS = {
  A: 'Very little research has been done into the link between high literacy rates and improved earnings.',
  B: 'Literacy rates in Germany between 1600 and 1900 were very good.',
  C: 'There is strong evidence that high literacy rates in the modern world result in economic growth.',
  D: 'England is a good example of how high literacy rates helped a country industrialise.',
  E: 'Economic growth can help to improve literacy rates.',
};

const GUILD_OPTIONS = {
  A: 'They helped young people to learn a skill.',
  B: 'They were opposed to people moving to an area for work.',
  C: 'They kept better records than guilds in other parts of the world.',
  D: 'They opposed practices that threatened their control over a trade.',
  E: 'They predominantly consisted of wealthy merchants.',
};

export function Mock4ReadingPart2({ answers, onNoteChange, onMatchChange, onMultiChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 14–26</div>
        <div className="part-title">Does education fuel economic growth?</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 14–18 · Reading Passage 2 has six sections, A–F. Which section contains the following information?</div>
        {Object.entries(SECTIONS_14_18).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D', 'E', 'F']} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group mock4-demographic-summary">
        <div className="mcq-hint">Questions 19–22 · Complete the summary below. Choose <b>ONE WORD</b> from the passage for each answer.</div>
        <div className="q-group-title">Demographic reconstruction of two German communities</div>
        <p>The database that Ogilvie and her team have compiled sheds light on the lives of a range of individuals, as well as those of their <NoteQuestion number={19} value={answers[19]} onChange={onNoteChange} />, over a 300-year period. For example, Ana Regina and Magdalena Riethmüllerin were reprimanded for reading while they should have been paying attention to a <NoteQuestion number={20} value={answers[20]} onChange={onNoteChange} />. There was also Juliana Schweickhardt, who came to the notice of the weavers’ guild in the year 1752 for breaking guild rules. As a punishment, she was later given a <NoteQuestion number={21} value={answers[21]} onChange={onNoteChange} />. Cases like this illustrate how the guilds could prevent <NoteQuestion number={22} value={answers[22]} onChange={onNoteChange} /> and stop skilled people from working.</p>
      </div>

      <div className="q-group mock4-reading-multi">
        <McqMulti
          groupKey="23-24"
          hint="Questions 23 and 24 · Choose TWO letters, A–E. Which TWO statements does the writer make about literacy rates in Section B?"
          options={LITERACY_OPTIONS}
          value={answers['23-24']}
          onChange={onMultiChange}
        />
      </div>

      <div className="q-group mock4-reading-multi">
        <McqMulti
          groupKey="25-26"
          hint="Questions 25 and 26 · Choose TWO letters, A–E. Which TWO statements does the writer make in Section F about guilds in German-speaking Central Europe between 1600 and 1900?"
          options={GUILD_OPTIONS}
          value={answers['25-26']}
          onChange={onMultiChange}
        />
      </div>
    </div>
  );
}

const PARAGRAPHS_27_32 = {
  27: 'a reference to earlier examples of blindfold chess',
  28: 'an outline of what blindfold chess involves',
  29: 'a claim that Gareyev’s skill is limited to chess',
  30: 'how Gareyev’s skill is of interest to scientists',
  31: 'an outline of Gareyev’s priorities',
  32: 'a reason why the last part of a game may be difficult',
};

const TFNG_33_36 = {
  33: 'In the forthcoming games, all the participants will be blindfolded.',
  34: 'Gareyev has won competitions in BASE jumping.',
  35: 'UCLA is the first university to carry out research into blindfold chess players.',
  36: 'Good chess players are likely to be able to play blindfold chess.',
};

export function Mock4ReadingPart3({ answers, onNoteChange, onMatchChange, onTfngChange }) {
  return (
    <div className="part-panel">
      <div className="part-header">
        <div className="part-eyebrow">Questions 27–40</div>
        <div className="part-title">Timur Gareyev – blindfold chess champion</div>
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 27–32 · Reading Passage 3 has eight paragraphs, A–H. Which paragraph contains the following information? <b>NB</b> You may use any letter more than once.</div>
        {Object.entries(PARAGRAPHS_27_32).map(([number, text]) => (
          <SelectQuestion key={number} number={Number(number)} text={text} letters={['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']} value={answers[number]} onChange={onMatchChange} />
        ))}
      </div>

      <div className="q-group">
        <div className="mcq-hint">Questions 33–36 · Do the following statements agree with the information given in Reading Passage 3?</div>
        <div className="rc-instruction-box"><b>TRUE</b> if the statement agrees · <b>FALSE</b> if it contradicts · <b>NOT GIVEN</b> if there is no information</div>
        {Object.entries(TFNG_33_36).map(([number, text]) => (
          <TrueFalseQuestion key={number} number={Number(number)} text={text} value={answers[number]} onChange={onTfngChange} />
        ))}
      </div>

      <div className="q-group mock4-research-summary">
        <div className="mcq-hint">Questions 37–40 · Complete the summary below. Choose <b>ONE WORD ONLY</b> from the passage for each answer.</div>
        <div className="q-group-title">How the research was carried out</div>
        <p>The researchers started by testing Gareyev’s <NoteQuestion number={37} value={answers[37]} onChange={onNoteChange} />; for example, he was required to recall a string of <NoteQuestion number={38} value={answers[38]} onChange={onNoteChange} /> in order and also in reverse order. Although his performance was normal, scans showed an unusual amount of <NoteQuestion number={39} value={answers[39]} onChange={onNoteChange} /> within the areas of Gareyev’s brain that are concerned with directing attention. In addition, the scans raised the possibility of unusual strength in the parts of his brain that deal with <NoteQuestion number={40} value={answers[40]} onChange={onNoteChange} /> input.</p>
      </div>
    </div>
  );
}
