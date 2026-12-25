// Uzbek date labels for the mock seats page. Dates are plain 'YYYY-MM-DD' strings.
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];

export function dateParts(date) {
  const [year, month, day] = date.split('-').map(Number);
  return { day, month: MONTHS[month - 1], weekday: WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] };
}

export function dateLabel(date) {
  const { day, month, weekday } = dateParts(date);
  return `${day}-${month}, ${weekday.toLowerCase()}`;
}

// Today in Tashkent, the academy's time zone.
export function today() {
  return new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}
