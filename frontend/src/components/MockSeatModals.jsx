import { useEffect, useRef, useState } from 'react';
import api from '../api/client';
import { authHeaders } from '../api/adminRole';
import { birthLabel, dateLabel, today } from '../api/mockDates';
import BotPhoto from './BotPhoto';

const errorText = (err, fallback) => err.response?.data?.error || fallback;

export function Modal({ title, onClose, wide, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`seats-modal ${wide ? 'wide' : ''}`}
      onClose={onClose}
      onMouseDown={(event) => event.target === ref.current && ref.current.close()}
    >
      <div className="seats-modal-inner">
        <div className="seats-modal-head">
          <h2>{title}</h2>
          <button type="button" className="seats-close" onClick={() => ref.current.close()} aria-label="Yopish">✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const USUAL_TIMES = ['10:00', '12:00', '14:00', '16:00'];

export function AddDayModal({ defaultCapacity, onClose, onSaved }) {
  const [date, setDate] = useState('');
  const [times, setTimes] = useState([]);
  const [custom, setCustom] = useState('');
  const [capacity, setCapacity] = useState(defaultCapacity);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = (time) => setTimes((list) => (list.includes(time) ? list.filter((item) => item !== time) : [...list, time].sort()));
  const choices = [...new Set([...USUAL_TIMES, ...times])].sort();

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/admin/mock/sessions', { exam_date: date, times, capacity: Number(capacity) }, { headers: authHeaders() });
      onSaved(date);
    } catch (err) {
      setError(errorText(err, "Saqlab bo'lmadi."));
      setSaving(false);
    }
  }

  return (
    <Modal title="Imtihon kuni qo'shish" onClose={onClose}>
      <form onSubmit={save} className="seats-form">
        <label>
          <span>Sana</span>
          <input type="date" className="settings-input" value={date} min={today()} onChange={(event) => setDate(event.target.value)} required />
        </label>
        <div>
          <span className="seats-label">Soatlar (bir nechtasini tanlash mumkin)</span>
          <div className="seats-time-choices">
            {choices.map((time) => (
              <button key={time} type="button" aria-pressed={times.includes(time)} className={`seats-choice ${times.includes(time) ? 'on' : ''}`} onClick={() => toggle(time)}>{time}</button>
            ))}
          </div>
          <div className="seats-inline">
            <input type="time" className="settings-input" value={custom} onChange={(event) => setCustom(event.target.value)} aria-label="Boshqa soat" />
            <button type="button" className="admin-tool-btn" disabled={!custom || times.includes(custom)} onClick={() => { toggle(custom); setCustom(''); }}>Boshqa soat qo'shish</button>
          </div>
        </div>
        <label>
          <span>Har bir soatda nechta kompyuter</span>
          <input type="number" min="1" max="200" className="settings-input" value={capacity} onChange={(event) => setCapacity(event.target.value)} required />
        </label>
        {error && <div className="error-text">{error}</div>}
        <button type="submit" className="admin-tool-btn primary" disabled={saving || !date || !times.length}>
          {saving ? 'Saqlanmoqda…' : "Qo'shish"}
        </button>
      </form>
    </Modal>
  );
}

export function BranchesModal({ branches, onClose, onChanged }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  async function run(request) {
    setError('');
    try {
      await request();
      onChanged();
      return true;
    } catch (err) {
      setError(errorText(err, "Saqlab bo'lmadi."));
      return false;
    }
  }

  async function add(event) {
    event.preventDefault();
    if (await run(() => api.post('/admin/mock/branches', { name }, { headers: authHeaders() }))) setName('');
  }

  return (
    <Modal title="Filiallar" onClose={onClose}>
      <p className="seats-hint">
        Bu filiallar botda tugma bo'lib chiqadi. {branches.length === 0 && "Hozircha ro'yxat bo'sh, shuning uchun bot filial nomini yozdiradi."}
      </p>
      <ul className="seats-branches">
        {branches.map((branch) => (
          <li key={branch.id}>
            {branch.name}
            <button type="button" className="admin-tool-btn danger" onClick={() => run(() => api.delete(`/admin/mock/branches/${branch.id}`, { headers: authHeaders() }))}>O'chirish</button>
          </li>
        ))}
      </ul>
      <form className="seats-inline" onSubmit={add}>
        <input className="settings-input" placeholder="Yangi filial nomi" value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
        <button type="submit" className="admin-tool-btn primary" disabled={name.trim().length < 2}>Qo'shish</button>
      </form>
      {error && <div className="error-text">{error}</div>}
    </Modal>
  );
}

