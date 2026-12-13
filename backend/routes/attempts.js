const express = require('express');
const { pool, isProduction } = require('../db/database');
const { correctToBand, calculateOverallBand, calculateWritingBand, bandToCEFR } = require('../db/bandScore');
const { requireAdminAuth, requireSuperAdmin, hashAttemptToken, tokenMatches } = require('../middleware/auth');
const { isExamOpen } = require('../db/settings');
const { gradeWriting } = require('../db/writingGrader');
const { generateCertificatePdf } = require('../db/certificateGenerator');
const { createFailureLimiter } = require('../middleware/rateLimit');
const crypto = require('crypto');

const LISTENING_SECONDS = 35 * 60;
const SECTION_MAX_SECONDS = { listening: LISTENING_SECONDS, reading: 60 * 60, writing: 60 * 60 };
// Live sessions autosave every ~10 seconds. A gap longer than this means the browser
// was closed/offline, and by design the exam clock is paused during that time.
const LIVE_SESSION_GAP_SECONDS = 90;
// Small slack for timer drift and network jitter while a session is live.
const CLOCK_TOLERANCE = 0.9;
// Recovery-code guesses: only wrong codes count, so a whole exam room behind one IP is fine.
const recoveryLimiter = createFailureLimiter({ windowMs: 10 * 60 * 1000, maxFailures: 20 });

const router = express.Router();

