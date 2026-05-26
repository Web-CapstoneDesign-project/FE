import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Icon } from '@iconify/react';
import '../../styles/problem.scss';
import QuestionCard from './QuestionCard';
import OptionList from './OptionList';
import ProgressBar from './ProgressBar';
import {
  finishSession,
  getCurrentProblem,
  getNextProblem,
  getSessionResult,
  submitAnswer,
  subjectLabel,
  studyModeLabel,
  toUiDifficulty,
  toUiStudyMode,
  toUiSubjectCode,
} from '../../services/learningSession';
import { appendStudyHistory, createHistoryEntryFromSessionResult } from '../../services/studyHistory';

const CONTINUE_STUDY_KEY = 'continueStudy';

function formatClock(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function buildAlreadySubmittedState(problem) {
  const currentOrder = Number(problem?.currentProblemOrder || 0);
  const total = Number(problem?.totalProblemCount || 0);

  return {
    alreadySubmitted: true,
    correct: null,
    selectedChoiceNumber: null,
    correctChoiceNumber: null,
    explanation: null,
    nextProblemAvailable: total > 0 && currentOrder < total,
    currentProblemOrder: currentOrder,
  };
}

function getProblemMeta(problem, session) {
  return {
    subjectCode: problem?.subjectCode || session?.subjectCode || null,
    difficulty: problem?.difficulty || session?.difficulty || null,
    studyMode: problem?.studyMode || session?.studyMode || null,
    durationMinutes: session?.durationMinutes || null,
    totalProblemCount: problem?.totalProblemCount || session?.totalProblemCount || 0,
  };
}

function mergeProblemMeta(problem, previous, session) {
  if (!problem) return problem;
  const previousMeta = getProblemMeta(previous, session);

  return {
    ...problem,
    subjectCode: problem.subjectCode || previousMeta.subjectCode,
    difficulty: problem.difficulty || previousMeta.difficulty,
    studyMode: problem.studyMode || previousMeta.studyMode,
    totalProblemCount: problem.totalProblemCount || previousMeta.totalProblemCount,
  };
}

export default function ProblemPageApi() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const timeoutHandledRef = useRef(false);

  const initialSession = location.state?.session || null;
  const initialProblem = location.state?.currentProblem
    ? mergeProblemMeta(location.state.currentProblem, null, initialSession)
    : null;
  const initialSessionId = location.state?.sessionId || initialSession?.sessionId;

  const [sessionId] = useState(initialSessionId || null);
  const [problemData, setProblemData] = useState(initialProblem);
  const [selectedOption, setSelectedOption] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(initialProblem?.remainingSeconds || 0);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [sessionCompleted, setSessionCompleted] = useState(false);

  const sessionMeta = useMemo(
    () => getProblemMeta(problemData, initialSession),
    [problemData, initialSession]
  );

  const removeContinueStudy = useCallback((targetSessionId) => {
    if (!targetSessionId) return;

    try {
      const raw = localStorage.getItem(CONTINUE_STUDY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const safeList = Array.isArray(list) ? list : [];
      const filtered = safeList.filter((item) => String(item.sessionId) !== String(targetSessionId));
      localStorage.setItem(CONTINUE_STUDY_KEY, JSON.stringify(filtered));
    } catch {
      // ignore
    }
  }, []);

  const upsertContinueStudy = useCallback((entry) => {
    const percent = Number(entry?.progressPercent || 0);

    if (percent >= 100) {
      removeContinueStudy(entry?.sessionId || sessionId);
      return;
    }

    try {
      const raw = localStorage.getItem(CONTINUE_STUDY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const safeList = Array.isArray(list) ? list : [];

      const filtered = safeList.filter((item) => String(item.sessionId) !== String(entry.sessionId));
      filtered.unshift(entry);
      localStorage.setItem(CONTINUE_STUDY_KEY, JSON.stringify(filtered.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [removeContinueStudy, sessionId]);

  const buildContinueSnapshot = useCallback(() => {
    if (!sessionId || !problemData) return null;

    const meta = getProblemMeta(problemData, initialSession);
    const subject = toUiSubjectCode(meta.subjectCode);
    const difficulty = toUiDifficulty(meta.difficulty);
    const mode = toUiStudyMode(meta.studyMode);
    const total = Number(meta.totalProblemCount || 0);
    const currentOrder = Math.max(1, Number(problemData.currentProblemOrder || 1));
    const current = Math.max(0, currentOrder - 1);

    return {
      source: 'local',
      sessionId,
      session: {
        sessionId,
        subjectCode: meta.subjectCode,
        difficulty: meta.difficulty,
        studyMode: meta.studyMode,
        durationMinutes: meta.durationMinutes,
        totalProblemCount: total,
      },
      subject,
      subjectLabel: subjectLabel(meta.subjectCode || subject),
      difficulty,
      mode,
      current,
      total,
      progressPercent: total > 0 ? (currentOrder / total) * 100 : 0,
      correctRate: 0,
      remainingTimeMin:
        typeof remainingSeconds === 'number'
          ? Math.max(0, Math.ceil(remainingSeconds / 60))
          : null,
      studyTimeMin: meta.durationMinutes,
    };
  }, [sessionId, problemData, initialSession, remainingSeconds]);

  useEffect(() => {
    if (!sessionId) {
      navigate('/select-course', { replace: true });
    }
  }, [sessionId, navigate]);

  useEffect(() => {
    if (!sessionId || problemData) return;

    const loadCurrent = async () => {
      setLoading(true);
      setError('');
      try {
        const current = mergeProblemMeta(await getCurrentProblem(sessionId), null, initialSession);
        setProblemData(current);
        setRemainingSeconds(current.remainingSeconds || 0);
        setStartedAt(Date.now());
        timeoutHandledRef.current = false;
        if (current.alreadySubmitted) {
          setSubmission(buildAlreadySubmittedState(current));
          setError('이미 제출한 문제입니다. 다음 문제로 이동해주세요.');
        }
      } catch (e) {
        setError(e.message || '현재 문제를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    loadCurrent();
  }, [sessionId, problemData, initialSession]);

  useEffect(() => {
    if (!problemData) return;
    setRemainingSeconds(problemData.remainingSeconds || 0);
    setStartedAt(Date.now());
    timeoutHandledRef.current = false;

    if (problemData.alreadySubmitted) {
      setSubmission(buildAlreadySubmittedState(problemData));
      setError('이미 제출한 문제입니다. 다음 문제로 이동해주세요.');
    }
  }, [problemData]);

  useEffect(() => {
    if (!problemData) return undefined;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [problemData]);

  useEffect(() => {
    if (!sessionId) return undefined;

    const saveSnapshot = () => {
      if (sessionCompleted) return;
      const snapshot = buildContinueSnapshot();
      if (!snapshot) return;
      upsertContinueStudy(snapshot);
    };

    const handleBeforeUnload = () => {
      saveSnapshot();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      saveSnapshot();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [sessionId, sessionCompleted, buildContinueSnapshot, upsertContinueStudy]);

  const options = useMemo(
    () => (problemData?.choices || []).map((item) => item.content),
    [problemData?.choices]
  );

  const uiMode = toUiStudyMode(sessionMeta.studyMode);
  const isExamMode = uiMode === 'exam';
  const currentSubjectLabel = subjectLabel(sessionMeta.subjectCode);
  const difficultyLabel = toUiDifficulty(sessionMeta.difficulty) || sessionMeta.difficulty || '-';
  const modeLabel = studyModeLabel(sessionMeta.studyMode);

  const handleSubmit = async () => {
    if (selectedOption === null || !problemData || submission) return;

    setLoading(true);
    setError('');
    try {
      const elapsedSeconds = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
      const result = await submitAnswer(sessionId, {
        selectedChoiceNumber: selectedOption + 1,
        elapsedSeconds,
      });
      setSubmission(result);
    } catch (e) {
      setError(e.message || '답안 제출에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const finishAndGoResult = useCallback(async () => {
    setSessionCompleted(true);
    removeContinueStudy(sessionId);

    try {
      await finishSession(sessionId);
    } catch {
      // 이미 종료된 세션이면 결과 조회를 계속 시도합니다.
    }

    const result = await getSessionResult(sessionId);
    const meta = getProblemMeta(problemData, initialSession);
    const uiSubject = toUiSubjectCode(meta.subjectCode);
    const uiDifficulty = toUiDifficulty(meta.difficulty);
    const uiModeForResult = toUiStudyMode(meta.studyMode);

    appendStudyHistory(
      createHistoryEntryFromSessionResult({
        sessionId,
        subject: uiSubject,
        difficulty: uiDifficulty,
        mode: uiModeForResult,
        result,
      })
    );

    navigate('/results', {
      replace: true,
      state: {
        sessionId,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        submittedCount: result.submittedCount,
        totalProblemCount: result.totalProblemCount,
        accuracy: result.accuracy,
        totalScore: result.correctCount * 10,
        subject: uiSubject,
        difficulty: uiDifficulty,
        mode: uiModeForResult,
        problems: (result.problems || []).map((item) => ({
          problemOrder: item.problemOrder,
          problemId: item.problemId,
          question: item.question,
          answerIndex: Math.max(0, (item.correctChoiceNumber || 1) - 1),
          userSelectedIndex:
            item.selectedChoiceNumber == null ? -1 : Math.max(0, item.selectedChoiceNumber - 1),
          isCorrect: item.isCorrect === true,
          explanation: item.explanation,
        })),
      },
    });
  }, [sessionId, removeContinueStudy, problemData, initialSession, navigate]);

  useEffect(() => {
    if (remainingSeconds > 0 || timeoutHandledRef.current || !problemData) return;
    timeoutHandledRef.current = true;

    const handleTimeout = async () => {
      try {
        await finishAndGoResult();
      } catch {
        // ignore
      }
    };

    handleTimeout();
  }, [remainingSeconds, problemData, finishAndGoResult]);

  const handleNext = async () => {
    if (!submission) return;

    if (!submission.nextProblemAvailable) {
      setLoading(true);
      setError('');
      try {
        await finishAndGoResult();
      } catch (e) {
        setError(e.message || '결과 조회에 실패했습니다.');
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setError('');
    try {
      const nextRaw = await getNextProblem(sessionId);
      if (!nextRaw?.available) {
        await finishAndGoResult();
        return;
      }

      const next = mergeProblemMeta(nextRaw, problemData, initialSession);
      setProblemData(next);
      setSelectedOption(null);
      setSubmission(null);
      setRemainingSeconds(next.remainingSeconds || 0);
      setStartedAt(Date.now());
      timeoutHandledRef.current = false;
    } catch (e) {
      setError(e.message || '다음 문제를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (!sessionId) return null;
  if (loading && !problemData) {
    return (
      <div className="problem-page-loading">
        <Icon icon="lucide:loader-circle" className="spin" width={32} height={32} />
        <p>문제를 불러오는 중…</p>
      </div>
    );
  }

  if (!problemData) {
    return (
      <div className="problem-page-error">
        <Icon icon="lucide:alert-circle" width={32} height={32} />
        <p>{error || '문제를 불러오지 못했습니다.'}</p>
        <button className="btn-submit" type="button" onClick={() => navigate('/select-course')}>
          과목 선택으로 이동
        </button>
      </div>
    );
  }

  const showAnswer = !!submission && !isExamMode && submission.correctChoiceNumber != null;
  const correctAnswerIndex = showAnswer ? submission.correctChoiceNumber - 1 : null;
  const percent =
    problemData.totalProblemCount > 0
      ? (problemData.currentProblemOrder / problemData.totalProblemCount) * 100
      : 0;
  const isUrgent = remainingSeconds > 0 && remainingSeconds < 30;

  return (
    <div className={`problem-page ${theme}`}>
      <header className="problem-header">
        <div className="header-content">
          <div className="brand">
            <div className="brand-icon"><Icon icon="lucide:book-open" width={18} height={18} /></div>
            <div className="brand-title">{currentSubjectLabel}</div>
          </div>
          <div className="problem-chips">
            <span className="problem-chip">
              <Icon icon="lucide:bar-chart-2" width={13} height={13} />
              {difficultyLabel}
            </span>
            <span className="problem-chip">
              <Icon icon={isExamMode ? 'lucide:scroll' : 'lucide:zap'} width={13} height={13} />
              {modeLabel}
            </span>
            <span className={`timer${isUrgent ? ' urgent' : ''}`}>
              <Icon icon="lucide:timer" width={16} height={16} />
              {formatClock(remainingSeconds)}
            </span>
          </div>
        </div>
      </header>

      <main className="problem-main">
        {error && (
          <div className="auth-alert error" style={{ marginBottom: 16 }}>
            <Icon icon="lucide:alert-circle" width={15} height={15} />
            <span>{error}</span>
          </div>
        )}

        <ProgressBar
          labelLeft={`${problemData.currentProblemOrder} / ${problemData.totalProblemCount}`}
          labelRight={`${Math.round(percent)}%`}
          percent={percent}
        />

        <QuestionCard question={problemData.question} />

        <OptionList
          options={options}
          selected={selectedOption}
          onSelect={setSelectedOption}
          showAnswer={showAnswer}
          correctAnswer={correctAnswerIndex}
          disabled={loading || !!submission}
        />

        {submission && isExamMode && (
          <div className="answer-feedback">
            <div className="feedback-subtitle">
              답안이 저장되었습니다. 시험 모드는 결과 화면에서 정답과 해설을 확인합니다.
            </div>
          </div>
        )}

        {submission && showAnswer && (
          <div className={`answer-feedback ${submission.correct ? 'feedback-correct' : 'feedback-wrong'}`}>
            <div className="feedback-header">
              <div className={`feedback-icon-wrapper ${submission.correct ? 'correct-icon' : 'wrong-icon'}`}>
                <Icon icon={submission.correct ? 'lucide:check' : 'lucide:x'} width={26} height={26} />
              </div>
              <div className="feedback-message">
                <div className="feedback-title">{submission.correct ? '정답입니다' : '오답입니다'}</div>
                {submission.explanation && (
                  <div className="feedback-subtitle">{submission.explanation}</div>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="problem-actions">
          <button className="btn-submit" type="button" disabled={loading || selectedOption === null || !!submission} onClick={handleSubmit}>
            <Icon icon="lucide:send" width={15} height={15} />
            제출
          </button>
          <button className="btn-next" type="button" disabled={loading || !submission} onClick={handleNext}>
            {submission?.nextProblemAvailable
              ? <><Icon icon="lucide:arrow-right" width={15} height={15} />다음 문제</>
              : <><Icon icon="lucide:flag" width={15} height={15} />결과 보기</>
            }
          </button>
        </div>
      </main>
    </div>
  );
}
