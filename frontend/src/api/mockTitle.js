// Display name for a mock test number. Mocks 1-4 come from Cambridge IELTS 17.
export function mockTitle(testNumber) {
  const number = Number(testNumber);
  if (number >= 1 && number <= 4) return `Cambridge 17 Mock ${number}`;
  return `IELTS Mock ${testNumber}`;
}
