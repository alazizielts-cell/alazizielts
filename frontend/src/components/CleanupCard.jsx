import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { authHeaders } from '../api/adminRole';
import { Modal } from './MockSeatModals';
import '../styles/adminMockSeats.css';

const TARGETS = [
  { key: 'bookings', title: 'Band qilingan joylar', text: "Hamma joylar bo'shaydi. Kunlar va ro'yxatdan o'tganlar qoladi.", unit: 'ta joy' },
  { key: 'sessions', title: 'Imtihon kunlari', text: "Hamma kun va soatlar, ulardagi band joylar bilan birga o'chadi.", unit: 'ta vaqt' },
  { key: 'people', title: "Botdan ro'yxatdan o'tganlar", text: "Ma'lumotlari, rasmlari va band joylari o'chadi. Ular botda qaytadan ro'yxatdan o'tadi.", unit: 'kishi' },
  { key: 'students', title: "Test topshirgan o'quvchilar", text: "Hamma natijalar, javoblar, Writing matnlari va sertifikatlar o'chadi. Berilgan sertifikatlarning QR kodi ishlamay qoladi.", unit: 'ta natija' },
];
const WORD = 'TOZALASH';

// Main admin only: bulk deletion, protected by a typed confirmation.
export default function CleanupCard({ onDone }) {
  const [counts, setCounts] = useState(null);
  const [selected, setSelected] = useState([]);
  const [asking, setAsking] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => api.get('/admin/cleanup', { headers: authHeaders() })
    .then((res) => setCounts(res.data))
    .catch((err) => setError(err.response?.data?.error || "Ma'lumotlarni yuklab bo'lmadi.")), []);
  useEffect(() => { load(); }, [load]);

  const toggle = (key) => setSelected((list) => (list.includes(key) ? list.filter((item) => item !== key) : [...list, key]));
  const chosen = TARGETS.filter((target) => selected.includes(target.key));

  function ask() {
    setWord('');
    setError('');
    load();
    setAsking(true);
  }

  async function run(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.post('/admin/cleanup', { targets: selected, confirm: word }, { headers: authHeaders() });
      setCounts(res.data);
      setAsking(false);
      onDone(`Tozalandi: ${chosen.map((target) => target.title.toLowerCase()).join(', ')}.`);
      setSelected([]);
    } catch (err) {
      setError(err.response?.data?.error || "Tozalab bo'lmadi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="settings-card">
      <div className="settings-title">Ma'lumotlarni tozalash</div>
      <div className="settings-text">Keraklisini belgilang. O'chirilgan ma'lumotni qaytarib bo'lmaydi, natijalar kerak bo'lsa avval Results bo'limida «Export CSV» qiling.</div>
      <div className="cleanup-list">
        {TARGETS.map((target) => (
          <label key={target.key} className="cleanup-item">
            <input type="checkbox" checked={selected.includes(target.key)} onChange={() => toggle(target.key)} />
            <span><b>{target.title}</b>{target.text}</span>
            <em>{counts ? `${counts[target.key]} ${target.unit}` : '…'}</em>
          </label>
        ))}
      </div>
      <div className="seats-inline">
        <button type="button" className="admin-tool-btn" onClick={() => setSelected(selected.length === TARGETS.length ? [] : TARGETS.map((target) => target.key))}>
          {selected.length === TARGETS.length ? 'Belgilarni olish' : 'Hammasini belgilash'}
        </button>
        <button type="button" className="admin-tool-btn cleanup-run" disabled={!selected.length} onClick={ask}>Tozalash</button>
      </div>
      {error && !asking && <div className="error-text">{error}</div>}

      {asking && (
        <Modal title="Butunlay o'chirilsinmi?" onClose={() => setAsking(false)}>
          <form className="seats-form" onSubmit={run}>
            <ul className="cleanup-summary">
              {chosen.map((target) => <li key={target.key}>{target.title}: <b>{counts ? `${counts[target.key]} ${target.unit}` : '…'}</b></li>)}
            </ul>
            {selected.some((key) => key !== 'students') && counts?.bookings > 0 && (
              <p className="seats-hint">Joy band qilganlarga bu haqda xabar bormaydi. Kerak bo'lsa, avval «Mock joylar» bo'limidan xabar yuboring.</p>
            )}
            <label>
              <span>Tasdiqlash uchun {WORD} deb yozing</span>
              <input className="settings-input" value={word} autoComplete="off" onChange={(event) => setWord(event.target.value.toUpperCase())} />
            </label>
            {error && <div className="error-text">{error}</div>}
            <button type="submit" className="admin-tool-btn cleanup-run" disabled={busy || word !== WORD}>{busy ? "O'chirilmoqda…" : "Butunlay o'chirish"}</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
