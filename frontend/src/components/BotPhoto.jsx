import { useEffect, useState } from 'react';
import api from '../api/client';
import { authHeaders } from '../api/adminRole';

// A photo a candidate sent to the Telegram bot. It needs the admin token, so it is loaded as a blob.
export default function BotPhoto({ id, className, onClick, title, children }) {
  const [photo, setPhoto] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url = null;
    let active = true;
    api.get(`/admin/mock/photos/${id}`, { responseType: 'blob', headers: authHeaders() })
      .then((res) => {
        if (!active) return;
        url = URL.createObjectURL(res.data);
        setPhoto({ url, blob: res.data });
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  return (
    <button type="button" className={className} title={title} disabled={!photo} onClick={() => onClick(photo)}>
      {photo ? <img src={photo.url} alt="" /> : <span>{failed ? '!' : '…'}</span>}
      {children}
    </button>
  );
}
