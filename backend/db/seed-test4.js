// Adds or completes Mock Test 4. All sections are ready.
const { pool, ensureSchema } = require('./database');

const listeningQuestions = [
  [1, 'note', 'Cleaning the ___ throughout the apartment'],
  [2, 'note', 'Every week: cleaning the ___'],
  [3, 'note', 'Ironing clothes – ___ only'],
  [4, 'note', 'Every month: cleaning all the ___ from the inside'],
  [5, 'note', 'Washing down the ___'],
  [6, 'note', 'They can organise a plumber or an ___ if necessary'],
  [7, 'note', 'Special service for customers allergic to ___'],
  [8, 'note', 'Background check carried out by the ___'],
  [9, 'note', 'All cleaners are given ___ for two weeks'],
  [10, 'note', 'Customers send a ___ after each visit'],
  [11, 'mcq_single', 'Why do hotel staff often leave?'],
  [12, 'mcq_single', 'Impact of high staff turnover on managers'],
  [13, 'mcq_single', 'Mistake managers should always avoid'],
  [14, 'mcq_single', 'Unexpected benefit at Dunwich Hotel'],
  [15, 'matching', 'The Sun Club'], [16, 'matching', 'The Portland'],
  [17, 'matching', 'Bluewater Hotels'], [18, 'matching', 'Pentlow Hotels'],
  [19, 'matching', 'Green Planet'], [20, 'matching', 'The Amesbury'],
  [21, 'mcq_multi', 'Thomas’s sporting activities at school (1 of 2)'],
  [22, 'mcq_multi', 'Thomas’s sporting activities at school (2 of 2)'],
  [23, 'mcq_multi', 'Thomas’s feelings in Kenya (1 of 2)'],
  [24, 'mcq_multi', 'Thomas’s feelings in Kenya (2 of 2)'],
  [25, 'matching', 'the table tennis bat'], [26, 'matching', 'the cricket helmet'],
  [27, 'matching', 'the cycle helmet'], [28, 'matching', 'the golf club'],
  [29, 'matching', 'the hockey stick'], [30, 'matching', 'the football'],
  [31, 'note', 'Maple syrup colour described as ___'],
  [32, 'note', 'Very ___ compared to refined sugar'],
  [33, 'note', 'Best growing conditions and ___ are in Canada and North America'],
  [34, 'note', 'Early producers used hot ___ to heat the sap'],
  [35, 'note', 'Tree trunks may not have the correct ___ until 40 years old'],
  [36, 'note', 'A ___ carries the sap into a bucket'],
  [37, 'note', 'Evaporators are heated by means of a ___'],
  [38, 'note', 'A lot of ___ is produced during evaporation'],
  [39, 'note', 'Sugar sand makes the syrup look ___'],
  [40, 'note', 'Sap needed to make a ___ of maple syrup'],
];

const readingQuestions = [
  [1, 'mcq_single', 'Many Madagascan forests are being destroyed by attacks from insects.'],
  [2, 'mcq_single', 'Loss of habitat has badly affected insectivorous bats in Madagascar.'],
  [3, 'mcq_single', 'Ricardo Rocha has carried out studies of bats in different parts of the world.'],
  [4, 'mcq_single', 'Habitat modification has made indigenous bats useful to farmers.'],
  [5, 'mcq_single', 'The Malagasy mouse-eared bat is more common than other indigenous bat species.'],
  [6, 'mcq_single', 'Bats may feed on paddy swarming caterpillars and grass webworms.'],
  [7, 'note', 'DNA analysis of bat ___'], [8, 'note', 'ate pests of rice, ___, sugarcane, nuts and fruit'],
  [9, 'note', 'prevent disease by eating ___ and blackflies'], [10, 'note', 'provide food rich in ___'],
  [11, 'note', 'buildings where they roost become ___'], [12, 'note', 'important role in local ___'],
  [13, 'note', 'farmers should provide special ___'],
  [14, 'matching', 'need to focus on individuals with a consistent income'],
  [15, 'matching', 'sources from which the database was compiled'],
  [16, 'matching', 'one individual’s refusal to obey an order'],
  [17, 'matching', 'a region suited to research education and economic growth'],
  [18, 'matching', 'items in a list of personal possessions'],
  [19, 'note', 'individuals and their ___'], [20, 'note', 'paying attention to a ___'],
  [21, 'note', 'given a ___ as punishment'], [22, 'note', 'guilds could prevent ___'],
  [23, 'mcq_multi', 'statements about literacy rates in Section B (1 of 2)'],
  [24, 'mcq_multi', 'statements about literacy rates in Section B (2 of 2)'],
  [25, 'mcq_multi', 'statements about guilds in Section F (1 of 2)'],
  [26, 'mcq_multi', 'statements about guilds in Section F (2 of 2)'],
  [27, 'matching', 'earlier examples of blindfold chess'],
  [28, 'matching', 'an outline of what blindfold chess involves'],
  [29, 'matching', 'a claim that Gareyev’s skill is limited to chess'],
  [30, 'matching', 'how Gareyev’s skill is of interest to scientists'],
  [31, 'matching', 'an outline of Gareyev’s priorities'],
  [32, 'matching', 'why the last part of a game may be difficult'],
  [33, 'mcq_single', 'All participants in the forthcoming games will be blindfolded.'],
  [34, 'mcq_single', 'Gareyev has won competitions in BASE jumping.'],
  [35, 'mcq_single', 'UCLA is the first university to research blindfold chess players.'],
  [36, 'mcq_single', 'Good chess players are likely to be able to play blindfold chess.'],
  [37, 'note', 'The researchers started by testing Gareyev’s ___'],
  [38, 'note', 'recall a string of ___'], [39, 'note', 'an unusual amount of ___ within brain areas'],
  [40, 'note', 'brain parts that deal with ___ input'],
];

