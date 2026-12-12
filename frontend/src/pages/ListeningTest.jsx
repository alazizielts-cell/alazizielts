import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { mediaUrl } from '../api/client';
import { attemptRoute, loadAttemptProgress, saveAttemptProgress } from '../api/attemptProgress';
import Part1 from '../components/Part1';
import Part2 from '../components/Part2';
import Part3 from '../components/Part3';
import Part4 from '../components/Part4';
import { Mock2Part1, Mock2Part2, Mock2Part3, Mock2Part4 } from '../components/mock2/Mock2Listening';
import { Mock3Part1, Mock3Part2, Mock3Part3, Mock3Part4 } from '../components/mock3/Mock3Listening';
import { Mock4Part1, Mock4Part2, Mock4Part3, Mock4Part4 } from '../components/mock4/Mock4Listening';
import { Mock5Part1, Mock5Part2, Mock5Part3, Mock5Part4 } from '../components/mock5/Mock5Listening';
import { Mock6Part1, Mock6Part2, Mock6Part3, Mock6Part4 } from '../components/mock6/Mock6Listening';
import TransitionScreen from '../components/TransitionScreen';
import ExamFullscreenButton from '../components/ExamFullscreenButton';
import ExamLockOverlay from '../components/ExamLockOverlay';
import { useExamLockdown } from '../api/examLockdown';
import '../styles/test.css';
import { mockTitle } from '../api/mockTitle';

const LISTENING_SECONDS = 35 * 60;

