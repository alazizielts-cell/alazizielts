// Adds or completes Mock Test 3. All sections are ready.
const { pool, ensureSchema } = require('./database');

const listeningQuestions = [
  [1, 'note', 'Recommends surfing for ___ holidays in the summer'],
  [2, 'note', 'Need to be quite ___'],
  [3, 'note', 'Lahinch has some good quality ___ and surf schools'],
  [4, 'note', 'Good surf school at ___ beach'],
  [5, 'note', 'Surf camp lasts for one ___'],
  [6, 'note', 'Can also explore the local ___ by kayak'],
  [7, 'note', 'Best month to go: ___'],
  [8, 'note', 'Average temperature in summer: approx. ___ degrees'],
  [9, 'note', 'Wetsuit and surfboard: ___ euros per day'],
  [10, 'note', 'Also advisable to hire ___ for warmth'],
  [11, 'mcq_multi', 'Which TWO facts are given about the school’s extended hours childcare service? (1 of 2)'],
  [12, 'mcq_multi', 'Which TWO facts are given about the school’s extended hours childcare service? (2 of 2)'],
  [13, 'mcq_single', 'How much does childcare cost for a complete afternoon session per child?'],
  [14, 'mcq_single', 'What does the manager say about food?'],
  [15, 'mcq_single', 'What is different about arrangements in the school holidays?'],
  [16, 'matching', 'Spanish'], [17, 'matching', 'Music'], [18, 'matching', 'Painting'],
  [19, 'matching', 'Yoga'], [20, 'matching', 'Cooking'],
  [21, 'mcq_single', 'Holly has chosen the Orion Stadium placement because'],
  [22, 'mcq_single', 'Which aspect of safety does Dr Green emphasise most?'],
  [23, 'mcq_single', 'What does Dr Green say about the spectators?'],
  [24, 'mcq_single', 'What has affected the schedule in the past?'],
  [25, 'matching', 'Communication'], [26, 'matching', 'Organisation'],
  [27, 'matching', 'Time management'], [28, 'matching', 'Creativity'],
  [29, 'matching', 'Leadership'], [30, 'matching', 'Networking'],
  [31, 'note', 'Birds were believed to have buried themselves in ___'],
  [32, 'note', 'Redstarts experience the loss of ___'],
  [33, 'note', 'The two species of birds had a similar ___'],
  [34, 'note', 'Birds fly to the ___ in winter'],
  [35, 'note', 'An African spear was found in the stork’s ___'],
  [36, 'note', 'Previously there had been no ___ that storks migrate to Africa'],
  [37, 'note', 'Little was known about the ___ and journeys of migrating birds'],
  [38, 'note', 'Small birds were considered incapable of travelling across huge ___'],
  [39, 'note', 'Ringing depended on the “___” of dead birds'],
  [40, 'note', 'The first ___ to show the migration of European birds was printed'],
];

const readingQuestions = [
  [1, 'note', 'ate an entirely ___ diet'],
  [2, 'note', 'probably depended mainly on ___ when hunting'],
  [3, 'note', 'young spent first months of life inside its mother’s ___'],
  [4, 'note', 'last evidence in mainland Australia is a 3,100-year-old ___'],
  [5, 'note', 'reduction in ___ and available sources of food were partly responsible for decline in Tasmania'],
  [6, 'mcq_single', 'Significant numbers of thylacines were killed by humans from the 1830s onwards.'],
  [7, 'mcq_single', 'Several thylacines were born in zoos during the late 1800s.'],
  [8, 'mcq_single', 'John Gould’s prediction about the thylacine surprised some biologists.'],
  [9, 'mcq_single', 'In the early 1900s, many scientists became worried about the possible extinction of the thylacine.'],
  [10, 'mcq_single', 'T. T. Flynn’s proposal to rehome captive thylacines on an island proved to be impractical.'],
  [11, 'mcq_single', 'There were still reasonable numbers of thylacines when legislation protecting the species during their breeding season was passed.'],
  [12, 'mcq_single', 'From 1930 to 1936, the only known living thylacines were all in captivity.'],
  [13, 'mcq_single', 'Attempts to find living thylacines are now rarely made.'],
  [14, 'matching', 'environmental advantages of oil palm tree cultivation'],
  [15, 'matching', 'an organisation controlling the environmental impact of palm oil production'],
  [16, 'matching', 'examples of the widespread global use of palm oil'],
  [17, 'matching', 'a species which could benefit the ecosystem of oil palm plantations'],
  [18, 'matching', 'figures illustrating the rapid expansion of the palm oil industry'],
  [19, 'matching', 'an economic justification for not opposing the palm oil industry'],
  [20, 'matching', 'creatures badly affected by oil palm plantations'],
  [21, 'mcq_multi', 'Which TWO statements are made about the RSPO? (1 of 2)'],
  [22, 'mcq_multi', 'Which TWO statements are made about the RSPO? (2 of 2)'],
  [23, 'note', 'Palm oil stays ___ even when not refrigerated.'],
  [24, 'note', 'The ___ is the best known animal suffering habitat loss.'],
  [25, 'note', 'The RSPO insists that growers check ___ on a routine basis.'],
  [26, 'note', 'The bird’s nest fern could restore ___ in oil palm plantations.'],
  [27, 'mcq_single', 'What point does Shester make about Barr’s book in the first paragraph?'],
  [28, 'mcq_single', 'How does Shester respond to the information in the book about tenements?'],
  [29, 'mcq_single', 'What does Shester say about chapter six of the book?'],
  [30, 'mcq_single', 'What does Shester suggest about the chapters focusing on the 1920s building boom?'],
  [31, 'mcq_single', 'What impresses Shester the most about the chapter on land values?'],
  [32, 'mcq_single', 'The description of New York from the air in the early 1600s lacks interest.'],
  [33, 'mcq_single', 'Chapters two and three prepare the reader well for material yet to come.'],
  [34, 'mcq_single', 'The biggest problem for immigrant neighbourhoods was a lack of amenities.'],
  [35, 'mcq_single', 'Immigrant neighbourhoods tended to concentrate around the harbour.'],
  [36, 'matching', 'skyscrapers are absent from ___'],
  [37, 'matching', 'the foundation cost cannot be regarded as ___'],
  [38, 'matching', 'especially when compared to ___'],
  [39, 'matching', 'caissons make ___ possible'],
  [40, 'matching', 'Barr also discusses their ___'],
];

