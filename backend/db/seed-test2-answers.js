// Upgrades an existing Mock Test 2 database without deleting questions or attempts.
const { pool, ensureSchema } = require('./database');

const listeningAnswers = {
  1: 'collecting', 2: 'records', 3: 'West', 4: 'transport', 5: 'art',
  6: 'hospital', 7: 'garden', 8: 'quiz', 9: 'tickets', 10: 'poster',
  11: 'B', 12: 'C', 13: 'C', 14: 'B',
  15: 'D', 16: 'C', 17: 'G', 18: 'A', 19: 'E', 20: 'F',
  21: JSON.stringify(['B', 'E']), 22: JSON.stringify(['B', 'E']),
  23: 'D', 24: 'C', 25: 'A', 26: 'E', 27: 'F',
  28: 'B', 29: 'C', 30: 'C',
  31: JSON.stringify(['321000', '321,000']), 32: 'vocabulary', 33: 'podcast',
  34: 'smartphones', 35: 'bilingual', 36: 'playground', 37: 'picture',
  38: 'grammar', 39: 'identity', 40: 'fluent',
};

const readingAnswers = {
  1: 'rock', 2: 'cave', 3: 'clay', 4: 'Essenes', 5: 'Hebrew',
  6: 'NOT GIVEN', 7: 'FALSE', 8: 'TRUE', 9: 'TRUE', 10: 'FALSE',
  11: 'FALSE', 12: 'TRUE', 13: 'NOT GIVEN',
  14: 'C', 15: 'B', 16: 'E', 17: 'A', 18: 'C', 19: 'B', 20: 'D',
  21: 'A', 22: 'C', 23: 'A',
  24: JSON.stringify(['flavour', 'flavor']), 25: 'size', 26: 'salt',
  27: 'D', 28: 'A', 29: 'A', 30: 'C', 31: 'A',
  32: 'NO', 33: 'NOT GIVEN', 34: 'YES', 35: 'NO', 36: 'NOT GIVEN',
  37: 'F', 38: 'D', 39: 'E', 40: 'B',
};

async function seedTest2Answers() {
  await ensureSchema();
  const { rows } = await pool.query('SELECT id FROM tests WHERE test_number = $1', [2]);
  const test = rows[0];
  if (!test) {
    console.log('Mock Test 2 is not present; answer upgrade skipped.');
    return;
  }

  for (const [questionNumber, answer] of Object.entries(listeningAnswers)) {
    await pool.query(
      `UPDATE questions SET correct_answer = $1
       WHERE test_id = $2 AND section = 'listening' AND question_number = $3`,
      [answer, test.id, Number(questionNumber)]
    );
  }


  for (const [questionNumber, answer] of Object.entries(readingAnswers)) {
    await pool.query(
      `UPDATE questions SET correct_answer = $1
       WHERE test_id = $2 AND section = 'reading' AND question_number = $3`,
      [answer, test.id, Number(questionNumber)]
    );
  }

  console.log('Mock Test 2 Listening and Reading answers updated: 80/80.');
}

seedTest2Answers()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('Mock Test 2 answer upgrade failed:', error);
    await pool.end();
    process.exit(1);
  });
