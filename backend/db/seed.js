// Seeds Listening and Reading questions for IELTS Mock Test 1.
// Listening answers are taken from the supplied Test 1 audioscript.
const { pool, ensureSchema } = require('./database');

async function seed() {
  await ensureSchema();

  const { rows: existingRows } = await pool.query('SELECT * FROM tests WHERE test_number = $1', [1]);
  const existingTest = existingRows[0];
  let testId;

  if (existingTest) {
    testId = existingTest.id;
    console.log('Mock Test 1 already exists, id=' + testId + '. Re-writing questions...');
    await pool.query('DELETE FROM questions WHERE test_id = $1', [testId]);
  } else {
    const { rows } = await pool.query(
      'INSERT INTO tests (title, test_number, audio_path) VALUES ($1, $2, $3) RETURNING id',
      ['Cambridge 17 Mock 1', 1, '/uploads/IELTS_Test1_Full_Listening.mp3']
    );
    testId = rows[0].id;
    console.log('Mock Test 1 created, id=' + testId);
  }

  const rows = [];

  const listeningAnswers = {
    1: 'litter',
    2: 'dogs',
    3: 'insects',
    4: 'butterflies',
    5: 'wall',
    6: 'island',
    7: 'boots',
    8: 'beginners',
    9: 'spoons',
    10: JSON.stringify(['35', 'thirty five', 'thirty-five']),
    11: 'A',
    12: 'C',
    13: 'B',
    14: 'B',
    15: JSON.stringify(['D', 'E']),
    16: JSON.stringify(['D', 'E']),
    17: JSON.stringify(['B', 'C']),
    18: JSON.stringify(['B', 'C']),
    19: JSON.stringify(['D', 'E']),
    20: JSON.stringify(['D', 'E']),
    21: 'A',
    22: 'B',
    23: 'B',
    24: 'A',
    25: 'B',
    26: 'C',
    27: 'A',
    28: 'F',
    29: 'E',
    30: 'C',
    31: 'puzzle',
    32: 'logic',
    33: 'confusion',
    34: 'meditation',
    35: 'stone',
    36: 'coins',
    37: 'tree',
    38: 'breathing',
    39: 'paper',
    40: 'anxiety',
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

  // =======================================================================
  // LISTENING (Q1-40)
  // =======================================================================

  // ---------- PART 1: Buckworth Conservation Group (Q1-10) — note completion ----------
  const part1Texts = {
    1: 'making sure the beach does not have ___ on it',
    2: 'no ___',
    3: 'next task is taking action to attract ___ to the place',
    4: 'identifying types of ___',
    5: 'building a new ___',
    6: 'walk across the sands and reach the ___',
    7: 'wear appropriate ___',
    8: 'suitable for ___ to participate in',
    9: 'making ___ out of wood',
    10: 'cost of session (no camping): ___ £',
  };
  for (let n = 1; n <= 10; n++) {
    rows.push({ section: 'listening', part: 1, num: n, type: 'note', text: part1Texts[n], answer: 'TBD' });
  }

  // ---------- PART 2: Boat trip round Tasmania (Q11-20) ----------
  rows.push({ section: 'listening', part: 2, num: 11, type: 'mcq_single', text: 'What is the maximum number of people who can stand on each side of the boat?', options: { A: '9', B: '15', C: '18' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 2, num: 12, type: 'mcq_single', text: 'What colour are the tour boats?', options: { A: 'dark red', B: 'jet black', C: 'light green' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 2, num: 13, type: 'mcq_single', text: "Which lunchbox is suitable for someone who doesn't eat meat or fish?", options: { A: 'Lunchbox 1', B: 'Lunchbox 2', C: 'Lunchbox 3' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 2, num: 14, type: 'mcq_single', text: 'What should people do with their litter?', options: { A: 'take it home', B: 'hand it to a member of staff', C: 'put it in the bins provided on the boat' }, answer: 'TBD' });

  rows.push({ section: 'listening', part: 2, num: 15, type: 'mcq_multi', text: 'Which TWO features of the lighthouse does Lou mention? (1 of 2)', options: { A: 'why it was built', B: 'who built it', C: 'how long it took to build', D: 'who staffed it', E: 'what it was built with' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 2, num: 16, type: 'mcq_multi', text: 'Which TWO features of the lighthouse does Lou mention? (2 of 2)', options: { A: 'why it was built', B: 'who built it', C: 'how long it took to build', D: 'who staffed it', E: 'what it was built with' }, answer: 'TBD' });

  rows.push({ section: 'listening', part: 2, num: 17, type: 'mcq_multi', text: 'Which TWO types of creature might come close to the boat? (1 of 2)', options: { A: 'sea eagles', B: 'fur seals', C: 'dolphins', D: 'whales', E: 'penguins' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 2, num: 18, type: 'mcq_multi', text: 'Which TWO types of creature might come close to the boat? (2 of 2)', options: { A: 'sea eagles', B: 'fur seals', C: 'dolphins', D: 'whales', E: 'penguins' }, answer: 'TBD' });

  rows.push({ section: 'listening', part: 2, num: 19, type: 'mcq_multi', text: 'Which TWO points does Lou make about the caves? (1 of 2)', options: { A: 'Only large tourist boats can visit them.', B: 'The entrances to them are often blocked.', C: 'It is too dangerous for individuals to go near them.', D: 'Someone will explain what is inside them.', E: 'They cannot be reached on foot.' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 2, num: 20, type: 'mcq_multi', text: 'Which TWO points does Lou make about the caves? (2 of 2)', options: { A: 'Only large tourist boats can visit them.', B: 'The entrances to them are often blocked.', C: 'It is too dangerous for individuals to go near them.', D: 'Someone will explain what is inside them.', E: 'They cannot be reached on foot.' }, answer: 'TBD' });

  // ---------- PART 3: Work experience for vet science students (Q21-30) ----------
  rows.push({ section: 'listening', part: 3, num: 21, type: 'mcq_single', text: 'What problem did both Diana and Tim have when arranging their work experience?', options: { A: 'making initial contact with suitable farms', B: 'organising transport to and from the farm', C: 'finding a placement for the required length of time' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 22, type: 'mcq_single', text: 'Tim was pleased to be able to help', options: { A: 'a lamb that had a broken leg.', B: 'a sheep that was having difficulty giving birth.', C: 'a newly born lamb that was having trouble feeding.' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 23, type: 'mcq_single', text: 'Diana says the sheep on her farm', options: { A: 'were of various different varieties.', B: 'were mainly reared for their meat.', C: 'had better quality wool than sheep on the hills.' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 24, type: 'mcq_single', text: 'What did the students learn about adding supplements to chicken feed?', options: { A: 'These should only be given if specially needed.', B: 'It is worth paying extra for the most effective ones.', C: 'The amount given at one time should be limited.' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 25, type: 'mcq_single', text: 'What happened when Diana was working with dairy cows?', options: { A: 'She identified some cows incorrectly.', B: 'She accidentally threw some milk away.', C: 'She made a mistake when storing milk.' }, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 26, type: 'mcq_single', text: 'What did both farmers mention about vets and farming?', options: { A: 'Vets are failing to cope with some aspects of animal health.', B: 'There needs to be a fundamental change in the training of vets.', C: 'Some jobs could be done by the farmer rather than by a vet.' }, answer: 'TBD' });

  const opinionsOptions = {
    A: 'Tim found this easier than expected.',
    B: 'Tim thought this was not very clearly organised.',
    C: 'Diana may do some further study on this.',
    D: 'They both found the reading required for this was difficult.',
    E: 'Tim was shocked at something he learned on this module.',
    F: 'They were both surprised how little is known about some aspects of this.',
  };
  rows.push({ section: 'listening', part: 3, num: 27, type: 'matching', text: 'Medical terminology', options: opinionsOptions, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 28, type: 'matching', text: 'Diet and nutrition', options: opinionsOptions, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 29, type: 'matching', text: 'Animal disease', options: opinionsOptions, answer: 'TBD' });
  rows.push({ section: 'listening', part: 3, num: 30, type: 'matching', text: 'Wildlife medication', options: opinionsOptions, answer: 'TBD' });

  // ---------- PART 4: Labyrinths (Q31-40) — note completion ----------
  const part4Texts = {
    31: 'Mazes are a type of ___',
    32: '___ is needed to navigate through a maze',
    33: "the word 'maze' is derived from a word meaning a feeling of ___",
    34: 'they have frequently been used in ___ and prayer',
    35: 'Ancient carvings on ___ have been found across many cultures',
    36: 'Ancient Greeks used the symbol on ___',
    37: 'The largest surviving example of a turf labyrinth once had a big ___ at its centre',
    38: "walking a maze can reduce a person's ___ rate",
    39: "patients who can't walk can use 'finger labyrinths' made from ___",
    40: "research has shown that Alzheimer's sufferers experience less ___",
  };
  for (let n = 31; n <= 40; n++) {
    rows.push({ section: 'listening', part: 4, num: n, type: 'note', text: part4Texts[n], answer: 'TBD' });
  }

  // =======================================================================
  // READING (Q1-40, alohida 'reading' bo'limi ostida)
  // =======================================================================

  // ---------- PASSAGE 1: The development of the London underground railway (Q1-13) ----------
  const readingP1Notes = {
    1: 'The ___ of London increased rapidly between 1800 and 1850',
    2: "Building the railway would make it possible to move people to better housing in the ___",
    3: 'A number of ___ agreed with Pearson\'s idea',
    4: 'The company initially had problems getting the ___ needed for the project',
    5: 'Negative articles about the project appeared in the ___',
    6: "With the completion of the brick arch, the tunnel was covered with ___",
  };
  for (let n = 1; n <= 6; n++) {
    rows.push({ section: 'reading', part: 1, num: n, type: 'note', text: readingP1Notes[n], answer: 'TBD' });
  }
  const tfng1 = {
    7: 'Other countries had built underground railways before the Metropolitan line opened.',
    8: 'More people than predicted travelled on the Metropolitan line on the first day.',
    9: 'The use of ventilation shafts failed to prevent pollution in the tunnels.',
    10: "A different approach from the 'cut and cover' technique was required in London's central area.",
    11: 'The windows on City & South London trains were at eye level.',
    12: 'The City & South London Railway was a financial success.',
    13: "Trains on the 'Tuppenny Tube' nearly always ran on time.",
  };
  for (let n = 7; n <= 13; n++) {
    rows.push({ section: 'reading', part: 1, num: n, type: 'mcq_single', text: tfng1[n], options: { A: 'TRUE', B: 'FALSE', C: 'NOT GIVEN' }, answer: 'TBD' });
  }

  // ---------- PASSAGE 2: Stadiums: past, present and future (Q14-26) ----------
  const matchingHints = {
    14: 'a mention of negative attitudes towards stadium building projects',
    15: 'figures demonstrating the environmental benefits of a certain stadium',
    16: 'examples of the wide range of facilities available at some new stadiums',
    17: 'reference to the disadvantages of the stadiums built during a certain era',
  };
  const paragraphOptions = { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F', G: 'G' };
  for (let n = 14; n <= 17; n++) {
    rows.push({ section: 'reading', part: 2, num: n, type: 'mcq_single', text: matchingHints[n], options: paragraphOptions, answer: 'TBD' });
  }

  const summaryTexts = {
    18: 'The amphitheatre of Arles, for example, was converted first into a ___, then into a residential area and finally into an arena where spectators could watch',
    19: '...an arena where spectators could watch ___',
    20: 'the arena in Verona ... is famous today as a venue where ___ is performed',
    21: "The site of Lucca's amphitheatre has also been used for many purposes over the centuries, including the storage of ___",
    22: 'It is now a market square with ___ and homes incorporated into the remains',
  };
  for (let n = 18; n <= 22; n++) {
    rows.push({ section: 'reading', part: 2, num: n, type: 'note', text: summaryTexts[n], answer: 'TBD' });
  }

  rows.push({ section: 'reading', part: 2, num: 23, type: 'mcq_multi', text: 'When comparing twentieth-century stadiums to ancient amphitheatres in Section D, which TWO negative features does the writer mention? (1 of 2)', options: { A: 'They are less imaginatively designed.', B: 'They are less spacious.', C: 'They are in less convenient locations.', D: 'They are less versatile.', E: 'They are made of less durable materials.' }, answer: 'TBD' });
  rows.push({ section: 'reading', part: 2, num: 24, type: 'mcq_multi', text: 'When comparing twentieth-century stadiums to ancient amphitheatres in Section D, which TWO negative features does the writer mention? (2 of 2)', options: { A: 'They are less imaginatively designed.', B: 'They are less spacious.', C: 'They are in less convenient locations.', D: 'They are less versatile.', E: 'They are made of less durable materials.' }, answer: 'TBD' });

  rows.push({ section: 'reading', part: 2, num: 25, type: 'mcq_multi', text: 'Which TWO advantages of modern stadium design does the writer mention? (1 of 2)', options: { A: 'offering improved amenities for the enjoyment of sports events', B: 'bringing community life back into the city environment', C: 'facilitating research into solar and wind energy solutions', D: 'enabling local residents to reduce their consumption of electricity', E: 'providing a suitable site for the installation of renewable power generators' }, answer: 'TBD' });
  rows.push({ section: 'reading', part: 2, num: 26, type: 'mcq_multi', text: 'Which TWO advantages of modern stadium design does the writer mention? (2 of 2)', options: { A: 'offering improved amenities for the enjoyment of sports events', B: 'bringing community life back into the city environment', C: 'facilitating research into solar and wind energy solutions', D: 'enabling local residents to reduce their consumption of electricity', E: 'providing a suitable site for the installation of renewable power generators' }, answer: 'TBD' });

  // ---------- PASSAGE 3: To catch a king (Q27-40) ----------
  const summaryBankOptions = {
    A: 'military innovation', B: 'large reward', C: 'widespread conspiracy',
    D: 'relative safety', E: 'new government', F: 'decisive victory',
    G: 'political debate', H: 'strategic alliance', I: 'popular solution', J: 'religious conviction',
  };
  const summary27_31 = {
    27: 'Charles II then formed a ___ with the Scots',
    28: 'in order to become King of Scots, he abandoned an important ___ that was held by his father',
    29: 'The opposing sides then met outside Worcester in 1651. The battle led to a ___ for the Parliamentarians',
    30: "A ___ was offered for Charles's capture",
    31: 'after six weeks spent in hiding, he eventually managed to reach the ___ of continental Europe',
  };
  for (let n = 27; n <= 31; n++) {
    rows.push({ section: 'reading', part: 3, num: n, type: 'mcq_single', text: summary27_31[n], options: summaryBankOptions, answer: 'TBD' });
  }

  const yesNoTexts = {
    32: 'Charles chose Pepys for the task because he considered him to be trustworthy.',
    33: "Charles's personal recollection of the escape lacked sufficient detail.",
    34: 'Charles indicated to Pepys that he had planned his escape before the battle.',
    35: "The inclusion of Charles's account is a positive aspect of the book.",
  };
  for (let n = 32; n <= 35; n++) {
    rows.push({ section: 'reading', part: 3, num: n, type: 'mcq_single', text: yesNoTexts[n], options: { A: 'YES', B: 'NO', C: 'NOT GIVEN' }, answer: 'TBD' });
  }

  rows.push({ section: 'reading', part: 3, num: 36, type: 'mcq_single', text: "What is the reviewer's main purpose in the first paragraph?", options: { A: 'to describe what happened during the Battle of Worcester', B: "to give an account of the circumstances leading to Charles II's escape", C: "to provide details of the Parliamentarians' political views", D: "to compare Charles II's beliefs with those of his father" }, answer: 'TBD' });
  rows.push({ section: 'reading', part: 3, num: 37, type: 'mcq_single', text: 'Why does the reviewer include examples of the fugitives\' behaviour in the third paragraph?', options: { A: 'to explain how close Charles II came to losing his life', B: "to suggest that Charles II's supporters were badly prepared", C: 'to illustrate how the events of the six weeks are brought to life', D: 'to argue that certain aspects are not as well known as they should be' }, answer: 'TBD' });
  rows.push({ section: 'reading', part: 3, num: 38, type: 'mcq_single', text: 'What point does the reviewer make about Charles II in the fourth paragraph?', options: { A: 'He chose to celebrate what was essentially a defeat.', B: 'He misunderstood the motives of his opponents.', C: "He aimed to restore people's faith in the monarchy.", D: 'He was driven by a desire to be popular.' }, answer: 'TBD' });
  rows.push({ section: 'reading', part: 3, num: 39, type: 'mcq_single', text: 'What does the reviewer say about Charles Spencer in the fifth paragraph?', options: { A: 'His decision to write the book comes as a surprise.', B: 'He takes an unbiased approach to the subject matter.', C: 'His descriptions of events would be better if they included more detail.', D: 'He chooses language that is suitable for a twenty-first-century audience.' }, answer: 'TBD' });
  rows.push({ section: 'reading', part: 3, num: 40, type: 'mcq_single', text: "When the reviewer says the book 'doesn't quite hit the mark', she is making the point that", options: { A: 'it overlooks the impact of events on ordinary people.', B: 'it lacks an analysis of prevalent views on monarchy.', C: "it omits any references to the deceit practised by Charles II during his time in hiding.", D: "it fails to address whether Charles II's experiences had a lasting influence on him." }, answer: 'TBD' });

  for (const row of rows) {
    if (row.section === 'listening') {
      row.answer = listeningAnswers[row.num];
    } else if (row.section === 'reading') {
      row.answer = readingAnswers[row.num];
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const r of rows) {
      await client.query(
        `INSERT INTO questions
           (test_id, section, part_number, question_number, question_type, question_text, options_json, correct_answer)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          testId,
          r.section,
          r.part,
          r.num,
          r.type,
          r.text || null,
          r.options ? JSON.stringify(r.options) : null,
          r.answer,
        ]
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const listeningCount = rows.filter((r) => r.section === 'listening').length;
  const readingCount = rows.filter((r) => r.section === 'reading').length;
  console.log(`${rows.length} questions written (Listening: ${listeningCount}, Reading: ${readingCount}).`);
  console.log('Mock Test 1 Listening and Reading answer keys are ready: 80/80.');
}

seed()
  .then(() => {
    console.log('Seed completed.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