const listeningAnswers = {
  1: 'family', 2: 'fit', 3: 'hotels', 4: 'Carrowniskey', 5: 'week',
  6: 'bay', 7: 'September', 8: JSON.stringify(['19', 'nineteen']),
  9: JSON.stringify(['30', 'thirty']), 10: 'boots',
  11: JSON.stringify(['B', 'E']), 12: JSON.stringify(['B', 'E']),
  13: 'C', 14: 'C', 15: 'A', 16: 'E', 17: 'D', 18: 'G', 19: 'F', 20: 'C',
  21: 'B', 22: 'A', 23: 'A', 24: 'B', 25: 'C', 26: 'A', 27: 'D', 28: 'B', 29: 'F', 30: 'H',
  31: 'mud', 32: 'feathers', 33: 'shape', 34: 'moon', 35: 'neck',
  36: 'evidence', 37: 'destinations', 38: 'oceans', 39: 'recovery', 40: 'atlas',
};

const readingAnswers = {
  1: 'carnivorous', 2: 'scent', 3: 'pouch', 4: 'fossil', 5: 'habitat',
  6: 'TRUE', 7: 'FALSE', 8: 'NOT GIVEN', 9: 'FALSE', 10: 'NOT GIVEN',
  11: 'FALSE', 12: 'TRUE', 13: 'NOT GIVEN',
  14: 'F', 15: 'G', 16: 'A', 17: 'H', 18: 'B', 19: 'E', 20: 'C',
  21: JSON.stringify(['B', 'C']), 22: JSON.stringify(['B', 'C']),
  23: 'solid', 24: JSON.stringify(['Sumatran orangutan', 'orangutan', 'orang-utan']),
  25: 'carbon stocks', 26: 'biodiversity',
  27: 'D', 28: 'B', 29: 'C', 30: 'D', 31: 'C',
  32: 'NO', 33: 'YES', 34: 'NOT GIVEN', 35: 'NO',
  36: 'H', 37: 'D', 38: 'I', 39: 'B', 40: 'F',
};

async function seedTest3() {
  await ensureSchema();
  const { rows: existing } = await pool.query('SELECT id FROM tests WHERE test_number = $1', [3]);
  let testId = existing[0]?.id;
  if (!testId) {
    const { rows } = await pool.query(
      'INSERT INTO tests (title, test_number, audio_path, is_active) VALUES ($1, $2, $3, 1) RETURNING id',
      ['Cambridge 17 Mock 3', 3, '/uploads/IELTS_Test3_Full_Listening.mp3']
    );
    testId = rows[0].id;
  } else {
    // Preserve the admin's enabled/disabled choice when the app restarts.
    await pool.query('UPDATE tests SET audio_path = $1 WHERE id = $2', ['/uploads/IELTS_Test3_Full_Listening.mp3', testId]);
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

    // Also upgrades an earlier partial Mock 3 database where answers were TBD.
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

  console.log(`Mock Test 3 Listening, Reading and Writing are ready, id=${testId}.`);
}

seedTest3()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Mock Test 3 seed failed:', error);
    process.exit(1);
  });
