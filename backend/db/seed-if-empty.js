// Seed any missing built-in mock tests without rewriting existing test data.
const { spawnSync } = require('child_process');
const path = require('path');
const { pool, ensureSchema } = require('./database');

async function main() {
  await ensureSchema();
  const { rows } = await pool.query('SELECT test_number FROM tests ORDER BY test_number');
  const existing = new Set(rows.map((row) => Number(row.test_number)));
  await pool.end();

  if (!existing.has(1)) {
    console.log('Mock Test 1 is missing; seeding it...');
    runSeed('seed.js', 'Mock Test 1');
  }

  console.log('Checking Mock Test 1 Listening and Reading answers...');
  runSeed('seed-test1-answers.js', 'Mock Test 1 answers');

  if (!existing.has(2)) {
    console.log('Mock Test 2 is missing; seeding it...');
    runSeed('seed-test2.js', 'Mock Test 2');
  }

  console.log('Checking Mock Test 2 Listening and Reading answers...');
  runSeed('seed-test2-answers.js', 'Mock Test 2 answers');

  console.log(existing.has(3) ? 'Checking Mock Test 3 sections...' : 'Mock Test 3 is missing; seeding it...');
  runSeed('seed-test3.js', 'Mock Test 3');

  console.log(existing.has(4) ? 'Checking Mock Test 4 sections...' : 'Mock Test 4 is missing; seeding it...');
  runSeed('seed-test4.js', 'Mock Test 4');

  console.log(existing.has(5) ? 'Checking Mock Test 5 sections...' : 'Mock Test 5 is missing; seeding it...');
  runSeed('seed-test5.js', 'Mock Test 5');

  console.log(existing.has(6) ? 'Checking Mock Test 6 sections...' : 'Mock Test 6 is missing; seeding it...');
  runSeed('seed-test6.js', 'Mock Test 6');

  if (existing.has(1) && existing.has(2)) {
    console.log('Mock Tests 1 and 2 already exist; their automatic seed was skipped.');
  }
}

function runSeed(filename, label) {
  const seedPath = path.join(__dirname, filename);
  const result = spawnSync(process.execPath, [seedPath], { stdio: 'inherit', env: process.env });
  if (result.status !== 0) {
    throw new Error(`${label} seed failed with exit code ${result.status}`);
  }
}

main().catch((error) => {
  console.error('Database bootstrap failed:', error);
  process.exit(1);
});
