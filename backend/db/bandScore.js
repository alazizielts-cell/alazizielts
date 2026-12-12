function correctToBand(correctCount) {
  const table = [
    { min: 39, band: 9.0 }, { min: 37, band: 8.5 }, { min: 35, band: 8.0 },
    { min: 32, band: 7.5 }, { min: 30, band: 7.0 }, { min: 26, band: 6.5 },
    { min: 23, band: 6.0 }, { min: 18, band: 5.5 }, { min: 16, band: 5.0 },
    { min: 13, band: 4.5 }, { min: 10, band: 4.0 }, { min: 7, band: 3.5 },
    { min: 5, band: 3.0 }, { min: 3, band: 2.5 }, { min: 0, band: 2.0 },
  ];
  for (const row of table) if (correctCount >= row.min) return row.band;
  return 0;
}

function roundToHalfBand(value) {
  return Math.round(Number(value) * 2) / 2;
}

function normalizeBand(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(9, roundToHalfBand(number)));
}

function calculateWritingBand(task1Band, task2Band) {
  const t1 = normalizeBand(task1Band);
  const t2 = normalizeBand(task2Band);
  if (t1 == null || t2 == null) return null;
  return roundToHalfBand((t1 + (t2 * 2)) / 3);
}

// IELTS Overall is only meaningful once all four skills are available.
function calculateOverallBand({ listeningBand, readingBand, writingBand, speakingBand }) {
  const scores = [listeningBand, readingBand, writingBand, speakingBand].map(normalizeBand);
  if (scores.some((value) => value == null)) return null;
  return roundToHalfBand(scores.reduce((sum, value) => sum + value, 0) / 4);
}

function bandToCEFR(band) {
  if (band == null) return null;
  if (band >= 8.5) return 'C2';
  if (band >= 7.0) return 'C1';
  if (band >= 5.5) return 'B2';
  if (band >= 4.0) return 'B1';
  if (band >= 3.0) return 'A2';
  return 'A1';
}

module.exports = { correctToBand, roundToHalfBand, normalizeBand, calculateWritingBand, calculateOverallBand, bandToCEFR };