export default function ListeningTest() {
  const { testId, attemptId } = useParams();
  const navigate = useNavigate();
  const { needsFullscreen, restoreFullscreen } = useExamLockdown(true);

  const [stage, setStage] = useState('loading'); // loading -> testing -> transition
  const [currentPart, setCurrentPart] = useState(1);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(LISTENING_SECONDS);
  const [audioStatus, setAudioStatus] = useState('Loading audio...');
  const [audioPath, setAudioPath] = useState('');
  const [savedAudioPosition, setSavedAudioPosition] = useState(0);
  const [audioNeedsStart, setAudioNeedsStart] = useState(false);
  const [audioReadyToRun, setAudioReadyToRun] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [testNumber, setTestNumber] = useState(null);

  const audioRef = useRef(null);
  const testTopRef = useRef(null);
  const timerRef = useRef(null);
  const finishedRef = useRef(false);
  const answersRef = useRef({});
  const currentPartRef = useRef(1);
  const timeLeftRef = useRef(LISTENING_SECONDS);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { currentPartRef.current = currentPart; }, [currentPart]);
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);

  // Part o'zgargach yangi kontent avval chiziladi, keyin sahifa aniq tepaga chiqadi.
  // Bu pastdagi Part tugmalarida eski bo'limning scroll holati saqlanib qolishini oldini oladi.
  useEffect(() => {
    if (stage !== 'testing') return undefined;

    const frame = window.requestAnimationFrame(() => {
      testTopRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [currentPart, stage]);

  const finishListening = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearInterval(timerRef.current);
    if (audioRef.current) audioRef.current.pause();
    setStage('transition');
  }, []);

  // Test, oldingi javoblar, qolgan vaqt va audio joyini birga tiklash.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api.get(`/tests/${testId}/questions?section=listening`),
      loadAttemptProgress(attemptId),
    ]).then(([testResponse, savedAttempt]) => {
      if (cancelled) return;
      if (savedAttempt.status === 'completed' || savedAttempt.progress.current_section !== 'listening') {
        navigate(attemptRoute({ ...savedAttempt, attempt_id: Number(attemptId) }), { replace: true });
        return;
      }

      const loadedAudioPath = testResponse.data.test.audio_path;
      const saved = savedAttempt.progress;
      setTestNumber(Number(testResponse.data.test.test_number));
      setAnswers(saved.listening_answers || {});
      setCurrentPart(Number(saved.current_part) || 1);
      setTimeLeft(Number.isFinite(saved.listening_time_left) ? saved.listening_time_left : LISTENING_SECONDS);
      setAudioPath(loadedAudioPath || '');
      setSavedAudioPosition(Math.max(0, Number(saved.audio_position) || 0));
      setStage('testing');
    }).catch(() => {
      if (!cancelled) setLoadError('Could not load the test. Please check that the backend is running.');
    });

    return () => {
      cancelled = true;
      clearInterval(timerRef.current);
    };
  }, [attemptId, navigate, testId]);

  // Audio element sahifaga chizilgandan keyingina manba ulanadi. Bu sekin
  // kompyuterlarda audio ref hali tayyor bo'lmay qoladigan holatni bartaraf etadi.
  useEffect(() => {
    if (stage !== 'testing' || !audioPath || !audioRef.current) return undefined;

    const audioEl = audioRef.current;
    let disposed = false;
    audioEl.src = mediaUrl(audioPath);
    audioEl.preload = 'auto';

    const markPlaying = () => {
      if (disposed) return;
      setAudioNeedsStart(false);
      setAudioReadyToRun(true);
      setAudioStatus(savedAudioPosition > 0
        ? 'Listening restored — audio continues from the saved position.'
        : 'Audio is playing... Listen carefully.');
    };

    const tryToPlay = async () => {
      if (disposed) return;
      try {
        await audioEl.play();
        markPlaying();
      } catch {
        if (disposed) return;
        setAudioNeedsStart(true);
        setAudioStatus('Your browser blocked automatic audio. Press Start audio once.');
      }
    };

    const handleMetadata = () => {
      const maximum = Number.isFinite(audioEl.duration)
        ? Math.max(0, audioEl.duration - 0.25)
        : savedAudioPosition;
      audioEl.currentTime = Math.min(savedAudioPosition, maximum);
      tryToPlay();
    };
    const handleEnded = () => {
      setAudioNeedsStart(false);
      setAudioReadyToRun(true);
      setAudioStatus('Audio has finished. Review your answers.');
    };
    const handleError = () => {
      setAudioNeedsStart(true);
      setAudioStatus('Audio could not be loaded. Check that the backend audio link opens.');
    };

    audioEl.addEventListener('loadedmetadata', handleMetadata, { once: true });
    audioEl.addEventListener('playing', markPlaying);
    audioEl.addEventListener('ended', handleEnded);
    audioEl.addEventListener('error', handleError);
    audioEl.load();

    return () => {
      disposed = true;
      audioEl.removeEventListener('loadedmetadata', handleMetadata);
      audioEl.removeEventListener('playing', markPlaying);
      audioEl.removeEventListener('ended', handleEnded);
      audioEl.removeEventListener('error', handleError);
    };
  }, [audioPath, savedAudioPosition, stage]);

  useEffect(() => {
    if (stage !== 'testing' || !audioReadyToRun) return undefined;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          window.clearInterval(timerRef.current);
          finishListening();
          return 0;
        }
        return previous - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerRef.current);
  }, [audioReadyToRun, finishListening, stage]);

  useEffect(() => {
    if (stage !== 'testing') return undefined;
    const persist = () => saveAttemptProgress(attemptId, {
      current_section: 'listening',
      current_part: currentPartRef.current,
      listening_answers: answersRef.current,
      listening_time_left: timeLeftRef.current,
      audio_position: audioRef.current?.currentTime || 0,
    }).catch(() => {});
    const interval = window.setInterval(persist, 10000);
    const saveWhenHidden = () => { if (document.visibilityState === 'hidden') persist(); };
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', saveWhenHidden);
      persist();
    };
  }, [attemptId, stage]);

  useEffect(() => {
    if (stage !== 'testing') return undefined;
    const timeout = window.setTimeout(() => {
      saveAttemptProgress(attemptId, {
        current_section: 'listening',
        current_part: currentPart,
        listening_answers: answers,
        listening_time_left: timeLeftRef.current,
        audio_position: audioRef.current?.currentTime || 0,
      }).catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [answers, attemptId, currentPart, stage]);

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function handleNoteChange(number, value) {
    setAnswers((prev) => ({ ...prev, [number]: value }));
  }

  function handleSingleChange(number, letter) {
    setAnswers((prev) => ({ ...prev, [number]: letter }));
  }

  function handleMultiChange(groupKey, arr) {
    setAnswers((prev) => ({ ...prev, [groupKey]: arr }));

    const [n1, n2] = groupKey.split('-').map(Number);
    setAnswers((prev) => ({
      ...prev,
      [n1]: arr[0] || '',
      [n2]: arr[1] || '',
    }));
  }

  function handleMatchChange(number, value) {
    setAnswers((prev) => ({ ...prev, [number]: value }));
  }

  async function handleManualAudioStart() {
    const audioEl = audioRef.current;
    if (!audioEl) return;
    try {
      await audioEl.play();
      setAudioNeedsStart(false);
      setAudioReadyToRun(true);
      setAudioStatus(savedAudioPosition > 0
        ? 'Listening restored — audio continues from the saved position.'
        : 'Audio is playing... Listen carefully.');
    } catch {
      setAudioStatus('Audio still cannot start. Open the backend audio link and allow sound in the browser.');
    }
  }

  async function handleTransitionComplete() {
    setSubmitting(true);
    try {
      await api.post(`/attempts/${attemptId}/submit`, { section: 'listening', answers });
      navigate(`/test/${testId}/attempt/${attemptId}/reading`);
    } catch (err) {
      alert('Something went wrong while submitting your answers. Please try again.');
      setSubmitting(false);
    }
  }

  function isPartComplete(partNum) {
    const ranges = {
      1: [1, 10], 2: [11, 20], 3: [21, 30], 4: [31, 40],
    };
    const [start, end] = ranges[partNum];
    for (let i = start; i <= end; i++) {
      if (answers[i]) return true;
    }
    return false;
  }

  function goNextPart() {
    if (currentPart < 4) {
      setCurrentPart((part) => part + 1);
    }
  }

  function goToPart(n) {
    setCurrentPart(n);
  }

  if (stage === 'loading') {
    return (
      <div className="loading-screen">
        <div className="brand-eyebrow">AL-AZIZ · IELTS MOCK TEST</div>
        <div className="brand-title">Preparing test...</div>
        {loadError && <div className="error-text">{loadError}</div>}
      </div>
    );
  }

  if (stage === 'transition') {
    return (
      <TransitionScreen
        seconds={30}
        onComplete={handleTransitionComplete}
        submitting={submitting}
      />
    );
  }

  return (
    <div className="test-screen" ref={testTopRef}>
      <ExamLockOverlay visible={needsFullscreen} onRestore={restoreFullscreen} />
      <audio ref={audioRef} preload="auto" playsInline style={{ display: 'none' }} />

      <div className="top-bar">
        <div className="top-bar-left">
          <div className="logo-dot" />
          <div>
            <div className="top-bar-title">LISTENING · {mockTitle(testNumber || testId)}</div>
            <div className="top-bar-sub">Part {currentPart} / 4</div>
          </div>
        </div>
        <div className="top-bar-actions"><ExamFullscreenButton /><div className={`timer-box ${timeLeft <= 300 ? 'low-time' : ''}`}>
          <div>
            <div className="timer-label">Time remaining</div>
            <div className="timer-value">{formatTime(timeLeft)}</div>
          </div>
        </div></div>
      </div>

      <div className="test-body">
        <div className="audio-status">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
          </svg>
          <div className="audio-status-text"><b>{audioStatus}</b></div>
          {audioNeedsStart && (
            <button type="button" className="audio-start-btn" onClick={handleManualAudioStart}>
              Start audio
            </button>
          )}
        </div>

        <div className="listening-part-stage" key={`part-${currentPart}`}>
        {testNumber === 6 ? (
          <>
            {currentPart === 1 && <Mock6Part1 answers={answers} onChange={handleNoteChange} />}
            {currentPart === 2 && <Mock6Part2 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 3 && <Mock6Part3 answers={answers} onChangeSingle={handleSingleChange} onChangeMulti={handleMultiChange} />}
            {currentPart === 4 && <Mock6Part4 answers={answers} onChange={handleNoteChange} />}
          </>
        ) : testNumber === 5 ? (
          <>
            {currentPart === 1 && <Mock5Part1 answers={answers} onChange={handleNoteChange} />}
            {currentPart === 2 && <Mock5Part2 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 3 && <Mock5Part3 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 4 && <Mock5Part4 answers={answers} onChange={handleNoteChange} />}
          </>
        ) : testNumber === 4 ? (
          <>
            {currentPart === 1 && <Mock4Part1 answers={answers} onChange={handleNoteChange} />}
            {currentPart === 2 && <Mock4Part2 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 3 && <Mock4Part3 answers={answers} onChangeMulti={handleMultiChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 4 && <Mock4Part4 answers={answers} onChange={handleNoteChange} />}
          </>
        ) : testNumber === 3 ? (
          <>
            {currentPart === 1 && <Mock3Part1 answers={answers} onChange={handleNoteChange} />}
            {currentPart === 2 && <Mock3Part2 answers={answers} onChangeSingle={handleSingleChange} onChangeMulti={handleMultiChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 3 && <Mock3Part3 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 4 && <Mock3Part4 answers={answers} onChange={handleNoteChange} />}
          </>
        ) : testNumber === 2 ? (
          <>
            {currentPart === 1 && <Mock2Part1 answers={answers} onChange={handleNoteChange} />}
            {currentPart === 2 && <Mock2Part2 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 3 && <Mock2Part3 answers={answers} onChangeSingle={handleSingleChange} onChangeMulti={handleMultiChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 4 && <Mock2Part4 answers={answers} onChange={handleNoteChange} />}
          </>
        ) : (
          <>
            {currentPart === 1 && <Part1 answers={answers} onChange={handleNoteChange} />}
            {currentPart === 2 && <Part2 answers={answers} onChangeSingle={handleSingleChange} onChangeMulti={handleMultiChange} />}
            {currentPart === 3 && <Part3 answers={answers} onChangeSingle={handleSingleChange} onChangeMatch={handleMatchChange} />}
            {currentPart === 4 && <Part4 answers={answers} onChange={handleNoteChange} />}
          </>
        )}
        </div>
      </div>

      <div className="bottom-nav">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            className={`part-nav-btn ${currentPart === n ? 'current' : ''} ${isPartComplete(n) ? 'complete' : ''}`}
            onClick={() => goToPart(n)}
          >
            <span>{n}</span>
            <span className="pnb-label">Part {n}</span>
          </button>
        ))}

        {currentPart < 4 ? (
          <button className="next-btn" onClick={goNextPart}>
            Next →
          </button>
        ) : (
          <button className="next-btn finish-btn" onClick={finishListening}>
            Finish Listening →
          </button>
        )}
      </div>
    </div>
  );
}