const REMINDER = `Assalomu alaykum, {ism}!

Eslatib o'tamiz: {sana} kuni soat {soat} da IELTS mock imtihoningiz bor. Esingizdan chiqmasin!

Test boshlanishidan 30 daqiqa oldin yetib keling.`;
const GREETING = 'Assalomu alaykum, {ism}!\n\n';

export function MessageModal({ person, onClose }) {
  const [audience, setAudience] = useState(null);
  const [selected, setSelected] = useState([]);
  const [unbooked, setUnbooked] = useState(false);
  const [text, setText] = useState(person ? GREETING : REMINDER);
  const [error, setError] = useState('');
  const [job, setJob] = useState(null);
  const [starting, setStarting] = useState(false);

  // Every exam that has not started yet is ticked from the start.
  useEffect(() => {
    if (person) return;
    api.get('/admin/mock/audience', { headers: authHeaders() })
      .then((res) => {
        setAudience(res.data);
        setSelected(res.data.sessions.map((session) => session.id));
      })
      .catch((err) => setError(errorText(err, "Ro'yxatni yuklab bo'lmadi.")));
  }, [person]);

  const sessions = audience?.sessions || [];
  const allSelected = sessions.length > 0 && selected.length === sessions.length;
  const total = person ? 1 : sessions.filter((session) => selected.includes(session.id)).reduce((sum, session) => sum + session.booked, 0)
    + (unbooked ? audience.unbooked : 0);

  const toggle = (id) => setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  function toggleUnbooked() {
    // These people have no date, so swap the template unless the admin has written their own text.
    if (text === REMINDER || text === GREETING) setText(unbooked ? REMINDER : GREETING);
    setUnbooked(!unbooked);
  }

  useEffect(() => {
    if (!job || job.status !== 'sending') return undefined;
    const timer = setTimeout(() => {
      api.get(`/admin/mock/messages/${job.id}`, { headers: authHeaders() })
        .then((res) => setJob(res.data))
        .catch(() => setJob((current) => ({ ...current })));
    }, 900);
    return () => clearTimeout(timer);
  }, [job]);

  async function submit(event) {
    event.preventDefault();
    setStarting(true);
    setError('');
    const target = person ? { chat_id: person.chat_id } : { session_ids: selected, unbooked };
    try {
      const res = await api.post('/admin/mock/messages', { ...target, text }, { headers: authHeaders() });
      setJob({ id: res.data.id, total: res.data.total, sent: 0, failed_names: [], status: 'sending' });
    } catch (err) {
      setError(errorText(err, "Xabarni yuborib bo'lmadi."));
      setStarting(false);
    }
  }

  if (job) {
    return (
      <Modal title="Xabar yuborish" onClose={onClose}>
        <div className="seats-send-status" role="status">
          <b>{job.sent} / {job.total}</b>
          {job.status === 'sending' ? 'Yuborilmoqda…' : job.status === 'done' ? 'kishiga yuborildi' : "Yuborish to'xtab qoldi"}
        </div>
        {job.failed_names.length > 0 && (
          <div className="seats-failed">
            <b>Yetib bormadi (botni bloklagan bo'lishi mumkin), telefon qiling:</b>
            <div>{job.failed_names.join(', ')}</div>
          </div>
        )}
      </Modal>
    );
  }

  return (
    <Modal title="Xabar yuborish" onClose={onClose}>
      <form onSubmit={submit} className="seats-form">
        <div>
          <span className="seats-label">Kimga</span>
          {person && <b>{person.last_name} {person.first_name}</b>}
          {audience && (
            <div className="cleanup-list seats-audience">
              {sessions.length > 1 && (
                <label className="cleanup-item">
                  <input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : sessions.map((session) => session.id))} />
                  <span><b>Hamma kunlar va soatlar</b></span>
                  <em>{sessions.reduce((sum, session) => sum + session.booked, 0)} kishi</em>
                </label>
              )}
              {sessions.map((session) => (
                <label key={session.id} className="cleanup-item">
                  <input type="checkbox" checked={selected.includes(session.id)} onChange={() => toggle(session.id)} />
                  <span>{dateLabel(session.exam_date)}, soat {session.start_time}</span>
                  <em>{session.booked} kishi</em>
                </label>
              ))}
              {!sessions.length && <p className="seats-hint seats-audience-empty">Oldinda turgan imtihonlarga hali hech kim yozilmagan.</p>}
              {audience.unbooked > 0 && (
                <label className="cleanup-item">
                  <input type="checkbox" checked={unbooked} onChange={toggleUnbooked} />
                  <span>Ro'yxatdan o'tgan, lekin hali joy band qilmaganlar</span>
                  <em>{audience.unbooked} kishi</em>
                </label>
              )}
            </div>
          )}
          {!person && <p className="seats-hint">Imtihoni o'tib ketganlarga xabar bormaydi.</p>}
        </div>
        <label>
          <span>Xabar matni</span>
          <textarea className="settings-input seats-textarea" rows={9} maxLength={3500} value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <p className="seats-hint">
          {!person && !unbooked
            ? "{ism}, {sana} va {soat} o'rniga har bir odamning o'z ma'lumoti qo'yiladi."
            : "{ism} o'rniga odamning ismi qo'yiladi."}
        </p>
        {error && <div className="error-text">{error}</div>}
        <button type="submit" className="admin-tool-btn primary" disabled={starting || !text.trim() || !total}>
          {starting ? 'Yuborilmoqda…' : `Telegram orqali yuborish${person ? '' : ` (${total} kishi)`}`}
        </button>
      </form>
    </Modal>
  );
}

