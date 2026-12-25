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

// Calendar day in Tashkent, the academy's time zone.
export function tashkentDate(time) {
  return time ? new Date(new Date(time).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10) : null;
}

export function today() {
  return tashkentDate(Date.now());
}

export function ageOf(person) {
  if (!person.birth_date) return person.age;
  const now = today();
  return Number(now.slice(0, 4)) - Number(person.birth_date.slice(0, 4)) - (now.slice(5) < person.birth_date.slice(5) ? 1 : 0);
}

// "15.03.2009 (17 yosh)". People who registered before the bot asked for the date only have an age.
export function birthLabel(person) {
  if (!person.birth_date) return person.age ? `${person.age} yosh` : '—';
  return `${person.birth_date.split('-').reverse().join('.')} (${ageOf(person)} yosh)`;
}
