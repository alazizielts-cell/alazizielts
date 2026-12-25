import { useEffect, useState } from 'react';
import api from '../api/client';
import { authHeaders } from '../api/adminRole';
import { birthLabel } from '../api/mockDates';
import BotPhoto from './BotPhoto';

// Certificate photo from the Telegram bot: people with the same phone or name come first, search finds the rest.
export default function BotPhotoPicker({ attemptId, busy, onPick }) {
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const url = query.trim() ? '/admin/mock/people' : `/admin/mock/attempt-matches/${attemptId}`;
        const { data } = await api.get(url, { params: query.trim() ? { q: query } : {}, headers: authHeaders() });
        const withPhotos = await Promise.all(data.slice(0, 5).map(async (person) => ({
          ...person,
          photos: (await api.get(`/admin/mock/people/${person.chat_id}/photos`, { headers: authHeaders() })).data,
        })));
        if (active) setPeople(withPhotos);
      } catch {
        if (active) setPeople([]);
      }
    }, query ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [attemptId, query]);

  return (
    <div className="bot-photos">
      <div className="bot-photos-head">
        <b>Photos from the Telegram bot</b>
        <input className="settings-input" type="search" placeholder="Search by name or phone" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      {people?.length === 0 && (
        <div className="candidate-admin-help">{query ? 'Nobody found.' : 'No registration with this phone or name. Search for the candidate above.'}</div>
      )}
      {people?.map((person) => (
        <div key={person.chat_id} className="bot-photos-person">
          <div>{person.last_name} {person.first_name} {person.patronymic}, {birthLabel(person)}, {person.phone}</div>
          <div className="bot-photos-list">
            {person.photos.map((id) => (
              <BotPhoto key={id} id={id} className={`bot-photo ${busy ? 'busy' : ''}`} title="Use this photo on the certificate" onClick={(photo) => !busy && onPick(photo.blob)} />
            ))}
            {!person.photos.length && <span className="candidate-admin-help">No photos</span>}
          </div>
        </div>
      ))}
      {people?.some((person) => person.photos.length) && <div className="candidate-admin-help">Click a photo to put it on the certificate.</div>}
    </div>
  );
}
