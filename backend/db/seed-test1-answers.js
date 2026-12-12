// Upgrades an existing Mock Test 1 database without deleting questions or attempts.
const { pool, ensureSchema } = require('./database');

const listeningAnswers = {
  1: 'litter', 2: 'dogs', 3: 'insects', 4: 'butterflies', 5: 'wall',
  6: 'island', 7: 'boots', 8: 'beginners', 9: 'spoons',
  10: JSON.stringify(['35', 'thirty five', 'thirty-five']),
  11: 'A', 12: 'C', 13: 'B', 14: 'B',
  15: JSON.stringify(['D', 'E']), 16: JSON.stringify(['D', 'E']),
  17: JSON.stringify(['B', 'C']), 18: JSON.stringify(['B', 'C']),
  19: JSON.stringify(['D', 'E']), 20: JSON.stringify(['D', 'E']),
  21: 'A', 22: 'B', 23: 'B', 24: 'A', 25: 'B', 26: 'C',
  27: 'A', 28: 'F', 29: 'E', 30: 'C',
  31: 'puzzle', 32: 'logic', 33: 'confusion', 34: 'meditation',
  35: 'stone', 36: 'coins', 37: 'tree', 38: 'breathing',
  39: 'paper', 40: 'anxiety',
};

const readingAnswers = {
  1: 'population', 2: 'suburbs', 3: 'businessmen', 4: 'funding', 5: 'press', 6: 'soil',
  7: 'FALSE', 8: 'NOT GIVEN', 9: 'TRUE', 10: 'TRUE', 11: 'FALSE', 12: 'FALSE', 13: 'NOT GIVEN',
  14: 'A', 15: 'F', 16: 'E', 17: 'D', 18: 'fortress', 19: 'bullfights', 20: 'opera',
  21: 'salt', 22: 'shops',
  23: JSON.stringify(['C', 'D']), 24: JSON.stringify(['C', 'D']),
  25: JSON.stringify(['B', 'E']), 26: JSON.stringify(['B', 'E']),
  27: 'H', 28: 'J', 29: 'F', 30: 'B', 31: 'D',
  32: 'NOT GIVEN', 33: 'NO', 34: 'NO', 35: 'YES',
  36: 'B', 37: 'C', 38: 'A', 39: 'B', 40: 'D',
};

async function seedTest1Answers() {
  await ensureSchema();
  const { rows } = await pool.query('SELECT id FROM tests WHERE test_number = $1', [1]);
  const test = rows[0];
  if (!test) {
    console.log('Mock Test 1 is not present; answer upgrade skipped.');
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

  console.log('Mock Test 1 Listening and Reading answers updated: 80/80.');
}

seedTest1Answers()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('Mock Test 1 answer upgrade failed:', error);
    await pool.end();
    process.exit(1);
  });
