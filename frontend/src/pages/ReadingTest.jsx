import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { attemptRoute, loadAttemptProgress, saveAttemptProgress } from '../api/attemptProgress';
import ReadingPassage1 from '../components/reading/ReadingPassage1';
import ReadingPassage2 from '../components/reading/ReadingPassage2';
import ReadingPassage3 from '../components/reading/ReadingPassage3';
import ReadingPart1 from '../components/reading/ReadingPart1Questions';
import ReadingPart2 from '../components/reading/ReadingPart2Questions';
import ReadingPart3 from '../components/reading/ReadingPart3Questions';
import { Mock2ReadingPassage1, Mock2ReadingPassage2, Mock2ReadingPassage3 } from '../components/mock2/Mock2ReadingPassages';
import { Mock2ReadingPart1, Mock2ReadingPart2, Mock2ReadingPart3 } from '../components/mock2/Mock2ReadingQuestions';
import { Mock3ReadingPassage1, Mock3ReadingPassage2, Mock3ReadingPassage3 } from '../components/mock3/Mock3ReadingPassages';
import { Mock3ReadingPart1, Mock3ReadingPart2, Mock3ReadingPart3 } from '../components/mock3/Mock3ReadingQuestions';
import { Mock4ReadingPassage1, Mock4ReadingPassage2, Mock4ReadingPassage3 } from '../components/mock4/Mock4ReadingPassages';
import { Mock4ReadingPart1, Mock4ReadingPart2, Mock4ReadingPart3 } from '../components/mock4/Mock4ReadingQuestions';
import { Mock5ReadingPassage1, Mock5ReadingPassage2, Mock5ReadingPassage3 } from '../components/mock5/Mock5ReadingPassages';
import { Mock5ReadingPart1, Mock5ReadingPart2, Mock5ReadingPart3 } from '../components/mock5/Mock5ReadingQuestions';
import { Mock6ReadingPassage1, Mock6ReadingPassage2, Mock6ReadingPassage3 } from '../components/mock6/Mock6ReadingPassages';
import { Mock6ReadingPart1, Mock6ReadingPart2, Mock6ReadingPart3 } from '../components/mock6/Mock6ReadingQuestions';
import { mockTitle } from '../api/mockTitle';
import TransitionScreen from '../components/TransitionScreen';
import ExamFullscreenButton from '../components/ExamFullscreenButton';
import ExamLockOverlay from '../components/ExamLockOverlay';
import { useExamLockdown } from '../api/examLockdown';
import TextAnnotationToolbar from '../components/TextAnnotationToolbar';
import '../styles/test.css';
import '../styles/reading.css';

const READING_SECONDS = 60 * 60;

