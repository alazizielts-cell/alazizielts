const { pool } = require('./database');

async function validateBuiltInTests() {
  const { rows: tests } = await pool.query('SELECT id, test_number, title, is_active FROM tests ORDER BY test_number');
  const builtIn = tests.filter((test) => Number(test.test_number) >= 1 && Number(test.test_number) <= 4);
  if (builtIn.length < 4) throw new Error(`Expected 4 built-in mock tests, found ${builtIn.length}. Run the seed process.`);

  // Built-in mocks must always be complete; newer mocks are checked once they are switched on
  // (inactive work-in-progress mocks, e.g. waiting for Reading/Writing, must not stop the server).
  const toCheck = tests.filter((test) => builtIn.includes(test) || Number(test.is_active) === 1);
  for (const test of toCheck) {
    for (const section of ['listening', 'reading']) {
      const { rows } = await pool.query(
        `SELECT question_number, correct_answer FROM questions WHERE test_id = $1 AND section = $2 ORDER BY question_number`,
        [test.id, section]
      );
      const numbers = rows.map((row) => Number(row.question_number));
      const expected = Array.from({ length: 40 }, (_, index) => index + 1);
      const completeNumbers = numbers.length === 40 && expected.every((number, index) => numbers[index] === number);
      const missingKey = rows.some((row) => !row.correct_answer || String(row.correct_answer).trim().toUpperCase() === 'TBD');
      if (!completeNumbers || missingKey) {
        throw new Error(`${test.title} ${section} data is incomplete. Expected questions 1-40 with answer keys.`);
      }
    }
  }
}

module.exports = { validateBuiltInTests };
