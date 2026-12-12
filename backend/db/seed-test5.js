// Adds or completes Mock Test 5 (Listening, Reading; Writing prompts live in writingGrader.js).
const { pool, ensureSchema } = require('./database');

const TEST_NUMBER = 5;
const TITLE = 'IELTS Mock 5';
const AUDIO = '/uploads/IELTS_Test5_Full_Listening.mp3';
const many = (...values) => JSON.stringify(values);

const listeningQuestions = [
  [1, 'note', 'Order reference: ___'],
  [2, 'note', 'Sleeping bags – the ___ design'],
  [3, 'note', 'Beds – a ___'],
  [4, 'note', 'Cooking – a suitable water ___'],
  [5, 'note', 'Cooking – a set of metal ___'],
  [6, 'note', 'two torches made of ___'],
  [7, 'note', 'a ___ set suitable for children'],
  [8, 'note', 'a recent ___'],
  [9, 'note', 'Delivery address: 56, ___ Street'],
  [10, 'note', 'Delivery charge: $___'],
  [11, 'mcq_single', 'All entry points along the trail'],
  [12, 'mcq_single', 'Facility added after a user survey'],
  [13, 'mcq_single', 'On the Red Rock Walk, hikers are easily able to'],
  [14, 'mcq_single', 'The River Walk in wintertime'],
  [15, 'matching', 'dormitory beds'], [16, 'matching', 'family rooms'],
  [17, 'matching', 'clothes washing'], [18, 'matching', 'meals'],
  [19, 'matching', 'hot showers'], [20, 'matching', 'bicycle rental'],
  [21, 'mcq_single', 'Over time, shampoo has become'],
  [22, 'mcq_single', 'Janet on bad hair days'],
  [23, 'mcq_single', 'Chemicals used in shampoos'],
  [24, 'mcq_single', 'Printing directly onto shampoo bottles'],
  [25, 'mcq_single', 'Environmental issues to investigate'],
  [26, 'mcq_single', 'Michael’s shampoo purchase decisions'],
  [27, 'matching', 'Zing'], [28, 'matching', 'Splash'],
  [29, 'matching', 'Just go'], [30, 'matching', 'Brozene'],
  [31, 'note', 'as significant as how to create and use ___'],
  [32, 'note', 'Computers will be seen as being ___'],
  [33, 'note', 'Research will become much more ___'],
  [34, 'note', 'more ___ will be working in the field'],
  [35, 'note', 'behaviour of the ___'],
  [36, 'note', 'the ___ of elderly people’s lives'],
  [37, 'note', 'likely to be affected by a ___'],
  [38, 'note', 'treatment on an increasingly ___ basis'],
  [39, 'note', 'destruction of ___ in East Africa'],
  [40, 'note', 'look after the ___'],
];

const readingQuestions = [
  [1, 'matching', 'Heading for Paragraph B'], [2, 'matching', 'Heading for Paragraph C'],
  [3, 'matching', 'Heading for Paragraph D'], [4, 'matching', 'Heading for Paragraph E'],
  [5, 'matching', 'Heading for Paragraph F'], [6, 'matching', 'Heading for Paragraph G'],
  [7, 'note', 'How many Leatherback turtles are there in the world?'],
  [8, 'note', 'Most noticeable difference between other sea turtles and leatherbacks'],
  [9, 'note', 'What caused leatherback turtles to die in Irish waters?'],
  [10, 'note', 'Where did the four turtles probably come from?'],
  [11, 'note', 'By which means can sea turtles retrace their migratory paths?'],
  [12, 'note', 'For what purpose are Green Sea turtles killed by people?'],
  [13, 'note', 'Species that will benefit from a decline in Leatherback population'],
  [14, 'matching', 'Desertification poses a threat to people worldwide.'],
  [15, 'matching', 'It is difficult to describe the process of desertification.'],
  [16, 'matching', 'Desertification may alter local climates.'],
  [17, 'matching', 'People have misconceptions regarding desertification origins.'],
  [18, 'matching', 'It is hard to notice desertification in its early stages.'],
  [19, 'matching', 'Straw grids diminish the swiftness of the surface wind.'],
  [20, 'mcq_single', 'All desert borders are difficult to define.'],
  [21, 'mcq_single', 'Desertification is a reversible process.'],
  [22, 'mcq_single', 'Part of the Great Plains did not become a Dust Bowl until almost 1950.'],
  [23, 'mcq_single', 'Nomads cannot get away from the desert because of their land-use methods.'],
  [24, 'note', 'catch sand in the wind and ___ these areas'],
  [25, 'note', 'Water resource management and prevention of ___'],
  [26, 'note', 'Scientists are trying to find ___ to protect the soil'],
  [27, 'matching', 'The definition of ingenuity'],
  [28, 'matching', 'The requirement for ingenuity'],
  [29, 'matching', 'The creation of social wealth'],
  [30, 'matching', 'The stability of society'],
  [31, 'mcq_single', 'Incremental change of the last 100 years'],
  [32, 'mcq_single', 'The combination of changes has made life'],
  [33, 'mcq_single', 'What the author says about natural systems'],
  [34, 'mcq_single', 'The demand for ingenuity has been growing during the past 100 years.'],
  [35, 'mcq_single', 'The ingenuity we have may be inappropriate for solving problems at hand.'],
  [36, 'mcq_single', 'Very few can understand the complex systems of the present world.'],
  [37, 'mcq_single', 'More information will help us to make better decisions.'],
  [38, 'mcq_single', 'The next generation will blame the current government for their conduct.'],
  [39, 'mcq_single', 'Science tends to develop faster in certain areas than others.'],
  [40, 'mcq_single', 'Social science develops slowly because it is less important than natural science.'],
];

