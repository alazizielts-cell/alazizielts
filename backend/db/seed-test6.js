// Adds or completes Mock Test 6 (Listening + Reading answer keys; Writing prompts live in writingGrader.js).
// A database that already holds Mock 6 keeps its active/hidden switch: turn it on in the admin panel.
const { pool, ensureSchema } = require('./database');
 
const TEST_NUMBER = 6;
const TITLE = 'IELTS Mock 6';
const AUDIO = '/uploads/IELTS_Test6_Full_Listening.mp3';
const many = (...values) => JSON.stringify(values);
 
const listeningQuestions = [
  [1, 'note', 'Location of school opposite the ___'],
  [2, 'note', 'Uniform: a ___ shirt'],
  [3, 'note', 'Lessons from 7.20 until ___'],
  [4, 'note', 'Early Start children are given ___'],
  [5, 'note', 'Current term’s sport activity is ___'],
  [6, 'note', 'Music ___ lessons on Tuesdays'],
  [7, 'note', 'Languages ___ from age 7'],
  [8, 'note', 'Meeting day'],
  [9, 'note', 'Meeting time'],
  [10, 'note', 'Talk to the ___ teacher in coffee break'],
  [11, 'mcq_single', 'Why recommend the Sky Hotel?'],
  [12, 'mcq_single', 'New in this year’s exhibition'],
  [13, 'mcq_single', 'How to enter the competition'],
  [14, 'mcq_single', 'Media focus this year'],
  [15, 'mcq_single', 'Why recommend the ski program?'],
  [16, 'matching', 'Simon’s talk'], [17, 'matching', 'Solution'], [18, 'matching', 'Film'],
  [19, 'matching', 'Tricks'], [20, 'matching', 'Johnson’s talk'],
  [21, 'mcq_single', 'Presentation plans are different in'],
  [22, 'mcq_single', 'Anatomy section'],
  [23, 'mcq_single', 'Last section'],
  [24, 'mcq_single', 'Different types of heel injury'],
  [25, 'mcq_single', 'Causes of heel injuries'],
  [26, 'mcq_single', 'Stretching as a treatment'],
  [27, 'mcq_multi', 'Treatment techniques for the swollen heel (1 of 2)'],
  [28, 'mcq_multi', 'Treatment techniques for the swollen heel (2 of 2)'],
  [29, 'mcq_multi', 'Sports during rehabilitation (1 of 2)'],
  [30, 'mcq_multi', 'Sports during rehabilitation (2 of 2)'],
  [31, 'note', 'rely on their sense of ___'],
  [32, 'note', 'mimic their predators, such as ___'],
  [33, 'note', 'models made of ___'],
  [34, 'note', 'parts of the body are ___'],
  [35, 'note', 'Environmental ___'],
  [36, 'note', 'use ___ as shields'],
  [37, 'note', 'Regenerating ___'],
  [38, 'note', 'protect their ___'],
  [39, 'note', 'maintain ___'],
  [40, 'note', 'monitoring surroundings through ___'],
];
 
const listeningAnswers = {
  1: 'golf course', 2: 'blue', 3: many('12:40', '12.40', '12:40 pm', '12.40 pm', '12:40pm'),
  4: 'breakfast', 5: 'swimming', 6: 'piano', 7: 'Spanish', 8: 'Wednesday',
  9: many('10:15', '10.15', '10:15 am', '10.15 am', '10:15am'), 10: 'science',
  11: 'A', 12: 'C', 13: 'C', 14: 'B', 15: 'C', 16: 'F', 17: 'B', 18: 'A', 19: 'E', 20: 'D',
  21: 'A', 22: 'B', 23: 'B', 24: 'C', 25: 'A', 26: 'A',
  27: many('A', 'C'), 28: many('A', 'C'), 29: many('B', 'D'), 30: many('B', 'D'),
  31: 'smell', 32: 'birds', 33: 'clay', 34: 'soft', 35: 'variation',
  36: 'rocks', 37: 'teeth', 38: 'heads', 39: 'balance', 40: 'observation',
};
 
