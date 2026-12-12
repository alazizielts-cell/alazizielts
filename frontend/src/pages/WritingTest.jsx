import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { attemptRoute, loadAttemptProgress, saveAttemptProgress } from '../api/attemptProgress';
import ExamFullscreenButton from '../components/ExamFullscreenButton';
import ExamLockOverlay from '../components/ExamLockOverlay';
import { useExamLockdown } from '../api/examLockdown';
import TextAnnotationToolbar, { clearAttemptAnnotations } from '../components/TextAnnotationToolbar';
import '../styles/test.css';
import '../styles/reading.css';
import '../styles/writing.css';
import { mockTitle } from '../api/mockTitle';

const WRITING_SECONDS = 60 * 60;

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export default function WritingTest() {
  const { testId, attemptId } = useParams();
  const navigate = useNavigate();
  const { needsFullscreen, restoreFullscreen } = useExamLockdown(true);

  const [currentTask, setCurrentTask] = useState(1);
  const [task1Text, setTask1Text] = useState('');
  const [task2Text, setTask2Text] = useState('');
  const [timeLeft, setTimeLeft] = useState(WRITING_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [testNumber, setTestNumber] = useState(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [writingPrompts, setWritingPrompts] = useState({ task1: '', task2: '' });

  const timerRef = useRef(null);
  const finishedRef = useRef(false);
  const textsRef = useRef({ task1: '', task2: '' });
  const currentTaskRef = useRef(1);
  const timeLeftRef = useRef(WRITING_SECONDS);

  useEffect(() => {
    textsRef.current = { task1: task1Text, task2: task2Text };
  }, [task1Text, task2Text]);
  useEffect(() => { currentTaskRef.current = currentTask; }, [currentTask]);
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);

  useEffect(() => {
    Promise.all([
      api.get(`/tests/${testId}/writing-prompts`),
      loadAttemptProgress(attemptId),
    ])
      .then(([testResponse, savedAttempt]) => {
        if (savedAttempt.status === 'completed' || savedAttempt.progress.current_section !== 'writing') {
          navigate(attemptRoute({ ...savedAttempt, attempt_id: Number(attemptId) }), { replace: true });
          return;
        }
        const saved = savedAttempt.progress;
        setTestNumber(Number(testResponse.data.test.test_number));
        setWritingPrompts(testResponse.data.prompts || { task1: '', task2: '' });
        setTask1Text(saved.writing_task1_text || '');
        setTask2Text(saved.writing_task2_text || '');
        setCurrentTask(Math.max(1, Math.min(2, Number(saved.current_part) || 1)));
        setTimeLeft(Number.isFinite(saved.writing_time_left) ? saved.writing_time_left : WRITING_SECONDS);
        setReady(true);
      })
      .catch((error) => {
        setLoadError(error.response?.data?.error || 'Could not load the Writing test. Continue with your recovery code or check the backend connection.');
        setReady(false);
      });
  }, [attemptId, navigate, testId]);

  const finishWriting = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearInterval(timerRef.current);
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await api.post(`/attempts/${attemptId}/submit-writing`, {
        task1_text: textsRef.current.task1,
        task2_text: textsRef.current.task2,
      }, { timeout: 120000 }); // AI grading can take longer when a whole group submits at once
      clearAttemptAnnotations(attemptId);
      navigate(`/result/${attemptId}`, { state: res.data });
    } catch (err) {
      setSubmitError('Something went wrong while submitting your answers. Please try again.');
      setSubmitting(false);
      finishedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, navigate]);

  useEffect(() => {
    if (!ready) return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          finishWriting();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (!ready) return undefined;
    const persist = () => {
      if (finishedRef.current) return;
      saveAttemptProgress(attemptId, {
        current_section: 'writing',
        current_part: currentTaskRef.current,
        writing_task1_text: textsRef.current.task1,
        writing_task2_text: textsRef.current.task2,
        writing_time_left: timeLeftRef.current,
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
  }, [attemptId, ready]);

  useEffect(() => {
    if (!ready) return undefined;
    const timeout = window.setTimeout(() => {
      if (finishedRef.current) return;
      saveAttemptProgress(attemptId, {
        current_section: 'writing',
        current_part: currentTask,
        writing_task1_text: task1Text,
        writing_task2_text: task2Text,
        writing_time_left: timeLeftRef.current,
      }).catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timeout);
  }, [attemptId, currentTask, ready, task1Text, task2Text]);

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  const promptPanelRef = useRef(null);
  const answerPanelRef = useRef(null);

  useEffect(() => {
    if (promptPanelRef.current) promptPanelRef.current.scrollTop = 0;
    if (answerPanelRef.current) answerPanelRef.current.scrollTop = 0;
  }, [currentTask]);

  function goNextTask() {
    if (currentTask < 2) setCurrentTask(2);
  }

  function goToTask(n) {
    setCurrentTask(n);
  }

  const task1Words = countWords(task1Text);
  const task2Words = countWords(task2Text);

  if (!ready || !testNumber) {
    return (
      <div className="loading-screen">
        <div className="brand-title">{loadError ? 'Writing could not be loaded' : 'Preparing Writing...'}</div>
        {loadError && <><div className="error-text">{loadError}</div><button className="start-btn" onClick={() => window.location.reload()}>Retry</button></>}
      </div>
    );
  }

  return (
    <div className="writing-screen">
      <ExamLockOverlay visible={needsFullscreen} onRestore={restoreFullscreen} />
      <div className="top-bar">
        <div className="top-bar-left">
          <div className="logo-dot" />
          <div>
            <div className="top-bar-title">WRITING · {mockTitle(testNumber || testId)}</div>
            <div className="top-bar-sub">Task {currentTask} / 2</div>
          </div>
        </div>
        <div className="top-bar-actions"><ExamFullscreenButton /><div className={`timer-box ${timeLeft <= 300 ? 'low-time' : ''}`}>
          <div>
            <div className="timer-label">Time remaining</div>
            <div className="timer-value">{formatTime(timeLeft)}</div>
          </div>
        </div></div>
      </div>

      <TextAnnotationToolbar containerRef={promptPanelRef} storageKey={`ielts_writing_annotations_${attemptId}_${testNumber}_${currentTask}`} />
      <div className="writing-body">
        <div className="prompt-panel" ref={promptPanelRef} key={`prompt-${testNumber}-${currentTask}`}>
          {currentTask === 1 ? (testNumber === 6 ? (
            <>
              <div className="passage-tag">WRITING TASK 1</div>
              <div className="passage-instruction">You should spend about 20 minutes on this task.</div>
              <div className="task-prompt-box mock4-writing-prompt">
                <p><b><em>{writingPrompts.task1}</em></b></p>
              </div>
              <div className="passage-instruction">Write at least 150 words.</div>
              <div className="task-image-wrap mock4-writing-chart">
                <img src="/writing/test6-snow-depth-chart.png" alt="Bar chart of average snow depth by month, November to April, at a ski resort in Canada over three years" />
              </div>
            </>
          ) : testNumber === 5 ? (
            <>
              <div className="passage-tag">WRITING TASK 1</div>
              <div className="passage-instruction">You should spend about 20 minutes on this task.</div>
              <div className="task-prompt-box mock4-writing-prompt">
                <p><b><em>{writingPrompts.task1}</em></b></p>
              </div>
              <div className="passage-instruction">Write at least 150 words.</div>
              <div className="task-image-wrap mock4-writing-chart">
                <img src="/writing/test5-australia-car-sales.png" alt="Pie charts of new car sales in Australia in April 1994, 2004 and 2013: SUVs, sedans and others" />
              </div>
            </>
          ) : testNumber === 4 ? (
            <>
              <div className="passage-tag">WRITING TASK 1</div>
              <div className="passage-instruction">You should spend about 20 minutes on this task.</div>
              <div className="task-prompt-box mock4-writing-prompt">
                <p><b><em>{writingPrompts.task1}</em></b></p>
              </div>
              <div className="passage-instruction">Write at least 150 words.</div>
              <div className="task-image-wrap mock4-writing-chart">
                <img src="/writing/test4-shop-closures-openings.png" alt="Number of shop closures and openings from 2011 to 2018 line graph" />
              </div>
            </>
          ) : testNumber === 3 ? (
            <>
              <div className="passage-tag">WRITING TASK 1</div>
              <div className="passage-instruction">You should spend about 20 minutes on this task.</div>
              <div className="task-prompt-box mock3-writing-prompt">
                <p><b><em>{writingPrompts.task1}</em></b></p>
              </div>
              <div className="passage-instruction">Write at least 150 words.</div>
              <div className="task-image-wrap mock3-writing-chart">
                <img src="/writing/test3-weekly-spending-chart.png" alt="Average weekly spending by families in 1968 and 2018 bar chart" />
              </div>
            </>
          ) : testNumber === 2 ? (
            <>
              <div className="passage-tag">WRITING TASK 1</div>
              <div className="task-image-wrap mock2-writing-image">
                <img src="/writing/test2-police-budget.png" alt="Police Budget 2017–2018 table and pie charts" />
              </div>
            </>
          ) : (
            <>
              <div className="passage-tag">WRITING TASK 1</div>
              <div className="passage-instruction">You should spend about 20 minutes on this task.</div>
              <div className="task-prompt-box">
                <p>{writingPrompts.task1}</p>
              </div>
              <div className="task-image-wrap">
                <img src="/writing/task1-maps.png" alt="Norbiton industrial area now and planned future development maps" />
              </div>
              <div className="passage-instruction" style={{ marginTop: 4 }}>Write at least 150 words.</div>
            </>
          )) : (testNumber === 5 || testNumber === 6 ? (
            <>
              <div className="passage-tag">WRITING TASK 2</div>
              <div className="passage-instruction">You should spend about 40 minutes on this task.</div>
              <div className="passage-instruction mock4-writing-topic">Write about the following topic:</div>
              <div className="task-prompt-box mock4-writing-prompt">
                <p><b><em>{writingPrompts.task2}</em></b></p>
              </div>
              <div className="passage-instruction mock4-writing-reason">Give reasons for your answer and include any relevant examples from your own knowledge or experience.</div>
              <div className="passage-instruction">Write at least 250 words.</div>
            </>
          ) : testNumber === 4 ? (
            <>
              <div className="passage-tag">WRITING TASK 2</div>
              <div className="passage-instruction">You should spend about 40 minutes on this task.</div>
              <div className="passage-instruction mock4-writing-topic">Write about the following topic:</div>
              <div className="task-prompt-box mock4-writing-prompt">
                <p><b><em>{writingPrompts.task2}</em></b></p>
              </div>
              <div className="passage-instruction mock4-writing-reason">Give reasons for your answer and include any relevant examples from your own knowledge or experience.</div>
              <div className="passage-instruction">Write at least 250 words.</div>
            </>
          ) : testNumber === 3 ? (
            <>
              <div className="passage-tag">WRITING TASK 2</div>
              <div className="passage-instruction">You should spend about 40 minutes on this task.</div>
              <div className="passage-instruction mock3-writing-topic">Write about the following topic:</div>
              <div className="task-prompt-box mock3-writing-prompt">
                <p><b><em>{writingPrompts.task2}</em></b></p>
              </div>
              <div className="passage-instruction mock3-writing-reason">Give reasons for your answer and include any relevant examples from your own knowledge or experience.</div>
              <div className="passage-instruction">Write at least 250 words.</div>
            </>
          ) : testNumber === 2 ? (
            <>
              <div className="passage-tag">WRITING TASK 2</div>
              <div className="passage-instruction">You should spend about 40 minutes on this task.</div>
              <div className="task-prompt-box">
                <p><b><em>{writingPrompts.task2}</em></b></p>
              </div>
              <div className="passage-instruction" style={{ marginTop: 4 }}>Write at least 250 words.</div>
            </>
          ) : (
            <>
              <div className="passage-tag">WRITING TASK 2</div>
              <div className="passage-instruction">You should spend about 40 minutes on this task.</div>
              <div className="task-prompt-box">
                <p>{writingPrompts.task2}</p>
              </div>
              <div className="passage-instruction" style={{ marginTop: 4 }}>Write at least 250 words.</div>
            </>
          ))}
        </div>

        <div className="answer-panel" ref={answerPanelRef}>
          {currentTask === 1 ? (
            <>
              <div className="word-count-row">
                <span className={`word-count ${task1Words >= 150 ? 'enough' : task1Words > 0 ? 'low' : ''}`}>
                  {task1Words} words {task1Words < 150 ? '(150 minimum)' : '✓'}
                </span>
                <span className="task-time-hint">Suggested time: 20 minutes</span>
              </div>
              <textarea
                className="task-textarea"
                placeholder="Write your response here..."
                value={task1Text}
                onChange={(e) => setTask1Text(e.target.value)}
                autoFocus
              />
            </>
          ) : (
            <>
              <div className="word-count-row">
                <span className={`word-count ${task2Words >= 250 ? 'enough' : task2Words > 0 ? 'low' : ''}`}>
                  {task2Words} words {task2Words < 250 ? '(250 minimum)' : '✓'}
                </span>
                <span className="task-time-hint">Suggested time: 40 minutes</span>
              </div>
              <textarea
                className="task-textarea"
                placeholder="Write your response here..."
                value={task2Text}
                onChange={(e) => setTask2Text(e.target.value)}
                autoFocus
              />
            </>
          )}
        </div>
      </div>

      {submitError && (
        <div style={{ position: 'fixed', bottom: 80, left: 0, right: 0, textAlign: 'center', color: 'var(--danger)', fontSize: 13, fontWeight: 600 }}>
          {submitError}
        </div>
      )}

      <div className="bottom-nav">
        {[1, 2].map((n) => (
          <button
            key={n}
            className={`part-nav-btn ${currentTask === n ? 'current' : ''} ${(n === 1 ? task1Words > 0 : task2Words > 0) ? 'complete' : ''}`}
            onClick={() => goToTask(n)}
          >
            <span>{n}</span>
            <span className="pnb-label">Task {n}</span>
          </button>
        ))}

        {currentTask === 1 ? (
          <button className="next-btn" onClick={goNextTask}>
            Next →
          </button>
        ) : (
          <button className="next-btn finish-btn" onClick={finishWriting} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Finish Writing →'}
          </button>
        )}
      </div>
    </div>
  );
}