const readingAnswers = {
  1: 'i', 2: 'iv', 3: 'ix', 4: 'viii', 5: 'x', 6: 'iii',
  7: many('35,000', '35000', 'about 35,000', 'about 35000', 'only about 35,000'),
  8: many('the bony carapace', 'bony carapace', 'lack of bony carapace', 'lacks the bony carapace', 'no bony carapace'),
  9: many('cold waters', 'cold water', 'temperature', 'temperatures', 'cold temperature', 'cold temperatures', 'water temperature', 'water temperatures', 'cooler waters', 'hypothermia'),
  10: many('Florida', 'America', 'North America', 'the North America', 'Florida, America', 'Florida America'),
  11: many('magnetic fields', 'magnetic field', 'detecting magnetic fields', "earth's magnetic fields", 'earth’s magnetic fields', 'the earth’s magnetic fields', "the earth's magnetic fields"),
  12: many('its meat', 'meat', 'for its meat', 'for meat', 'their meat'),
  13: many('jellyfish', 'jellyfishes'),
  14: 'E', 15: 'D', 16: 'C', 17: 'F', 18: 'D', 19: 'G',
  20: 'NO', 21: 'NOT GIVEN', 22: 'NO', 23: 'YES',
  24: many('stabilize', 'stabilise'),
  25: many('salinization', 'salinisation'),
  26: many('proper crop rotation', 'crop rotation'),
  27: 'C', 28: 'A', 29: 'D', 30: 'B', 31: 'B', 32: 'B', 33: 'C',
  34: 'TRUE', 35: 'TRUE', 36: 'TRUE', 37: 'FALSE', 38: 'NOT GIVEN', 39: 'TRUE', 40: 'FALSE',
};

const listeningAnswers = {
  1: many('5174XCM', '517 4XCM'), 2: 'summer', 3: 'pump', 4: 'bottle', 5: 'plates',
  6: 'rubber', 7: 'baseball', 8: 'map', 9: 'Taupo', 10: many('25.50', '$25.50', '25.5'),
  11: 'B', 12: 'C', 13: 'A', 14: 'C', 15: 'H', 16: 'F', 17: 'G', 18: 'D', 19: 'E', 20: 'C',
  21: 'C', 22: 'A', 23: 'C', 24: 'B', 25: 'B', 26: 'C', 27: 'B', 28: 'F', 29: 'E', 30: 'A',
  31: 'file', 32: 'intelligent', 33: 'varied', 34: 'women', 35: 'brain',
  36: 'quality', 37: 'disease', 38: 'personal', 39: many('forests', 'forest'), 40: 'planet',
};

async function seedTest5() {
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
        const part = number <= 13 ? 1 : number <= 26 ? 2 : 3;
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
  console.log(`Mock Test 5 Listening, Reading and Writing are ready, id=${testId}.`);
}

seedTest5()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Mock Test 5 seed failed:', error);
    process.exit(1);
  });