const readingQuestions = [
  [1, 'mcq_single', 'Aries: children did different types of work to adults in the Middle Ages'],
  [2, 'mcq_single', 'Working children in the Middle Ages were generally unloved'],
  [3, 'mcq_single', 'Some scientists thought overwork might damage young children’s health'],
  [4, 'mcq_single', 'Trade unions majorly contributed to protecting children in the 19th century'],
  [5, 'mcq_single', 'With half-time schools, most children went to school in the mid-19th century'],
  [6, 'mcq_single', 'In the 20th century almost all children went to school full-time'],
  [7, 'mcq_single', 'Children’s needs are now categorised by age'],
  [8, 'note', 'Topic that became popular after Aries’ book'],
  [9, 'note', 'Typical image of children in the Middle Ages'],
  [10, 'note', 'Event that made many children work long hours'],
  [11, 'note', 'Bill enacted to protect children in Britain'],
  [12, 'note', 'Activities regarded as preferable for children'],
  [13, 'note', 'Where children spent most of the school day'],
  [14, 'matching', 'Research based only on official sources'],
  [15, 'matching', 'New system designed by two scientists'],
  [16, 'matching', 'Why previous research on ape culture is problematic'],
  [17, 'matching', 'New classification of observed data'],
  [18, 'matching', 'Tragic outcome changes local attitudes to preservation'],
  [19, 'mcq_single', 'Scientists can make chimpanzees possess human-like complex culture'],
  [20, 'mcq_single', 'Humans and apes shared most genetic substance'],
  [21, 'mcq_single', 'Early studies observed surprising civilised behaviours'],
  [22, 'mcq_single', 'Chimpanzees deliver culture mostly by genetic inheritance'],
  [23, 'mcq_single', 'Researchers used both unobserved and observed data'],
  [24, 'note', 'When unexpected discoveries started'],
  [25, 'note', 'Country of the research site'],
  [26, 'note', 'What the chimpanzees had to get used to'],
  [27, 'note', 'Term for different tools in different regions'],
  [28, 'matching', 'Heading for Section B'], [29, 'matching', 'Heading for Section C'],
  [30, 'matching', 'Heading for Section D'], [31, 'matching', 'Heading for Section E'],
  [32, 'matching', 'Heading for Section G'],
  [33, 'mcq_single', 'Young audiences spend more money on'],
  [34, 'mcq_single', 'When reality shows invite the audience to vote'],
  [35, 'mcq_single', 'Interactive TV will change from set-top devices to'],
  [36, 'matching', 'offered mobile phone message technology'],
  [37, 'matching', 'earned a lot of money through a famous programme'],
  [38, 'matching', 'short codes are convenient to remember'],
  [39, 'matching', 'built their own mobile operating applications'],
  [40, 'matching', 'easy to send messages in interactive TV'],
];
 
const readingAnswers = {
  1: 'FALSE', 2: 'FALSE', 3: 'TRUE', 4: 'NOT GIVEN', 5: 'FALSE', 6: 'NOT GIVEN', 7: 'TRUE',
  8: many('history of childhood', 'the history of childhood', 'childhood history'),
  9: many('miniature adults', 'as miniature adults'),
  10: many('industrialisation', 'industrialization', 'the industrialisation', 'the industrialization'),
  11: many('the Factory Act', 'Factory Act', 'the Factory Act of 1833', 'Factory Act of 1833', 'Factory Acts', 'the Factory Acts'),
  12: many('play and education', 'education and play'),
  13: many('classroom', 'a classroom', 'the classroom', 'classrooms', 'in classroom', 'in the classroom', 'in a classroom'),
  14: 'H', 15: 'J', 16: 'I', 17: 'K', 18: 'G',
  19: 'NOT GIVEN', 20: 'TRUE', 21: 'TRUE', 22: 'FALSE', 23: 'FALSE',
  24: many('in the 1960s', 'the 1960s', '1960s', 'in 1960s', '1960’s', 'in the 1960’s'),
  25: 'Tanzania',
  26: many('close observation', 'human close observation', 'human observation'),
  27: many('cultural', 'cultural origin', 'culture'),
  28: 'vi', 29: 'vii', 30: 'i', 31: 'v', 32: 'viii',
  33: 'A', 34: 'D', 35: 'C',
  36: 'D', 37: 'E', 38: 'A', 39: 'C', 40: 'F',
};
 
async function seedTest6() {
  await ensureSchema();
  const { rows: existing } = await pool.query('SELECT id FROM tests WHERE test_number = $1', [TEST_NUMBER]);
  let testId = existing[0]?.id;
  if (!testId) {
    const { rows } = await pool.query(
      'INSERT INTO tests (title, test_number, audio_path, is_active) VALUES ($1, $2, $3, 1) RETURNING id',
      [TITLE, TEST_NUMBER, AUDIO]
    );
    testId = rows[0].id;
  } else {
    await pool.query('UPDATE tests SET audio_path = $1 WHERE id = $2', [AUDIO, testId]);
  }
 
  const { rows: counts } = await pool.query(
    'SELECT section, COUNT(*) AS count FROM questions WHERE test_id = $1 GROUP BY section',
    [testId]
  );
  const sectionCounts = Object.fromEntries(counts.map((row) => [row.section, Number(row.count)]));
 
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if ((sectionCounts.listening || 0) === 0) {
      for (const [number, type, text] of listeningQuestions) {
        await client.query(
          `INSERT INTO questions (test_id, section, part_number, question_number, question_type, question_text, correct_answer)
           VALUES ($1, 'listening', $2, $3, $4, $5, $6)`,
          [testId, Math.ceil(number / 10), number, type, text, listeningAnswers[number]]
        );
      }
    }
    if ((sectionCounts.reading || 0) === 0) {
      for (const [number, type, text] of readingQuestions) {
        const part = number <= 13 ? 1 : number <= 27 ? 2 : 3;
        await client.query(
          `INSERT INTO questions (test_id, section, part_number, question_number, question_type, question_text, correct_answer)
           VALUES ($1, 'reading', $2, $3, $4, $5, $6)`,
          [testId, part, number, type, text, readingAnswers[number]]
        );
      }
    }
    // Keep answer keys in sync when this file is corrected later.
    for (const [section, answers] of [['listening', listeningAnswers], ['reading', readingAnswers]]) {
      for (const [number, answer] of Object.entries(answers)) {
        await client.query(
          'UPDATE questions SET correct_answer = $1 WHERE test_id = $2 AND section = $3 AND question_number = $4',
          [answer, testId, section, Number(number)]
        );
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  console.log(`Mock Test 6 is ready, id=${testId}.`);
}
 
seedTest6()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Mock Test 6 seed failed:', error);
    process.exit(1);
  });
 