const listeningAnswers = {
  1: JSON.stringify(['floor', 'floors']), 2: 'fridge', 3: 'shirts', 4: 'windows', 5: 'balcony',
  6: 'electrician', 7: 'dust', 8: 'police', 9: 'training', 10: 'review',
  11: 'A', 12: 'A', 13: 'A', 14: 'C', 15: 'A', 16: 'C', 17: 'B', 18: 'C', 19: 'B', 20: 'A',
  21: JSON.stringify(['C', 'E']), 22: JSON.stringify(['C', 'E']),
  23: JSON.stringify(['A', 'D']), 24: JSON.stringify(['A', 'D']),
  25: 'B', 26: 'F', 27: 'A', 28: 'D', 29: 'C', 30: 'G',
  31: 'golden', 32: 'healthy', 33: 'climate', 34: JSON.stringify(['rock', 'rocks']),
  35: 'diameter', 36: 'tube', 37: 'fire', 38: 'steam', 39: 'cloudy',
  40: JSON.stringify(['litre', 'liter']),
};

const readingAnswers = {
  1: 'FALSE', 2: 'FALSE', 3: 'NOT GIVEN', 4: 'TRUE', 5: 'NOT GIVEN', 6: 'TRUE',
  7: 'droppings', 8: 'coffee', 9: 'mosquitoes', 10: 'protein', 11: 'unclean',
  12: 'culture', 13: 'houses', 14: 'E', 15: 'A', 16: 'D', 17: 'F', 18: 'C',
  19: 'descendants', 20: 'sermon', 21: 'fine', 22: 'innovation',
  23: JSON.stringify(['B', 'E']), 24: JSON.stringify(['B', 'E']),
  25: JSON.stringify(['B', 'D']), 26: JSON.stringify(['B', 'D']),
  27: 'D', 28: 'E', 29: 'F', 30: 'B', 31: 'H', 32: 'E',
  33: 'FALSE', 34: 'NOT GIVEN', 35: 'NOT GIVEN', 36: 'TRUE',
  37: 'memory', 38: 'numbers', 39: 'communication', 40: 'visual',
};

async function seedTest4() {
  await ensureSchema();
  const { rows: existing } = await pool.query('SELECT id FROM tests WHERE test_number = $1', [4]);
  let testId = existing[0]?.id;

  if (!testId) {
    const { rows } = await pool.query(
      'INSERT INTO tests (title, test_number, audio_path, is_active) VALUES ($1, $2, $3, 1) RETURNING id',
      ['Cambridge 17 Mock 4', 4, '/uploads/IELTS_Test4_Full_Listening.mp3']
    );
    testId = rows[0].id;
  } else {
    await pool.query('UPDATE tests SET audio_path = $1 WHERE id = $2', ['/uploads/IELTS_Test4_Full_Listening.mp3', testId]);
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
          `INSERT INTO questions
            (test_id, section, part_number, question_number, question_type, question_text, correct_answer)
           VALUES ($1, 'listening', $2, $3, $4, $5, $6)`,
          [testId, Math.ceil(number / 10), number, type, text, listeningAnswers[number]]
        );
      }
    }
    if ((sectionCounts.reading || 0) === 0) {
      for (const [number, type, text] of readingQuestions) {
        const part = number <= 13 ? 1 : number <= 26 ? 2 : 3;
        await client.query(
          `INSERT INTO questions
            (test_id, section, part_number, question_number, question_type, question_text, correct_answer)
           VALUES ($1, 'reading', $2, $3, $4, $5, $6)`,
          [testId, part, number, type, text, readingAnswers[number]]
        );
      }
    }

    // Upgrade an earlier partial Mock 4 database where answers were still TBD.
    for (const [number, answer] of Object.entries(listeningAnswers)) {
      await client.query(
        `UPDATE questions SET correct_answer = $1
         WHERE test_id = $2 AND section = 'listening' AND question_number = $3`,
        [answer, testId, Number(number)]
      );
    }
    for (const [number, answer] of Object.entries(readingAnswers)) {
      await client.query(
        `UPDATE questions SET correct_answer = $1
         WHERE test_id = $2 AND section = 'reading' AND question_number = $3`,
        [answer, testId, Number(number)]
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  console.log(`Mock Test 4 Listening, Reading and Writing are ready, id=${testId}.`);
}

seedTest4()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Mock Test 4 seed failed:', error);
    process.exit(1);
  });
