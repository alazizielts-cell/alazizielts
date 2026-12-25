import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import AdminLayout from '../components/AdminLayout';
import { AddDayModal, BranchesModal, MessageModal, PersonModal } from '../components/MockSeatModals';
import { downloadPeople } from '../api/peopleExcel';
import { authHeaders, isSuperAdmin } from '../api/adminRole';
import { birthLabel, dateLabel, dateParts } from '../api/mockDates';
import '../styles/admin.css';
import '../styles/adminSettings.css';
import '../styles/adminMockSeats.css';

function Computer({ number, booking, onOpen }) {
  const booked = Boolean(booking);
  const content = (
    <>
      <span className="pc-number">{number}</span>
      <span className="pc-state">{booked ? 'Band' : "Bo'sh"}</span>
      <svg viewBox="0 0 160 122" aria-hidden="true">
        <ellipse className="pc-shadow" cx="80" cy="116" rx="58" ry="5" />
        <path fill="url(#pc-stand)" d="M67 88h26l4 19H63z" />
        <rect fill="url(#pc-metal)" x="50" y="105" width="60" height="6" rx="3" />
        <rect fill="url(#pc-metal)" x="8" y="4" width="144" height="88" rx="9" />
        <rect fill="#141c2e" x="12" y="8" width="136" height="80" rx="6" />
        <rect fill={booked ? 'url(#pc-taken)' : 'url(#pc-free)'} x="15" y="11" width="130" height="74" rx="4" />
        <path fill="#fff" opacity=".07" d="M15 15a4 4 0 0 1 4-4h72L49 85H19a4 4 0 0 1-4-4z" />
        <circle className="pc-ring" cx="80" cy="48" r="22" />
        <path className="pc-mark" d={booked ? 'M72 40l16 16M88 40L72 56' : 'M70 49l7.5 7.5L91 41'} />
      </svg>
      <span className="pc-name">{booked ? `${booking.last_name} ${booking.first_name}` : "Joy bo'sh"}</span>
      <span className="pc-branch">{booked ? booking.branch : '\u00a0'}</span>
    </>
  );
  if (!booked) return <div className="pc free">{content}</div>;
  return <button type="button" className="pc booked" onClick={onOpen}>{content}</button>;
}

// Shared gradients: defined once, used by every computer.
function ComputerPaint() {
  const paint = (id, from, to) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>
  );
  return (
    <svg className="pc-paint" aria-hidden="true">
      <defs>
        {paint('pc-metal', '#eef1f6', '#b9c2d1')}
        {paint('pc-stand', '#8f9bb0', '#d5dbe5')}
        {paint('pc-taken', '#3a4866', '#202b45')}
        {paint('pc-free', '#3ecf8e', '#12895a')}
      </defs>
    </svg>
  );
}

function BotStatus({ bot }) {
  if (bot.running) {
    return <a className="seats-bot on" href={`https://t.me/${bot.username}`} target="_blank" rel="noreferrer">Bot ishlayapti: @{bot.username}</a>;
  }
  if (!bot.configured) return <span className="seats-bot off">Bot ulanmagan: Railway'da TELEGRAM_BOT_TOKEN kiritilmagan</span>;
  return <span className="seats-bot off">Bot ulanmayapti{bot.error ? `: ${bot.error}` : ''}</span>;
}