export default function ReadingTest() {
  const { testId, attemptId } = useParams();
  const navigate = useNavigate();
  const { needsFullscreen, restoreFullscreen } = useExamLockdown(true);

  const [stage, setStage] = useState('loading'); // loading -> testing -> transition
  const [currentPassage, setCurrentPassage] = useState(1);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(READING_SECONDS);
  const [submitError, setSubmitError] = useState('');
  const [testNumber, setTestNumber] = useState(null);
  const [loadError, setLoadError] = useState('');

  const timerRef = useRef(null);
  const finishedRef = useRef(false);
  const answersRef = useRef(answers);
  const currentPassageRef = useRef(1);
  const timeLeftRef = useRef(READING_SECONDS);
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { currentPassageRef.current = currentPassage; }, [currentPassage]);
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);

  useEffect(() => {
    Promise.all([
      api.get(`/tests/${testId}/questions?section=reading`),
      loadAttemptProgress(attemptId),
    ])
      .then(([testResponse, savedAttempt]) => {
        if (savedAttempt.status === 'completed' || savedAttempt.progress.current_section !== 'reading') {
          navigate(attemptRoute({ ...savedAttempt, attempt_id: Number(attemptId) }), { replace: true });
          return;
        }
        const saved = savedAttempt.progress;
        setTestNumber(Number(testResponse.data.test.test_number));
        setAnswers(saved.reading_answers || {});
        setCurrentPassage(Math.max(1, Math.min(3, Number(saved.current_part) || 1)));
        setTimeLeft(Number.isFinite(saved.reading_time_left) ? saved.reading_time_left : READING_SECONDS);
        setStage('testing');
      })
      .catch(() => setLoadError('Could not load the Reading test.'));
  }, [attemptId, navigate, testId]);

  const finishReading = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearInterval(timerRef.current);
    setSubmitError('');
    try {
      await api.post(`/attempts/${attemptId}/submit`, { section: 'reading', answers: answersRef.current });
      setStage('transition');
    } catch (err) {
      setSubmitError('Something went wrong while submitting your answers. Please try again.');
      finishedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  useEffect(() => {
    if (stage !== 'testing') return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          finishReading();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    if (stage !== 'testing') return undefined;
    const persist = () => {
      // Finish Reading backendda current_section'ni writing qiladi. Shu paytdan
      // keyin kechikib kelgan autosave uni yana readingga qaytarmasligi kerak.
      if (finishedRef.current) return;
      saveAttemptProgress(attemptId, {
        current_section: 'reading',
        current_part: currentPassageRef.current,
        reading_answers: answersRef.current,
        reading_time_left: timeLeftRef.current,
      }).catch(() => {});
    };
    const interval = window.setInterval(persist, 10000);
    const saveWhenHidden = () => { if (document.visibilityState === 'hidden') persist(); };
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', saveWhenHidden);
      if (!finishedRef.current) persist();
    };
  }, [attemptId, stage]);

  useEffect(() => {
    if (stage !== 'testing') return undefined;
    const timeout = window.setTimeout(() => {
      if (finishedRef.current) return;
      saveAttemptProgress(attemptId, {
        current_section: 'reading',
        current_part: currentPassage,
        reading_answers: answers,
        reading_time_left: timeLeftRef.current,
      }).catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [answers, attemptId, currentPassage, stage]);

  async function handleTransitionToWriting() {
    // Backend allaqachon writingga o'tkazadi; bu PATCH esa eski/kechikkan
    // autosave so'rovi bo'lsa ham yo'nalishni yakuniy marta mustahkamlaydi.
    await saveAttemptProgress(attemptId, {
      current_section: 'writing',
      current_part: 1,
    }).catch(() => {});
    navigate(`/test/${testId}/attempt/${attemptId}/writing`, { replace: true });
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function handleNoteChange(number, value) {
    setAnswers((prev) => ({ ...prev, [number]: value }));
  }
  function handleTfngChange(number, value) {
    setAnswers((prev) => ({ ...prev, [number]: value }));
  }
  function handleMatchChange(number, value) {
    setAnswers((prev) => ({ ...prev, [number]: value }));
  }
  function handleSingleChange(number, letter) {
    setAnswers((prev) => ({ ...prev, [number]: letter }));
  }
  function handleMultiChange(groupKey, arr) {
    setAnswers((prev) => ({ ...prev, [groupKey]: arr }));
    const [n1, n2] = groupKey.split('-').map(Number);
    setAnswers((prev) => ({ ...prev, [n1]: arr[0] || '', [n2]: arr[1] || '' }));
  }

  function isPassageComplete(p) {
    const ranges = testNumber === 6
      ? { 1: [1, 13], 2: [14, 27], 3: [28, 40] }
      : { 1: [1, 13], 2: [14, 26], 3: [27, 40] };
    const [start, end] = ranges[p];
    for (let i = start; i <= end; i++) {
      if (answers[i]) return true;
    }
    return false;
  }

  const passagePanelRef = useRef(null);
  const questionsPanelRef = useRef(null);

  useEffect(() => {
    if (passagePanelRef.current) passagePanelRef.current.scrollTop = 0;
    if (questionsPanelRef.current) questionsPanelRef.current.scrollTop = 0;
  }, [currentPassage]);

  function goNextPassage() {
    if (currentPassage < 3) {
      setCurrentPassage(currentPassage + 1);
    }
  }

  function goToPassage(n) {
    setCurrentPassage(n);
  }

  if (stage === 'transition') {
    return (
      <TransitionScreen
        seconds={30}
        onComplete={handleTransitionToWriting}
        submitting={false}
        finishedLabel="Reading"
        nextLabel="Writing"
      />
    );
  }

  if (stage === 'loading' || !testNumber) {
    return <div className="loading-screen"><div className="brand-title">Preparing Reading...</div>{loadError && <div className="error-text">{loadError}</div>}</div>;
  }

  return (
    <div className="reading-screen">
      <ExamLockOverlay visible={needsFullscreen} onRestore={restoreFullscreen} />
      <div className="top-bar">
        <div className="top-bar-left">
          <div className="logo-dot" />
          <div>
            <div className="top-bar-title">READING · {mockTitle(testNumber)}</div>
            <div className="top-bar-sub">Passage {currentPassage} / 3</div>
          </div>
        </div>
        <div className="top-bar-actions"><ExamFullscreenButton /><div className={`timer-box ${timeLeft <= 300 ? 'low-time' : ''}`}>
          <div>
            <div className="timer-label">Time remaining</div>
            <div className="timer-value">{formatTime(timeLeft)}</div>
          </div>
        </div></div>
      </div>

      <TextAnnotationToolbar containerRef={passagePanelRef} storageKey={`ielts_annotations_${attemptId}_${testNumber}_${currentPassage}`} />
      <div className="reading-body">
        <div className="passage-panel" ref={passagePanelRef} key={`passage-${testNumber}-${currentPassage}`}>
          {testNumber === 6 ? (
            <>{currentPassage === 1 && <Mock6ReadingPassage1 />}{currentPassage === 2 && <Mock6ReadingPassage2 />}{currentPassage === 3 && <Mock6ReadingPassage3 />}</>
          ) : testNumber === 5 ? (
            <>{currentPassage === 1 && <Mock5ReadingPassage1 />}{currentPassage === 2 && <Mock5ReadingPassage2 />}{currentPassage === 3 && <Mock5ReadingPassage3 />}</>
          ) : testNumber === 4 ? (
            <>{currentPassage === 1 && <Mock4ReadingPassage1 />}{currentPassage === 2 && <Mock4ReadingPassage2 />}{currentPassage === 3 && <Mock4ReadingPassage3 />}</>
          ) : testNumber === 3 ? (
            <>{currentPassage === 1 && <Mock3ReadingPassage1 />}{currentPassage === 2 && <Mock3ReadingPassage2 />}{currentPassage === 3 && <Mock3ReadingPassage3 />}</>
          ) : testNumber === 2 ? (
            <>{currentPassage === 1 && <Mock2ReadingPassage1 />}{currentPassage === 2 && <Mock2ReadingPassage2 />}{currentPassage === 3 && <Mock2ReadingPassage3 />}</>
          ) : (
            <>{currentPassage === 1 && <ReadingPassage1 />}{currentPassage === 2 && <ReadingPassage2 />}{currentPassage === 3 && <ReadingPassage3 />}</>
          )}
        </div>

        <div className="questions-panel" ref={questionsPanelRef}>
          {currentPassage === 1 && (testNumber === 6 ? (
            <Mock6ReadingPart1 answers={answers} onNoteChange={handleNoteChange} onTfngChange={handleTfngChange} />
          ) : testNumber === 5 ? (
            <Mock5ReadingPart1 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} />
          ) : testNumber === 4 ? (
            <Mock4ReadingPart1 answers={answers} onNoteChange={handleNoteChange} onTfngChange={handleTfngChange} />
          ) : testNumber === 3 ? (
            <Mock3ReadingPart1 answers={answers} onNoteChange={handleNoteChange} onTfngChange={handleTfngChange} />
          ) : testNumber === 2 ? (
            <Mock2ReadingPart1 answers={answers} onNoteChange={handleNoteChange} onTfngChange={handleTfngChange} />
          ) : (
            <ReadingPart1
              answers={answers}
              onNoteChange={handleNoteChange}
              onTfngChange={handleTfngChange}
            />
          ))}
          {currentPassage === 2 && (testNumber === 6 ? (
            <Mock6ReadingPart2 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} onTfngChange={handleTfngChange} />
          ) : testNumber === 5 ? (
            <Mock5ReadingPart2 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} onTfngChange={handleTfngChange} />
          ) : testNumber === 4 ? (
            <Mock4ReadingPart2 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} onMultiChange={handleMultiChange} />
          ) : testNumber === 3 ? (
            <Mock3ReadingPart2 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} onMultiChange={handleMultiChange} />
          ) : testNumber === 2 ? (
            <Mock2ReadingPart2 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} />
          ) : (
            <ReadingPart2
              answers={answers}
              onNoteChange={handleNoteChange}
              onMatchChange={handleMatchChange}
              onMultiChange={handleMultiChange}
            />
          ))}
          {currentPassage === 3 && (testNumber === 6 ? (
            <Mock6ReadingPart3 answers={answers} onMatchChange={handleMatchChange} onSingleChange={handleSingleChange} />
          ) : testNumber === 5 ? (
            <Mock5ReadingPart3 answers={answers} onMatchChange={handleMatchChange} onTfngChange={handleTfngChange} onSingleChange={handleSingleChange} />
          ) : testNumber === 4 ? (
            <Mock4ReadingPart3 answers={answers} onNoteChange={handleNoteChange} onMatchChange={handleMatchChange} onTfngChange={handleTfngChange} />
          ) : testNumber === 3 ? (
            <Mock3ReadingPart3 answers={answers} onMatchChange={handleMatchChange} onTfngChange={handleTfngChange} onSingleChange={handleSingleChange} />
          ) : testNumber === 2 ? (
            <Mock2ReadingPart3 answers={answers} onMatchChange={handleMatchChange} onTfngChange={handleTfngChange} onSingleChange={handleSingleChange} />
          ) : (
            <ReadingPart3
              answers={answers}
              onMatchChange={handleMatchChange}
              onTfngChange={handleTfngChange}
              onSingleChange={handleSingleChange}
            />
          ))}
        </div>
      </div>

      {submitError && (
        <div style={{ position: 'fixed', bottom: 80, left: 0, right: 0, textAlign: 'center', color: 'var(--danger)', fontSize: 13, fontWeight: 600 }}>
          {submitError}
        </div>
      )}

      <div className="bottom-nav">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            className={`part-nav-btn ${currentPassage === n ? 'current' : ''} ${isPassageComplete(n) ? 'complete' : ''}`}
            onClick={() => goToPassage(n)}
          >
            <span>{n}</span>
            <span className="pnb-label">Passage {n}</span>
          </button>
        ))}

        {currentPassage < 3 ? (
          <button className="next-btn" onClick={goNextPassage}>
            Next →
          </button>
        ) : (
          <button className="next-btn finish-btn" onClick={finishReading}>
            Finish Reading →
          </button>
        )}
      </div>
    </div>
  );
}
