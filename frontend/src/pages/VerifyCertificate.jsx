import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { publicApiUrl } from '../api/client';
import '../styles/verifyCertificate.css';

export default function VerifyCertificate() {
  const { token } = useParams();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/attempts/verify/${token}`)
      .then(() => {
        if (active) window.location.replace(publicApiUrl(`/attempts/verify/${token}/pdf`));
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.error || 'This certificate could not be verified.');
      });
    return () => { active = false; };
  }, [token]);

  return (
    <main className="verify-screen">
      <div className={`verify-mark ${error ? 'invalid' : ''}`}>{error ? '!' : 'QR'}</div>
      <h1>{error ? 'Certificate not verified' : 'Opening verified certificate'}</h1>
      <p>{error || 'Please wait. The original AL-AZIZ IELTS Mock Test Report PDF is opening.'}</p>
      {!error && <div className="verify-loader" aria-label="Loading" />}
      {error && <a href="/">Return to AL-AZIZ Mock IELTS</a>}
    </main>
  );
}