export default function AdminMockSeats() {
  const navigate = useNavigate();
  const canEdit = isSuperAdmin();
  const [overview, setOverview] = useState(null);
  const [view, setView] = useState('seats');
  const [showPast, setShowPast] = useState(false);
  const [date, setDate] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [seats, setSeats] = useState(null);
  const [people, setPeople] = useState([]);
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleError = useCallback((err, fallback) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('admin_token');
      navigate('/admin/login');
      return;
    }
    setError(err.response?.data?.error || fallback);
  }, [navigate]);

  const loadOverview = useCallback(() => api.get('/admin/mock/overview', { headers: authHeaders() })
    .then((res) => { setOverview(res.data); setError(''); })
    .catch((err) => handleError(err, "Ma'lumotlarni yuklab bo'lmadi.")), [handleError]);

  // New bookings appear by themselves.
  useEffect(() => {
    if (!localStorage.getItem('admin_token')) {
      navigate('/admin/login');
      return undefined;
    }
    loadOverview();
    const timer = setInterval(loadOverview, 15000);
    return () => clearInterval(timer);
  }, [loadOverview, navigate]);

  const days = useMemo(() => {
    const map = new Map();
    for (const session of overview?.sessions || []) {
      map.set(session.exam_date, [...(map.get(session.exam_date) || []), session]);
    }
    return [...map].map(([day, sessions]) => ({ day, sessions, past: sessions.every((item) => !item.upcoming) }));
  }, [overview]);
  const visibleDays = days.filter((item) => item.past === showPast);
  const currentDay = visibleDays.find((item) => item.day === date) || visibleDays[0] || null;
  const session = currentDay?.sessions.find((item) => item.id === sessionId) || currentDay?.sessions[0] || null;
  const currentId = session?.id ?? null;

  useEffect(() => {
    if (currentId == null) return undefined;
    let active = true;
    api.get(`/admin/mock/sessions/${currentId}/seats`, { headers: authHeaders() })
      .then((res) => active && setSeats(res.data))
      .catch((err) => active && handleError(err, "Joylarni yuklab bo'lmadi."));
    return () => { active = false; };
  }, [currentId, overview, handleError]);

  useEffect(() => {
    if (view !== 'people') return undefined;
    const timer = setTimeout(() => {
      api.get('/admin/mock/people', { params: { q: query }, headers: authHeaders() })
        .then((res) => setPeople(res.data))
        .catch((err) => handleError(err, "Ro'yxatni yuklab bo'lmadi."));
    }, 200);
    return () => clearTimeout(timer);
  }, [view, query, overview, handleError]);

  async function change(request, message) {
    setError('');
    setNotice('');
    try {
      const res = await request();
      setNotice(typeof message === 'function' ? message(res.data) : message);
      await loadOverview();
    } catch (err) {
      handleError(err, "O'zgartirib bo'lmadi.");
    }
  }

  function toggleOpen() {
    const status = session.status === 'open' ? 'closed' : 'open';
    change(() => api.patch(`/admin/mock/sessions/${session.id}`, { status }, { headers: authHeaders() }),
      status === 'open' ? 'Bu soat botda yana ochildi.' : 'Bu soat botda yopildi. Band qilinganlar joyida qoldi.');
  }

  function changeCapacity() {
    const value = window.prompt('Nechta kompyuter?', session.capacity);
    if (value == null) return;
    change(() => api.patch(`/admin/mock/sessions/${session.id}`, { capacity: Number(value) }, { headers: authHeaders() }), "Kompyuterlar soni o'zgardi.");
  }

  const cancelNotice = (data) => (data.notified ? `Bekor qilindi. ${data.notified} kishiga Telegram xabari yuborilyapti.` : 'Bekor qilindi.');

  function confirmCancel(what, sessions) {
    const people = sessions.filter((item) => item.upcoming).reduce((sum, item) => sum + item.booked, 0);
    return window.confirm(`${what} bekor qilinsinmi?${people ? ` Joy band qilgan ${people} kishiga Telegramda xabar boradi.` : ''} Buni qaytarib bo'lmaydi.`);
  }

  function cancelTime() {
    if (!confirmCancel(`${dateLabel(session.exam_date)}, soat ${session.start_time} dagi imtihon`, [session])) return;
    change(() => api.delete(`/admin/mock/sessions/${session.id}`, { headers: authHeaders() }), cancelNotice);
  }

  function cancelDay() {
    const times = currentDay.sessions.map((item) => item.start_time).join(', ');
    if (!confirmCancel(`${dateLabel(currentDay.day)} kunidagi hamma imtihonlar (${times})`, currentDay.sessions)) return;
    change(() => api.delete(`/admin/mock/days/${currentDay.day}`, { headers: authHeaders() }), cancelNotice);
  }

  function freeSeat(person) {
    if (!window.confirm(`${person.last_name} ${person.first_name} band qilgan joy bekor qilinsinmi?`)) return;
    setModal(null);
    change(() => api.delete(`/admin/mock/bookings/${person.booking_id}`, { headers: authHeaders() }),
      (data) => (data.notified ? "Joy bo'shatildi, odamga Telegramda xabar berildi." : "Joy bo'shatildi. Odamga Telegram xabari bormadi."));
  }

  function deletePerson(person) {
    if (!window.confirm(`${person.last_name} ${person.first_name} ro'yxatdan butunlay o'chirilsinmi? Rasmi va band qilgan joyi ham o'chadi, unga xabar bormaydi.`)) return;
    setModal(null);
    change(() => api.delete(`/admin/mock/people/${person.chat_id}`, { headers: authHeaders() }), `${person.last_name} ${person.first_name} ro'yxatdan o'chirildi.`);
  }

  const loaded = seats && seats.session.id === currentId ? seats : null;
  const bySeat = new Map((loaded?.bookings || []).map((booking) => [booking.seat_number, booking]));

  return (
    <AdminLayout title="Mock joylar" subtitle="Mock imtihon kunlari va Telegram bot orqali band qilingan kompyuterlar.">
      {notice && <div className="settings-notice">{notice}</div>}
      {error && <div className="error-text" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="seats-bar">
        <div className="seats-views">
          <button type="button" aria-pressed={view === 'seats'} onClick={() => setView('seats')}>Joylar</button>
          <button type="button" aria-pressed={view === 'people'} onClick={() => setView('people')}>Ro'yxatdan o'tganlar</button>
        </div>
        {overview && <BotStatus bot={overview.bot} />}
        {canEdit && overview && (
          <div className="seats-actions">
            <button type="button" className="admin-tool-btn" onClick={() => setModal({ type: 'branches' })}>Filiallar</button>
            <button type="button" className="admin-tool-btn" onClick={() => setModal({ type: 'message' })}>Xabar yuborish</button>
            <button type="button" className="admin-tool-btn primary" onClick={() => setModal({ type: 'add' })}>+ Kun qo'shish</button>
          </div>
        )}
      </div>

      {view === 'seats' && overview && (
        <>
          <div className="seats-days">
            {visibleDays.map((item) => {
              const { day, month, weekday } = dateParts(item.day);
              const booked = item.sessions.reduce((sum, entry) => sum + entry.booked, 0);
              const total = item.sessions.reduce((sum, entry) => sum + entry.capacity, 0);
              return (
                <button key={item.day} type="button" className="seats-day" aria-pressed={item === currentDay} onClick={() => { setDate(item.day); setSessionId(null); }}>
                  <b>{day}</b>
                  <span><strong>{month}</strong>{weekday}</span>
                  <i><u style={{ width: `${(booked / total) * 100}%` }} /></i>
                  <em>{booked === total ? "To'lgan" : `${total - booked} ta bo'sh joy`}</em>
                </button>
              );
            })}
            {days.some((item) => item.past !== showPast) && (
              <button type="button" className="seats-past" onClick={() => { setShowPast(!showPast); setDate(null); }}>
                {showPast ? 'Kelgusi kunlar' : "O'tgan kunlar"}
              </button>
            )}
          </div>

          {!session && (
            <div className="settings-card seats-empty">
              <div className="settings-title">{showPast ? "O'tgan imtihonlar yo'q" : "Hali imtihon kuni qo'yilmagan"}</div>
              {!showPast && canEdit && <div className="settings-text">«+ Kun qo'shish» tugmasini bosib, sana va soatlarni belgilang. Ular botda tugma bo'lib chiqadi.</div>}
            </div>
          )}

          {session && (
            <section className="seats-room">
              <div className="seats-hero">
                <div className="seats-times">
                  {currentDay.sessions.map((item) => (
                    <button key={item.id} type="button" className="seats-time" aria-pressed={item.id === session.id} onClick={() => setSessionId(item.id)}>
                      <b>{item.start_time}</b>
                      <span>{item.status === 'closed' ? 'Yopilgan' : item.free ? `${item.free} ta bo'sh` : "To'lgan"}</span>
                    </button>
                  ))}
                </div>
                {canEdit && (
                  <div className="seats-actions">
                    {session.upcoming && <button type="button" onClick={toggleOpen}>{session.status === 'open' ? 'Botda yopish' : 'Botda ochish'}</button>}
                    {session.upcoming && <button type="button" onClick={changeCapacity}>Kompyuter soni</button>}
                    {currentDay.sessions.length > 1 && <button type="button" onClick={cancelTime}>Soatni bekor qilish</button>}
                    <button type="button" className="cancel-day" onClick={cancelDay}>Kunni bekor qilish</button>
                  </div>
                )}
                <div className="seats-when">
                  <h2>{dateLabel(session.exam_date)}</h2>
                  <p>Soat {session.start_time} da boshlanadi</p>
                </div>
                <dl className="seats-counts">
                  <div className="free"><dt>Bo'sh</dt><dd>{session.free}</dd></div>
                  <div className="booked"><dt>Band</dt><dd>{session.booked}</dd></div>
                  <div><dt>Jami</dt><dd>{session.capacity}</dd></div>
                </dl>
                <div className="seats-meter" aria-hidden="true"><i style={{ width: `${(session.booked / session.capacity) * 100}%` }} /></div>
              </div>

              {loaded ? (
                <div className="seats-grid">
                  <ComputerPaint />
                  {Array.from({ length: session.capacity }, (_, index) => index + 1).map((number) => (
                    <Computer key={number} number={number} booking={bySeat.get(number)} onOpen={() => setModal({ type: 'person', person: bySeat.get(number) })} />
                  ))}
                </div>
              ) : <div className="seats-hint seats-empty">Yuklanmoqda…</div>}
            </section>
          )}
        </>
      )}

      {view === 'people' && (
        <section className="settings-card">
          <div className="seats-people-bar">
            <input className="settings-input seats-search" type="search" placeholder="Ism, telefon, username yoki filial bo'yicha qidirish" value={query} onChange={(event) => setQuery(event.target.value)} />
            <button type="button" className="admin-tool-btn" disabled={!people.length} onClick={() => downloadPeople(people)}>Excel yuklab olish ({people.length})</button>
          </div>
          <div className="seats-table-wrap">
            <table className="seats-table">
              <thead><tr><th>F.I.O.</th><th>Tug'ilgan sana</th><th>Filial</th><th>Telefon</th><th>Username</th><th>Chat ID</th><th>Band qilgan joyi</th></tr></thead>
              <tbody>
                {people.map((person) => (
                  <tr key={person.chat_id}>
                    <td><button type="button" className="seats-link" onClick={() => setModal({ type: 'person', person })}>{person.last_name} {person.first_name} {person.patronymic}</button></td>
                    <td>{birthLabel(person)}</td>
                    <td>{person.branch}</td>
                    <td>{person.phone}</td>
                    <td>{person.username ? `@${person.username}` : '—'}</td>
                    <td>{person.chat_id}</td>
                    <td>{person.next_booking ? `${dateLabel(person.next_booking.exam_date)}, ${person.next_booking.start_time} · №${person.next_booking.seat_number}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!people.length && <div className="seats-hint seats-empty">{query ? 'Hech kim topilmadi.' : "Botdan hali hech kim ro'yxatdan o'tmagan."}</div>}
          </div>
        </section>
      )}

      {modal?.type === 'add' && (
        <AddDayModal
          defaultCapacity={overview.default_capacity}
          onClose={() => setModal(null)}
          onSaved={(day) => { setModal(null); setShowPast(false); setDate(day); setSessionId(null); setNotice(`${dateLabel(day)} qo'shildi. Endi u botda ko'rinadi.`); loadOverview(); }}
        />
      )}
      {modal?.type === 'branches' && <BranchesModal branches={overview.branches} onClose={() => setModal(null)} onChanged={loadOverview} />}
      {modal?.type === 'message' && (
        <MessageModal person={modal.person} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'person' && (
        <PersonModal
          person={modal.person}
          canEdit={canEdit}
          onClose={() => setModal((current) => (current?.type === 'person' ? null : current))}
          onMessage={() => setModal({ type: 'message', person: modal.person })}
          onFreeSeat={() => freeSeat(modal.person)}
          onDelete={() => deletePerson(modal.person)}
        />
      )}
    </AdminLayout>
  );
}