export function PersonModal({ person, canEdit, onClose, onMessage, onFreeSeat, onDelete }) {
  const [photoIds, setPhotoIds] = useState(null);

  useEffect(() => {
    api.get(`/admin/mock/people/${person.chat_id}/photos`, { headers: authHeaders() })
      .then((res) => setPhotoIds(res.data))
      .catch(() => setPhotoIds([]));
  }, [person.chat_id]);

  function download(photo, index) {
    const link = document.createElement('a');
    link.href = photo.url;
    link.download = `${person.last_name}-${person.first_name}-${index + 1}.jpg`;
    link.click();
  }

  const rows = [
    ["Tug'ilgan sana", birthLabel(person)],
    ['Filial', person.branch],
    ["O'z raqami", <a href={`tel:${person.phone}`}>{person.phone}</a>],
    ["Qo'shimcha raqam", <a href={`tel:${person.phone_extra}`}>{person.phone_extra}</a>],
    ['Telegram raqami', <a href={`tel:${person.telegram_phone}`}>{person.telegram_phone}</a>],
    ['Username', person.username ? <a href={`https://t.me/${person.username}`} target="_blank" rel="noreferrer">@{person.username}</a> : "Telegramda username qo'ymagan"],
    ['Chat ID', person.chat_id],
  ];

  return (
    <Modal title={`${person.last_name} ${person.first_name} ${person.patronymic}`} onClose={onClose} wide>
      {person.seat_number && (
        <div className="seats-person-slot">{dateLabel(person.exam_date)}, soat {person.start_time} · №{person.seat_number} kompyuter</div>
      )}
      <dl className="seats-details">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="seats-label">Rasm (yuklab olish uchun bosing)</div>
      <div className="seats-photos">
        {photoIds == null && <span className="seats-hint">Yuklanmoqda…</span>}
        {photoIds?.length === 0 && <span className="seats-hint">Rasm yo'q</span>}
        {photoIds?.map((id, index) => (
          <BotPhoto key={id} id={id} className="seats-photo" title="Yuklab olish" onClick={(photo) => download(photo, index)} />
        ))}
      </div>
      {canEdit && (
        <div className="seats-inline">
          <button type="button" className="admin-tool-btn primary" onClick={onMessage}>Xabar yuborish</button>
          {person.booking_id && <button type="button" className="admin-tool-btn danger" onClick={onFreeSeat}>Joyni bekor qilish</button>}
          <button type="button" className="admin-tool-btn danger" onClick={onDelete}>Ro'yxatdan o'chirish</button>
        </div>
      )}
    </Modal>
  );
}