function parseStoredJson(value, fallback = {}) {
  try {
    const parsed = JSON.parse(value || '');
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

async function generateResumeCode() {
  for (let attempt = 0; attempt < 30; attempt++) {
    const code = String(crypto.randomInt(100000, 1000000));
    const { rows } = await pool.query('SELECT id FROM attempts WHERE resume_code = $1', [code]);
    if (!rows[0]) return code;
  }
  throw new Error('Could not generate a unique resume code.');
}

async function getProgress(attemptId) {
  await pool.query('INSERT INTO attempt_progress (attempt_id) VALUES ($1) ON CONFLICT(attempt_id) DO NOTHING', [attemptId]);
  const { rows } = await pool.query('SELECT * FROM attempt_progress WHERE attempt_id = $1', [attemptId]);
  return rows[0];
}

function timestampToMs(value) {
  if (!value) return null;
  if (value instanceof Date) return value.getTime();
  const text = String(value).trim();
  // SQLite CURRENT_TIMESTAMP is UTC without a timezone marker: "YYYY-MM-DD HH:MM:SS".
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text) ? `${text.replace(' ', 'T')}Z` : text;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function formatProgress(progress) {
  return {
    current_section: progress.current_section,
    current_part: Number(progress.current_part) || 1,
    listening_answers: parseStoredJson(progress.listening_answers),
    reading_answers: parseStoredJson(progress.reading_answers),
    writing_task1_text: progress.writing_task1_text || '',
    writing_task2_text: progress.writing_task2_text || '',
    listening_time_left: Math.min(LISTENING_SECONDS, Number(progress.listening_time_left)),
    reading_time_left: Number(progress.reading_time_left),
    writing_time_left: Number(progress.writing_time_left),
    audio_position: Number(progress.audio_position) || 0,
    updated_at: progress.updated_at,
  };
}



async function issueAttemptAccessToken(attemptId) {
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('UPDATE attempts SET attempt_access_token_hash = $1 WHERE id = $2', [hashAttemptToken(token), attemptId]);
  return token;
}

async function requireAttemptAccess(req, res, next) {
  try {
    const attempt = await getAttempt(req.params.id);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
    const token = String(req.headers['x-attempt-token'] || '');
    if (!tokenMatches(token, attempt.attempt_access_token_hash)) {
      return res.status(401).json({ error: 'This test session is not authorized. Continue with your recovery code.' });
    }
    req.attempt = attempt;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not verify this test session.' });
  }
}

async function ensureCertificateToken(attempt) {
  if (attempt.certificate_token) return attempt.certificate_token;
  for (let tokenAttempt = 0; tokenAttempt < 10; tokenAttempt++) {
    const token = crypto.randomBytes(24).toString('hex');
    const { rows } = await pool.query('SELECT id FROM attempts WHERE certificate_token = $1', [token]);
    if (!rows[0]) {
      await pool.query('UPDATE attempts SET certificate_token = $1 WHERE id = $2', [token, attempt.id]);
      attempt.certificate_token = token;
      return token;
    }
  }
  throw new Error('Could not create a certificate verification token.');
}

async function getAttemptPhoto(attemptId) {
  const { rows } = await pool.query('SELECT mime, data FROM attempt_photos WHERE attempt_id = $1', [attemptId]);
  if (!rows[0]) return null;
  return { mime: rows[0].mime, buffer: Buffer.from(rows[0].data, 'base64') };
}

async function buildCertificate(attempt) {
  const certificateToken = await ensureCertificateToken(attempt);
  const photo = await getAttemptPhoto(attempt.id);
  const configuredPublicUrl = String(process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || '').trim();
  if (isProduction && !configuredPublicUrl) {
    throw new Error('PUBLIC_APP_URL (or FRONTEND_URL) must be configured before generating production certificates.');
  }
  const frontendUrl = (configuredPublicUrl || 'http://localhost:5173').replace(/\/$/, '');
  if (!/^https?:\/\//i.test(frontendUrl)) throw new Error('PUBLIC_APP_URL must start with http:// or https://.');
  return generateCertificatePdf({
    studentName: attempt.full_name,
    firstName: attempt.first_name,
    familyName: attempt.family_name,
    birthDate: attempt.birth_date,
    birthYear: attempt.birth_year,
    testTitle: attempt.test_title,
    testDate: new Date(attempt.finished_at || attempt.started_at).toLocaleDateString('en-GB', {
      year: 'numeric', month: '2-digit', day: '2-digit',
    }),
    listeningBand: attempt.listening_band,
    readingBand: attempt.reading_band,
    writingBand: attempt.writing_band,
    speakingBand: attempt.speaking_band,
    overallBand: attempt.overall_band,
    cefrLevel: bandToCEFR(attempt.overall_band),
    certificateId: `ALZ-${String(attempt.id).padStart(6, '0')}`,
    candidateId: attempt.candidate_id,
    photo: photo ? photo.buffer : null,
    sex: attempt.sex,
    school: attempt.school,
    className: attempt.class_name,
    reportNumber: `ALZTRF-${String(attempt.id).padStart(7, '0')}`,
    verificationUrl: `${frontendUrl}/verify/${certificateToken}`,
  });
}

// POST /api/attempts/start -> start a new attempt for a student
router.post('/start', async (req, res) => {
  const { first_name, family_name, full_name, birth_date, birth_year, phone, test_id } = req.body;
  const cleanSchool = String(req.body.school || '').trim().slice(0, 80);
  const cleanClass = String(req.body.class_name || '').trim().slice(0, 40);
  const cleanFirstName = String(first_name || '').trim();
  const cleanFamilyName = String(family_name || '').trim();
  const legacyFullName = String(full_name || '').trim();
  const displayName = cleanFirstName && cleanFamilyName
    ? `${cleanFirstName} ${cleanFamilyName}`
    : legacyFullName;

  if (!displayName || !test_id) {
    return res.status(400).json({ error: 'First name, family name and test selection are required.' });
  }
  if (!cleanSchool || !cleanClass) {
    return res.status(400).json({ error: 'Please enter your school and class.' });
  }

  try {
    if (!(await isExamOpen())) {
      return res.status(403).json({ error: 'Mock tests are closed right now. Please wait for the administrator to open them.', exam_closed: true });
    }
    const { rows: testRows } = await pool.query('SELECT * FROM tests WHERE id = $1 AND is_active = 1', [test_id]);
    if (!testRows[0]) {
      return res.status(404).json({ error: 'Test not found.' });
    }

    // birth_date is stored as 'YYYY-MM-DD'; birth_year is derived from it for backward compatibility
    const derivedYear = birth_date ? Number(String(birth_date).slice(0, 4)) : (birth_year || null);

    const { rows: studentRows } = await pool.query(
      `INSERT INTO students (full_name, first_name, family_name, birth_date, birth_year, phone)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [displayName, cleanFirstName || null, cleanFamilyName || null, birth_date || null, derivedYear, phone || null]
    );
    const studentId = studentRows[0].id;

    const resumeCode = await generateResumeCode();
    const { rows: attemptRows } = await pool.query(
      'INSERT INTO attempts (student_id, test_id, status, resume_code, school, class_name) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [studentId, test_id, 'in_progress', resumeCode, cleanSchool, cleanClass]
    );
    await getProgress(attemptRows[0].id);
    const accessToken = await issueAttemptAccessToken(attemptRows[0].id);

    res.json({ attempt_id: attemptRows[0].id, student_id: studentId, resume_code: resumeCode, access_token: accessToken });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not start the attempt.' });
  }
});

// POST /api/attempts/resume -> recover an attempt with the six-digit code.
router.post('/resume', async (req, res) => {
  if (recoveryLimiter.isBlocked(req)) return res.status(429).json({ error: 'Too many recovery attempts. Please wait a few minutes and try again.' });
  const code = String(req.body.code || '').replace(/\D/g, '').slice(0, 6);
  if (code.length !== 6) return res.status(400).json({ error: 'Enter the complete 6-digit code.' });

  try {
    const { rows } = await pool.query(
      `SELECT a.id AS attempt_id, a.test_id, a.status, a.resume_code,
              s.full_name, s.birth_date, t.title AS test_title, t.test_number
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.resume_code = $1`,
      [code]
    );
    const attempt = rows[0];
    if (!attempt) {
      recoveryLimiter.recordFailure(req);
      return res.status(404).json({ error: 'This recovery code was not found.' });
    }
    const progress = await getProgress(attempt.attempt_id);
    const accessToken = await issueAttemptAccessToken(attempt.attempt_id);
    res.json({ ...attempt, access_token: accessToken, progress: formatProgress(progress) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not restore this mock test.' });
  }
});

// GET/PATCH progress keeps unfinished answers and clocks paused while the browser is closed.
router.get('/:id/progress', requireAttemptAccess, async (req, res) => {
  try {
    const attempt = req.attempt;
    const progress = await getProgress(attempt.id);
    res.json({
      attempt_id: attempt.id,
      test_id: attempt.test_id,
      status: attempt.status,
      progress: formatProgress(progress),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load saved progress.' });
  }
});

router.patch('/:id/progress', requireAttemptAccess, async (req, res) => {
  try {
    const attempt = req.attempt;
    if (attempt.status === 'completed') return res.json({ success: true, completed: true });

    const current = await getProgress(attempt.id);
    const sectionOrder = { listening: 1, reading: 2, writing: 3, completed: 4 };
    const requestedSection = ['listening', 'reading', 'writing'].includes(req.body.current_section)
      ? req.body.current_section
      : current.current_section;
    // Autosave so'rovlari bir vaqtda yo'lga chiqishi mumkin. Kechikib kelgan
    // eski bo'lim so'rovi testni Writingdan Readingga (yoki Readingdan
    // Listeningga) qaytarishiga hech qachon ruxsat bermaymiz.
    const movingBackward = (sectionOrder[requestedSection] || 0) < (sectionOrder[current.current_section] || 0);
    const section = movingBackward ? current.current_section : requestedSection;
    const maxPart = section === 'reading' ? 3 : section === 'writing' ? 2 : 4;
    const requestedPart = Number(req.body.current_part);
    const part = movingBackward
      ? current.current_part
      : Number.isFinite(requestedPart)
      ? Math.max(1, Math.min(maxPart, Math.floor(requestedPart)))
      : current.current_part;
    const audioPosition = Number(req.body.audio_position);
    const storedAudioPosition = Number(current.audio_position) || 0;

    // Server-side clock. A client can only ever move a clock DOWN (never reset it upward),
    // and while the session is live the active section's clock must fall at least roughly
    // as fast as real time, so stopping the timer in the browser does not buy extra time.
    const lastSavedMs = timestampToMs(current.updated_at);
    const elapsedSeconds = lastSavedMs == null ? null : (Date.now() - lastSavedMs) / 1000;
    const sessionIsLive = elapsedSeconds != null && elapsedSeconds >= 0 && elapsedSeconds <= LIVE_SESSION_GAP_SECONDS;
    // Listening's clock only runs once the audio is playing, so use audio movement as the signal.
    const listeningClockRunning = Number.isFinite(audioPosition) && audioPosition > storedAudioPosition + 1;
    const clampTime = (sectionName, value) => {
      const stored = Number(current[`${sectionName}_time_left`]);
      const storedTime = Number.isFinite(stored) ? Math.min(stored, SECTION_MAX_SECONDS[sectionName]) : SECTION_MAX_SECONDS[sectionName];
      const requested = Number(value);
      let next = Number.isFinite(requested) ? Math.min(storedTime, Math.floor(requested)) : storedTime;
      // Only enforce when the previous save was in the same section, so time spent on the
      // transition screen between sections is never charged to the next section.
      const clockRunning = sectionName === section
        && current.current_section === section
        && (sectionName !== 'listening' || listeningClockRunning);
      if (clockRunning && sessionIsLive) {
        next = Math.min(next, Math.ceil(storedTime - elapsedSeconds * CLOCK_TOLERANCE));
      }
      return Math.max(0, next);
    };
    const nextTimes = {
      listening: clampTime('listening', req.body.listening_time_left),
      reading: clampTime('reading', req.body.reading_time_left),
      writing: clampTime('writing', req.body.writing_time_left),
    };

    await pool.query(
      `UPDATE attempt_progress SET
         current_section = $1,
         current_part = $2,
         listening_answers = $3,
         reading_answers = $4,
         writing_task1_text = $5,
         writing_task2_text = $6,
         listening_time_left = $7,
         reading_time_left = $8,
         writing_time_left = $9,
         audio_position = $10,
         updated_at = NOW()
       WHERE attempt_id = $11`,
      [
        section,
        part,
        req.body.listening_answers !== undefined ? JSON.stringify(req.body.listening_answers || {}) : current.listening_answers,
        req.body.reading_answers !== undefined ? JSON.stringify(req.body.reading_answers || {}) : current.reading_answers,
        req.body.writing_task1_text !== undefined ? String(req.body.writing_task1_text || '') : current.writing_task1_text,
        req.body.writing_task2_text !== undefined ? String(req.body.writing_task2_text || '') : current.writing_task2_text,
        nextTimes.listening,
        nextTimes.reading,
        nextTimes.writing,
        Number.isFinite(audioPosition) ? Math.max(0, audioPosition) : current.audio_position,
        attempt.id,
      ]
    );

    res.json({
      success: true,
      updated_at: new Date().toISOString(),
      listening_time_left: nextTimes.listening,
      reading_time_left: nextTimes.reading,
      writing_time_left: nextTimes.writing,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save progress.' });
  }
});

// Helper: grades a given section (listening/reading) and returns the correct count.
// Multi-select pairs are handled as a group so choosing the same correct option twice cannot earn two marks.
async function gradeSection(attemptId, testId, section, answers) {
  const { rows: questions } = await pool.query(
    'SELECT * FROM questions WHERE test_id = $1 AND section = $2 ORDER BY question_number',
    [testId, section]
  );

  const records = questions.map((q) => ({
    q,
    studentAns: answers[q.question_number] ?? answers[String(q.question_number)] ?? null,
    isCorrect: 0,
  }));

  // Case-insensitive, and repeated/odd whitespace ("  car   park ") does not cost a mark.
  const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

  // Normal single-answer questions.
  for (const record of records.filter((item) => item.q.question_type !== 'mcq_multi')) {
    const { q, studentAns } = record;
    if (studentAns == null || !q.correct_answer || String(q.correct_answer).toUpperCase() === 'TBD') continue;
    const normalizedStudent = normalize(studentAns);
    // Keys are either plain text ("blue", "15") or a JSON list of accepted variants.
    // A plain number like "15" is also valid JSON, so only treat it as a list when it parses to one.
    let acceptedAnswers;
    try {
      const parsed = JSON.parse(q.correct_answer);
      acceptedAnswers = Array.isArray(parsed) ? parsed : [q.correct_answer];
    } catch {
      acceptedAnswers = [q.correct_answer];
    }
    record.isCorrect = acceptedAnswers.some((value) => normalize(value) === normalizedStudent) ? 1 : 0;
  }

  // Group consecutive multi-select questions by the shared answer set. Some mocks label them
  // "(1 of 2)", while others use "first answer / second answer", so text alone is not reliable.
  const multiGroups = [];
  let currentMultiGroup = [];
  let currentAnswerKey = null;
  let currentMaxSize = 1;
  let lastMultiNumber = null;
  for (const record of records.filter((item) => item.q.question_type === 'mcq_multi')) {
    let expectedSize = 1;
    try {
      const parsed = JSON.parse(record.q.correct_answer || '[]');
      if (Array.isArray(parsed) && parsed.length) expectedSize = parsed.length;
    } catch {}
    const sameRun = currentMultiGroup.length > 0 && currentAnswerKey === record.q.correct_answer && currentMultiGroup.length < currentMaxSize && Number(record.q.question_number) === Number(lastMultiNumber) + 1;
    if (!sameRun) {
      if (currentMultiGroup.length) multiGroups.push(currentMultiGroup);
      currentMultiGroup = [];
      currentAnswerKey = record.q.correct_answer;
      currentMaxSize = expectedSize;
    }
    currentMultiGroup.push(record);
    lastMultiNumber = Number(record.q.question_number);
  }
  if (currentMultiGroup.length) multiGroups.push(currentMultiGroup);

  for (const group of multiGroups) {
    let accepted = [];
    try {
      const parsed = JSON.parse(group[0].q.correct_answer || '[]');
      accepted = Array.isArray(parsed) ? parsed.map(normalize) : [normalize(parsed)];
    } catch {
      accepted = [normalize(group[0].q.correct_answer)];
    }
    const used = new Set();
    group.sort((a, b) => Number(a.q.question_number) - Number(b.q.question_number));
    group.forEach((record, index) => {
      const raw = record.studentAns;
      const selected = Array.isArray(raw) ? raw[index] ?? raw[0] : raw;
      const value = normalize(selected);
      if (value && accepted.includes(value) && !used.has(value)) {
        record.isCorrect = 1;
        used.add(value);
      }
    });
  }

  const correctCount = records.reduce((total, record) => total + (record.isCorrect ? 1 : 0), 0);
  if (records.length) {
    const params = [];
    const values = records.map(({ q, studentAns, isCorrect }, index) => {
      params.push(attemptId, q.id, typeof studentAns === 'object' ? JSON.stringify(studentAns) : (studentAns ?? ''), isCorrect);
      const start = index * 4 + 1;
      return `($${start}, $${start + 1}, $${start + 2}, $${start + 3})`;
    }).join(', ');
    await pool.query(
      `INSERT INTO attempt_answers (attempt_id, question_id, student_answer, is_correct)
       VALUES ${values}
       ON CONFLICT(attempt_id, question_id) DO UPDATE SET
         student_answer = excluded.student_answer, is_correct = excluded.is_correct`,
      params
    );
  }

  return { correctCount, total: questions.length };
}

// Recomputes and saves the overall band from whichever of L/R/W/S are currently known
async function refreshOverallBand(attempt) {
  const overallBand = calculateOverallBand({
    listeningBand: attempt.listening_band,
    readingBand: attempt.reading_band,
    writingBand: attempt.writing_band,
    speakingBand: attempt.speaking_band,
  });
  await pool.query('UPDATE attempts SET overall_band = $1, band_score = $2 WHERE id = $3', [
    overallBand, overallBand, attempt.id,
  ]);
  return overallBand;
}

// ============ Writing AI grading queue ============
// The student never waits for OpenAI: submit-writing saves the essays and returns at once,
// grading runs right after in the background, and a worker retries failures every minute.
const WRITING_MAX_TRIES = 5;
const gradingInFlight = new Set();

async function runWritingGrading(attemptId, { manual = false } = {}) {
  const id = Number(attemptId);
  if (gradingInFlight.has(id)) return { busy: true };
  gradingInFlight.add(id);
  try {
    const attempt = await getAttempt(id);
    if (!attempt) return { error: 'Attempt not found.' };
    await pool.query(
      "UPDATE attempts SET writing_grading_status = 'grading', writing_grading_tries = COALESCE(writing_grading_tries, 0) + 1 WHERE id = $1",
      [id]
    );
    try {
      const grading = await gradeWriting(attempt.writing_task1_text || '', attempt.writing_task2_text || '', attempt.test_number);
      await pool.query(
        `UPDATE attempts
         SET writing_task1_band = $1, writing_task2_band = $2, writing_band = $3, writing_feedback = $4,
             writing_graded_at = NOW(), writing_grading_status = 'graded', writing_grading_error = NULL
         WHERE id = $5`,
        [grading.task1_band, grading.task2_band, grading.writing_band, grading.feedback, id]
      );
      const updated = await getAttempt(id);
      const overallBand = await refreshOverallBand(updated);
      console.log(`Writing graded by AI for attempt ${id}: ${grading.writing_band}`);
      return { ...grading, overall_band: overallBand };
    } catch (err) {
      const message = String(err.message || err).slice(0, 500);
      // No key: keep it queued without using up tries, it is graded as soon as a key is added.
      const status = err.code === 'NO_API_KEY' ? 'pending' : 'failed';
      await pool.query(
        `UPDATE attempts SET writing_grading_status = $1, writing_grading_error = $2,
           writing_grading_tries = CASE WHEN $1 = 'pending' THEN 0 ELSE writing_grading_tries END
         WHERE id = $3`,
        [status, message, id]
      );
      console.error(`Writing grading failed for attempt ${id}${manual ? ' (manual)' : ''}:`, message);
      return { error: message };
    }
  } finally {
    gradingInFlight.delete(id);
  }
}

let writingWorkerStarted = false;
function startWritingWorker() {
  if (writingWorkerStarted) return;
  writingWorkerStarted = true;
  const tick = async () => {
    if (!process.env.OPENAI_API_KEY) return;
    try {
      const { rows } = await pool.query(
        `SELECT id FROM attempts
         WHERE status = 'completed' AND writing_band IS NULL
           AND writing_grading_status IN ('pending', 'failed')
           AND COALESCE(writing_grading_tries, 0) < $1
         ORDER BY finished_at ASC LIMIT 10`,
        [WRITING_MAX_TRIES]
      );
      for (const row of rows) await runWritingGrading(row.id);
    } catch (err) {
      console.error('Writing grading worker error:', err.message);
    }
  };
  setTimeout(tick, 5000).unref();
  setInterval(tick, 60 * 1000).unref();
}

async function getAttempt(id) {
  const { rows } = await pool.query(`SELECT a.*, t.test_number, t.title AS test_title FROM attempts a JOIN tests t ON a.test_id = t.id WHERE a.id = $1`, [id]);
  return rows[0];
}

// POST /api/attempts/:id/submit -> submit answers for one section (listening or reading)
// body: { section: 'listening' | 'reading', answers: { "1": "value", "15-16": ["A","C"], ... } }
router.post('/:id/submit', requireAttemptAccess, async (req, res) => {
  const { id } = req.params;
  const { answers, section } = req.body;
  const sec = section === 'reading' ? 'reading' : 'listening';

  try {
    const attempt = req.attempt;
    if (attempt.status === 'completed') {
      return res.status(400).json({ error: 'This attempt has already been completed.' });
    }

    const progress = await getProgress(attempt.id);
    const sectionOrder = { listening: 1, reading: 2, writing: 3, completed: 4 };
    const currentStep = sectionOrder[progress.current_section] || 1;
    if (sectionOrder[sec] > currentStep) {
      return res.status(409).json({ error: `Finish the ${progress.current_section} section first.` });
    }
    if (sectionOrder[sec] < currentStep) {
      // Already submitted (e.g. the browser retried after a lost response): return the stored
      // result instead of re-grading, so a section can never be answered twice.
      const scoreColumn = sec === 'listening' ? attempt.listening_score : attempt.reading_score;
      const bandColumn = sec === 'listening' ? attempt.listening_band : attempt.reading_band;
      return res.json(forStudent({
        attempt_id: attempt.id,
        section: sec,
        total_score: scoreColumn,
        total_questions: 40,
        band_score: bandColumn,
        already_submitted: true,
      }));
    }

    const { correctCount, total } = await gradeSection(attempt.id, attempt.test_id, sec, answers || {});
    const band = correctToBand(correctCount);

    if (sec === 'listening') {
      await pool.query('UPDATE attempts SET listening_score = $1, listening_band = $2 WHERE id = $3', [
        correctCount,
        band,
        attempt.id,
      ]);
      await pool.query("UPDATE attempt_progress SET current_section = 'reading', current_part = 1, updated_at = NOW() WHERE attempt_id = $1", [attempt.id]);

      return res.json(forStudent({
        attempt_id: attempt.id,
        section: 'listening',
        total_score: correctCount,
        total_questions: total,
        band_score: band,
      }));
    }

    // Reading is the last auto-graded section -> compute a running total (writing added later)
    const updated = await getAttempt(attempt.id);
    const listeningScore = updated.listening_score || 0;
    const listeningTotal = 40;
    const overallCorrect = listeningScore + correctCount;
    const overallTotal = listeningTotal + total;

    await pool.query(
      `UPDATE attempts
       SET reading_score = $1, reading_band = $2, total_score = $3, total_questions = $4
       WHERE id = $5`,
      [correctCount, band, overallCorrect, overallTotal, attempt.id]
    );
    await pool.query("UPDATE attempt_progress SET current_section = 'writing', current_part = 1, updated_at = NOW() WHERE attempt_id = $1", [attempt.id]);

    res.json(forStudent({
      attempt_id: attempt.id,
      section: 'reading',
      total_score: correctCount,
      total_questions: total,
      band_score: band,
      listening_score: listeningScore,
      listening_band: updated.listening_band,
      overall_score: overallCorrect,
      overall_total: overallTotal,
    }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not submit your answers.' });
  }
});

// Candidates do not see scores while taking or finishing the test. Scores reach them only
// through the certificate the admin releases. Set SHOW_SCORES_TO_STUDENTS=true to show them again.
const SHOW_SCORES_TO_STUDENTS = process.env.SHOW_SCORES_TO_STUDENTS === 'true';
const SCORE_FIELDS = [
  'total_score', 'total_questions', 'band_score', 'overall_score', 'overall_total',
  'listening_score', 'listening_band', 'reading_score', 'reading_band',
  'writing_band', 'writing_task1_band', 'writing_task2_band', 'writing_feedback',
  'writing_grading_error', 'speaking_band', 'overall_band',
];
function forStudent(payload, { released = false } = {}) {
  if (SHOW_SCORES_TO_STUDENTS || released) return payload;
  const copy = { ...payload, scores_hidden: true };
  for (const field of SCORE_FIELDS) delete copy[field];
  return copy;
}

function writingResultPayload(attempt) {
  return {
    attempt_id: attempt.id,
    listening_score: attempt.listening_score,
    listening_band: attempt.listening_band,
    reading_score: attempt.reading_score,
    reading_band: attempt.reading_band,
    writing_band: attempt.writing_band,
    writing_task1_band: attempt.writing_task1_band,
    writing_task2_band: attempt.writing_task2_band,
    writing_feedback: attempt.writing_feedback ? parseStoredJson(attempt.writing_feedback, null) : null,
    overall_band: attempt.overall_band,
  };
}

// POST /api/attempts/:id/submit-writing -> save Task 1 / Task 2 texts, then grade with AI.
// The student gets no scores here (see forStudent); the admin releases the certificate later.
router.post('/:id/submit-writing', requireAttemptAccess, async (req, res) => {
  const { id } = req.params;
  const { task1_text, task2_text } = req.body;

  try {
    const attempt = req.attempt;

    if (attempt.status === 'completed') {
      // Retried or repeated submit: never overwrite the essays or pay for AI grading again.
      return res.json(forStudent({ ...writingResultPayload(attempt), writing_submitted: true, already_submitted: true }));
    }
    const progress = await getProgress(attempt.id);
    if (progress.current_section !== 'writing') {
      return res.status(409).json({ error: `Finish the ${progress.current_section} section first.` });
    }

    // Mark completed atomically; if two submits race, only the first one continues.
    const marked = await pool.query(
      `UPDATE attempts
       SET writing_task1_text = $1, writing_task2_text = $2, finished_at = NOW(), status = 'completed'
       WHERE id = $3 AND status != 'completed'`,
      [task1_text || '', task2_text || '', attempt.id]
    );
    if (!marked.rowCount) {
      const latest = await getAttempt(attempt.id);
      return res.json(forStudent({ ...writingResultPayload(latest), writing_submitted: true, already_submitted: true }));
    }
    await pool.query("UPDATE attempt_progress SET current_section = 'completed', updated_at = NOW() WHERE attempt_id = $1", [attempt.id]);

    // Queue AI grading and answer the student at once; the admin sees the band and feedback
    // a few seconds later. Failures are retried by the background worker.
    await pool.query(
      "UPDATE attempts SET writing_grading_status = 'pending', writing_grading_error = NULL, writing_grading_tries = 0 WHERE id = $1",
      [attempt.id]
    );
    setImmediate(() => { runWritingGrading(attempt.id).catch((err) => console.error(err)); });

    const updated = await getAttempt(id);
    res.json(forStudent({
      ...writingResultPayload(updated),
      writing_submitted: true,
      writing_grading_status: 'pending',
    }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not submit your Writing answers.' });
  }
});

// POST /api/attempts/:id/grade-writing -> (re-)grade Writing with AI, e.g. if it failed at submit time
// Admin-protected: retrying AI grading is an administrative action
router.post('/:id/grade-writing', requireSuperAdmin, async (req, res) => {
  try {
    const attempt = await getAttempt(req.params.id);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
    const result = await runWritingGrading(attempt.id, { manual: true });
    if (result.busy) return res.status(409).json({ error: 'AI is already grading this Writing. Refresh in a few seconds.' });
    if (result.error) return res.status(502).json({ error: result.error });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to grade writing.' });
  }
});

// PATCH /api/attempts/:id/speaking -> admin manually enters the Speaking band (0-9, 0.5 steps)
// PATCH /api/attempts/:id/writing-band -> teacher sets or corrects the Writing Task 1 / Task 2 bands by hand
router.patch('/:id/writing-band', requireSuperAdmin, async (req, res) => {
  const isHalfBand = (value) => !isNaN(value) && value >= 0 && value <= 9 && Math.abs(value * 2 - Math.round(value * 2)) < 1e-9;
  const task1 = Number(req.body.task1_band);
  const task2 = Number(req.body.task2_band);
  if (!isHalfBand(task1) || !isHalfBand(task2)) {
    return res.status(400).json({ error: 'Task bands must be between 0 and 9 in 0.5 steps.' });
  }
  try {
    const attempt = await getAttempt(req.params.id);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
    const writingBand = calculateWritingBand(task1, task2);
    await pool.query(
      `UPDATE attempts SET writing_task1_band = $1, writing_task2_band = $2, writing_band = $3,
         writing_graded_at = NOW(), certificate_released = 0, writing_grading_status = 'manual', writing_grading_error = NULL
       WHERE id = $4`,
      [task1, task2, writingBand, attempt.id]
    );
    const updated = await getAttempt(attempt.id);
    const overallBand = await refreshOverallBand(updated);
    res.json({ success: true, writing_task1_band: task1, writing_task2_band: task2, writing_band: writingBand, overall_band: overallBand });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save the Writing band.' });
  }
});

router.patch('/:id/speaking', requireSuperAdmin, async (req, res) => {
  const { id } = req.params;
  const { speaking_band } = req.body;

  const band = Number(speaking_band);
  if (isNaN(band) || band < 0 || band > 9 || Math.abs(band * 2 - Math.round(band * 2)) > 1e-9) {
    return res.status(400).json({ error: 'Speaking band must be between 0 and 9 in 0.5 steps.' });
  }

  try {
    const attempt = await getAttempt(id);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found.' });
    }

    await pool.query('UPDATE attempts SET speaking_band = $1, speaking_graded_at = NOW(), certificate_released = 0 WHERE id = $2', [
      band,
      attempt.id,
    ]);

    const updated = await getAttempt(id);
    const overallBand = await refreshOverallBand(updated);

    res.json({ success: true, speaking_band: band, overall_band: overallBand });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save the Speaking band.' });
  }
});

// PATCH /api/attempts/:id/candidate-details -> admin fills the two TRF-only fields.
router.patch('/:id/candidate-details', requireSuperAdmin, async (req, res) => {
  const { id } = req.params;
  const candidateId = String(req.body.candidate_id || '').trim().toUpperCase();
  const sex = String(req.body.sex || '').trim().toUpperCase();
  const school = String(req.body.school || '').trim().slice(0, 80);
  const className = String(req.body.class_name || '').trim().slice(0, 40);

  if (!candidateId) {
    return res.status(400).json({ error: 'Candidate ID is required.' });
  }
  if (!['M', 'F'].includes(sex)) {
    return res.status(400).json({ error: 'Sex must be M or F.' });
  }

  try {
    const attempt = await getAttempt(id);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });

    await pool.query('UPDATE attempts SET candidate_id = $1, sex = $2, school = $3, class_name = $4, certificate_released = 0 WHERE id = $5', [candidateId, sex, school || null, className || null, id]);
    res.json({ success: true, candidate_id: candidateId, sex, school, class_name: className });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save candidate details.' });
  }
});

// PATCH /api/attempts/:id/release-certificate -> admin marks the certificate as ready/released
router.patch('/:id/release-certificate', requireSuperAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const attempt = await getAttempt(id);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found.' });
    }
    if (attempt.status !== 'completed') {
      return res.status(400).json({ error: 'The mock test is not completed yet.' });
    }
    if ([attempt.listening_band, attempt.reading_band, attempt.writing_band, attempt.speaking_band].some((value) => value == null)) {
      return res.status(400).json({ error: 'Listening, Reading, Writing and Speaking bands must all be available before release.' });
    }
    if (attempt.overall_band == null) {
      return res.status(400).json({ error: 'Overall band is not ready yet.' });
    }
    if (!attempt.candidate_id || !attempt.sex) {
      return res.status(400).json({ error: 'Save the Candidate ID and Sex before releasing the certificate.' });
    }
    const certificateToken = await ensureCertificateToken(attempt);
    // Generate once before release so a bad PUBLIC_APP_URL/PDF configuration cannot mark a broken certificate as ready.
    await buildCertificate({ ...attempt, certificate_token: certificateToken });
    await pool.query('UPDATE attempts SET certificate_released = 1 WHERE id = $1', [id]);
    res.json({ success: true, certificate_token: certificateToken });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not release the certificate.' });
  }
});

// Public QR verification. The opaque token reveals only a released certificate.
router.get('/verify/:token', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.full_name, s.first_name, s.family_name, s.birth_date, t.title AS test_title
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.certificate_token = $1`,
      [req.params.token]
    );
    const attempt = rows[0];
    if (!attempt || Number(attempt.certificate_released) !== 1) {
      return res.status(404).json({ error: 'This certificate is not valid or has not been released.' });
    }
    res.json({
      verified: true,
      candidate: attempt.full_name,
      candidate_id: attempt.candidate_id,
      test_title: attempt.test_title,
      test_date: attempt.finished_at || attempt.started_at,
      listening_band: attempt.listening_band,
      reading_band: attempt.reading_band,
      writing_band: attempt.writing_band,
      speaking_band: attempt.speaking_band,
      overall_band: attempt.overall_band,
      report_number: `ALZTRF-${String(attempt.id).padStart(7, '0')}`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not verify this certificate.' });
  }
});

router.get('/verify/:token/pdf', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.full_name, s.first_name, s.family_name, s.birth_year, s.birth_date, t.title AS test_title
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.certificate_token = $1`,
      [req.params.token]
    );
    const attempt = rows[0];
    if (!attempt || Number(attempt.certificate_released) !== 1) {
      return res.status(404).json({ error: 'This certificate is not valid or has not been released.' });
    }
    const pdfBuffer = await buildCertificate(attempt);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="AL-AZIZ-Verified-TRF-${attempt.id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not open the verified certificate PDF.' });
  }
});

// GET /api/attempts/:id/result?code=123456 -> result and certificate readiness for the student.
router.get('/:id/result', async (req, res) => {
  if (recoveryLimiter.isBlocked(req)) return res.status(429).json({ error: 'Too many recovery checks. Please wait a few minutes.' });
  const code = String(req.query.code || '').replace(/\D/g, '').slice(0, 6);
  if (code.length !== 6) return res.status(400).json({ error: 'Enter the complete 6-digit recovery code.' });

  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.full_name, s.first_name, s.family_name, t.title AS test_title
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.id = $1 AND a.resume_code = $2`,
      [req.params.id, code]
    );
    const attempt = rows[0];
    if (!attempt) {
      recoveryLimiter.recordFailure(req);
      return res.status(404).json({ error: 'Result not found for this recovery code.' });
    }
    if (attempt.status !== 'completed') return res.status(409).json({ error: 'This mock test is not completed yet.' });

    const released = Number(attempt.certificate_released) === 1;
    res.json(forStudent({
      attempt_id: attempt.id,
      full_name: attempt.full_name,
      listening_score: attempt.listening_score,
      listening_band: attempt.listening_band,
      reading_score: attempt.reading_score,
      reading_band: attempt.reading_band,
      writing_band: attempt.writing_band,
      writing_task1_band: attempt.writing_task1_band,
      writing_task2_band: attempt.writing_task2_band,
      writing_feedback: attempt.writing_feedback ? JSON.parse(attempt.writing_feedback) : null,
      speaking_band: attempt.speaking_band,
      overall_band: attempt.overall_band,
      candidate_id: attempt.candidate_id,
      sex: attempt.sex,
      certificate_released: Number(attempt.certificate_released) === 1,
      certificate_ready: Number(attempt.certificate_released) === 1 && [attempt.listening_band, attempt.reading_band, attempt.writing_band, attempt.speaking_band, attempt.overall_band].every((value) => value != null) && Boolean(attempt.candidate_id && attempt.sex),
    }, { released }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load the result.' });
  }
});

// GET /api/attempts/:id/certificate/student?code=123456 -> released PDF for that student only.
router.get('/:id/certificate/student', async (req, res) => {
  if (recoveryLimiter.isBlocked(req)) return res.status(429).json({ error: 'Too many certificate checks. Please wait a few minutes.' });
  const code = String(req.query.code || '').replace(/\D/g, '').slice(0, 6);
  if (code.length !== 6) return res.status(400).json({ error: 'Enter the complete 6-digit recovery code.' });

  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.full_name, s.first_name, s.family_name, s.birth_year, s.birth_date, t.title AS test_title
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.id = $1 AND a.resume_code = $2`,
      [req.params.id, code]
    );
    const attempt = rows[0];
    if (!attempt) {
      recoveryLimiter.recordFailure(req);
      return res.status(404).json({ error: 'Certificate not found for this recovery code.' });
    }
    if (Number(attempt.certificate_released) !== 1) {
      return res.status(403).json({ error: 'The administrator has not released this certificate yet.' });
    }
    if (!attempt.candidate_id || !attempt.sex || [attempt.listening_band, attempt.reading_band, attempt.writing_band, attempt.speaking_band, attempt.overall_band].some((value) => value == null)) {
      return res.status(409).json({ error: 'The certificate details or band scores are not complete yet.' });
    }

    const pdfBuffer = await buildCertificate(attempt);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="AL-AZIZ-TRF-${attempt.id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate the certificate PDF.' });
  }
});

// GET /api/attempts/:id/certificate -> download the PDF certificate (ADMIN ONLY).
// Students never receive this directly - certificates are handed out by an administrator
// once Speaking has been graded.
router.get('/:id/certificate', requireAdminAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.full_name, s.first_name, s.family_name, s.birth_year, s.birth_date, t.title AS test_title
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.id = $1`,
      [id]
    );
    const attempt = rows[0];

    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found.' });
    }
    if (attempt.status !== 'completed') {
      return res.status(400).json({ error: 'This attempt is not completed yet.' });
    }
    if (!attempt.candidate_id || !attempt.sex) {
      return res.status(400).json({ error: 'Save the Candidate ID and Sex before generating the certificate.' });
    }
    if ([attempt.listening_band, attempt.reading_band, attempt.writing_band, attempt.speaking_band, attempt.overall_band].some((value) => value == null)) {
      return res.status(400).json({ error: 'All four skill bands and the Overall band are required before generating the certificate.' });
    }

    const pdfBuffer = await buildCertificate(attempt);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="IELTS-Mock-Certificate-${attempt.id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate the certificate PDF.' });
  }
});

// GET /api/attempts/stats/overview (admin-protected) -> aggregate stats: totals, monthly breakdown,
// and per-question wrong-answer counts across all attempts
router.get('/stats/overview', requireAdminAuth, async (req, res) => {
  try {
    const { rows: totalRows } = await pool.query('SELECT COUNT(*) AS c FROM attempts');
    const totalAttempts = Number(totalRows[0].c);

    const { rows: completedRows } = await pool.query(
      "SELECT COUNT(*) AS c FROM attempts WHERE status = 'completed'"
    );
    const completedAttempts = Number(completedRows[0].c);

    // Monthly breakdown: how many attempts were started in each calendar month
    const { rows: monthlyRows } = await pool.query(`
      SELECT to_char(started_at, 'YYYY-MM') AS month, COUNT(*) AS count
      FROM attempts
      GROUP BY month
      ORDER BY month ASC
    `);

    // Per-question wrong-answer counts, grouped by test/section/question number
    const { rows: questionStatsRows } = await pool.query(`
      SELECT
        q.test_id,
        q.section,
        q.question_number,
        q.question_text,
        COUNT(*) AS total_answered,
        SUM(CASE WHEN aa.is_correct = 0 THEN 1 ELSE 0 END) AS wrong_count
      FROM attempt_answers aa
      JOIN questions q ON aa.question_id = q.id
      GROUP BY q.test_id, q.section, q.question_number, q.question_text
      ORDER BY q.section, q.question_number
    `);

    // Full student list: who took the test, when, and their overall band
    const { rows: studentRows } = await pool.query(`
      SELECT
        a.id AS attempt_id,
        s.full_name,
        s.first_name,
        s.family_name,
        s.birth_date,
        s.birth_year,
        t.test_number,
        a.overall_band,
        a.listening_band,
        a.reading_band,
        a.writing_band,
        a.speaking_band,
        a.status,
        a.started_at,
        a.finished_at
      FROM attempts a
      JOIN students s ON a.student_id = s.id
      JOIN tests t ON a.test_id = t.id
      ORDER BY a.started_at DESC
    `);

    res.json({
      total_attempts: totalAttempts,
      completed_attempts: completedAttempts,
      monthly: monthlyRows.map((m) => ({ month: m.month, count: Number(m.count) })),
      question_stats: questionStatsRows.map((q) => ({
        ...q,
        total_answered: Number(q.total_answered),
        wrong_count: Number(q.wrong_count),
      })),
      students: studentRows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load statistics.' });
  }
});

// ============ ADMIN: view all results ============
// GET /api/attempts (admin-protected) -> list of all attempts
router.get('/', requireAdminAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        a.id AS attempt_id,
        s.full_name,
        s.birth_year,
        s.birth_date,
        s.phone,
        t.title AS test_title,
        t.test_number,
        a.listening_score,
        a.listening_band,
        a.reading_score,
        a.reading_band,
        a.writing_band,
        a.speaking_band,
        a.overall_band,
        a.total_score,
        a.total_questions,
        a.band_score,
        a.certificate_released,
        a.candidate_id,
        a.sex,
        a.resume_code,
        CASE WHEN (a.writing_task1_text IS NOT NULL AND a.writing_task1_text != '') OR (a.writing_task2_text IS NOT NULL AND a.writing_task2_text != '') THEN 1 ELSE 0 END AS has_writing,
        a.status,
        a.started_at,
        a.finished_at,
        a.writing_grading_status,
        a.writing_grading_error,
        CASE WHEN ph.attempt_id IS NULL THEN 0 ELSE 1 END AS has_photo,
        p.current_section,
        p.updated_at AS last_activity_at
      FROM attempts a
      JOIN students s ON a.student_id = s.id
      JOIN tests t ON a.test_id = t.id
      LEFT JOIN attempt_progress p ON p.attempt_id = a.id
      LEFT JOIN attempt_photos ph ON ph.attempt_id = a.id
      ORDER BY a.started_at DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load results.' });
  }
});

// GET /api/attempts/:id (admin-protected) -> full detail for one attempt, including every answer
// ============ Candidate photo for the certificate ============
const PHOTO_MAX_BYTES = 1.5 * 1024 * 1024;

// PUT /api/attempts/:id/photo { image: "data:image/jpeg;base64,..." } (main admin)
router.put('/:id/photo', requireSuperAdmin, async (req, res) => {
  const match = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.image || ''));
  if (!match) return res.status(400).json({ error: 'Send a JPG or PNG image.' });
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > PHOTO_MAX_BYTES) return res.status(400).json({ error: 'The photo must be smaller than 1.5 MB.' });
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
  const isPng = buffer.slice(0, 4).toString('hex') === '89504e47';
  if (!isJpeg && !isPng) return res.status(400).json({ error: 'The file is not a valid JPG or PNG image.' });
  try {
    const attempt = await getAttempt(req.params.id);
    if (!attempt) return res.status(404).json({ error: 'Attempt not found.' });
    const mime = isJpeg ? 'image/jpeg' : 'image/png';
    const data = buffer.toString('base64');
    const updated = await pool.query('UPDATE attempt_photos SET mime = $1, data = $2 WHERE attempt_id = $3', [mime, data, attempt.id]);
    if (!updated.rowCount) await pool.query('INSERT INTO attempt_photos (attempt_id, mime, data) VALUES ($1, $2, $3)', [attempt.id, mime, data]);
    res.json({ success: true, has_photo: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save the photo.' });
  }
});

