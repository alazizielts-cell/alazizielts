import { ageOf, tashkentDate, today } from './mockDates';
import { downloadXlsx } from './xlsx';

const COLUMNS = [
  { title: '№', width: 6, type: 'number', value: (person, index) => index + 1 },
  { title: 'Familiya', width: 18, value: (person) => person.last_name },
  { title: 'Ism', width: 16, value: (person) => person.first_name },
  { title: 'Otasining ismi', width: 20, value: (person) => person.patronymic },
  { title: "Tug'ilgan sana", width: 16, type: 'date', value: (person) => person.birth_date },
  { title: 'Yosh', width: 9, type: 'number', value: ageOf },
  { title: 'Filial', width: 18, value: (person) => person.branch },
  // Phones and ids are text, otherwise Excel rounds them or shows them as 9,98E+11.
  { title: "O'z raqami", width: 17, value: (person) => person.phone },
  { title: "Qo'shimcha raqam", width: 20, value: (person) => person.phone_extra },
  { title: 'Telegram raqami', width: 19, value: (person) => person.telegram_phone },
  { title: 'Username', width: 20, value: (person) => (person.username ? `@${person.username}` : '') },
  { title: 'Chat ID', width: 15, value: (person) => person.chat_id },
  { title: 'Imtihon sanasi', width: 17, type: 'date', value: (person) => person.next_booking?.exam_date },
  { title: 'Imtihon soati', width: 16, value: (person) => person.next_booking?.start_time },
  { title: 'Kompyuter', width: 13, type: 'number', value: (person) => person.next_booking?.seat_number },
  { title: "Ro'yxatdan o'tgan kun", width: 24, type: 'date', value: (person) => tashkentDate(person.registered_at) },
];

export function downloadPeople(people) {
  downloadXlsx(`royxatdan-otganlar-${today()}.xlsx`, "Ro'yxatdan o'tganlar", COLUMNS, people);
}