// DELETE /api/attempts/:id/photo (main admin)
router.delete('/:id/photo', requireSuperAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM attempt_photos WHERE attempt_id = $1', [Number(req.params.id)]);
    res.json({ success: true, has_photo: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not remove the photo.' });
  }
});

// GET /api/attempts/:id/photo (any admin) -> the image itself
router.get('/:id/photo', requireAdminAuth, async (req, res) => {
  try {
    const photo = await getAttemptPhoto(Number(req.params.id));
    if (!photo) return res.status(404).json({ error: 'No photo.' });
    res.set('Content-Type', photo.mime);
    res.set('Cache-Control', 'no-store');
    res.send(photo.buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load the photo.' });
  }
});

// DELETE /api/attempts/:id (admin) -> remove a test or mistaken attempt with its answers.
router.delete('/:id', requireSuperAdmin, async (req, res) => {
  const attemptId = Number(req.params.id);
  if (!Number.isInteger(attemptId)) return res.status(400).json({ error: 'Invalid attempt id.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM attempt_answers WHERE attempt_id = $1', [attemptId]);
    await client.query('DELETE FROM attempt_progress WHERE attempt_id = $1', [attemptId]);
    await client.query('DELETE FROM attempt_photos WHERE attempt_id = $1', [attemptId]);
    const deleted = await client.query('DELETE FROM attempts WHERE id = $1', [attemptId]);
    await client.query('COMMIT');
    if (!deleted.rowCount) return res.status(404).json({ error: 'Attempt not found.' });
    res.json({ success: true, id: attemptId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Could not delete the attempt.' });
  } finally {
    client.release();
  }
});

router.get('/:id', requireAdminAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const { rows } = await pool.query(
      `SELECT a.*, s.full_name, s.first_name, s.family_name, s.birth_year, s.birth_date, s.phone, t.title AS test_title
       FROM attempts a
       JOIN students s ON a.student_id = s.id
       JOIN tests t ON a.test_id = t.id
       WHERE a.id = $1`,
      [id]
    );
    const attempt = rows[0];

    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found.' });
    }

    const { rows: answers } = await pool.query(
      `SELECT aa.*, q.section, q.question_number, q.question_type, q.question_text, q.correct_answer
       FROM attempt_answers aa
       JOIN questions q ON aa.question_id = q.id
       WHERE aa.attempt_id = $1
       ORDER BY q.section, q.question_number`,
      [id]
    );

    const { rows: photoRows } = await pool.query('SELECT 1 FROM attempt_photos WHERE attempt_id = $1', [attempt.id]);
    res.json({
      attempt: {
        ...attempt,
        has_photo: Boolean(photoRows[0]),
        writing_feedback: attempt.writing_feedback ? JSON.parse(attempt.writing_feedback) : null,
      },
      answers,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load this attempt.' });
  }
});

router.startWritingWorker = startWritingWorker;
module.exports = router;
