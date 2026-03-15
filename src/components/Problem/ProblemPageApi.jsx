import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useNavigate, useLocation } from 'react-router-dom';
import '../../styles/problem.css';
import QuestionCard from './QuestionCard';
import OptionList from './OptionList';
import ProgressBar from './ProgressBar';
import {
  finishSession,
  getCurrentProblem,
  getNextProblem,
  getSessionResult,
  submitAnswer,
  toUiDifficulty,
  toUiStudyMode,
  toUiSubjectCode,
} from '../../services/learningSession';
import { appendStudyHistory, createHistoryEntryFromSessionResult } from '../../services/studyHistory';
import { add as addWrongProblem, remove as removeWrongProblem } from '../../services/wrongProblems';

const CONTINUE_STUDY_KEY = 'continueStudy';

const SUBJECT_LABEL = {
  os: '운영체제',
  ds: '자료구조',
  db: '데이터베이스',
};

const DIFFICULTY_KEY_MAP = {
  '초급': 'easy',
  '중급': 'medium',
  '고급': 'hard',
};

function formatClock(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function ProblemPageApi() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const timeoutHandledRef = useRef(false);

  const initialSessionId = location.state?.sessionId;
  const [sessionId] = useState(initialSessionId || null);

  const [problemData, setProblemData] = useState(location.state?.currentProblem || null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(location.state?.currentProblem?.remainingSeconds || 0);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [sessionCompleted, setSessionCompleted] = useState(false);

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
    const total = Number(entry?.total || 0);
    const current = Number(entry?.current || 0);
    const completed = percent >= 100 || (total > 0 && current + 1 >= total);

    if (completed) {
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

    const subject = toUiSubjectCode(problemData.subjectCode);
    const difficulty = toUiDifficulty(problemData.difficulty);
    const mode = toUiStudyMode(problemData.studyMode);
    const total = Number(problemData.totalProblemCount || 0);
    const currentOrder = Math.max(1, Number(problemData.currentProblemOrder || 1));
    const current = Math.max(0, currentOrder - 1);

    return {
      source: 'local',
      sessionId,
      session: {
        sessionId,
        subjectCode: problemData.subjectCode,
        difficulty: problemData.difficulty,
        studyMode: problemData.studyMode,
        durationMinutes: location.state?.session?.durationMinutes,
        totalProblemCount: total,
      },
      subject,
      subjectLabel: SUBJECT_LABEL[subject] || subject,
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
      studyTimeMin: location.state?.session?.durationMinutes || null,
    };
  }, [sessionId, problemData, location.state?.session?.durationMinutes, remainingSeconds]);

  useEffect(() => {
    if (!sessionId) {
      navigate('/select-course', { replace: true });
      return;
    }

    if (problemData) {
      setStartedAt(Date.now());
      setRemainingSeconds(problemData.remainingSeconds || 0);
      return;
    }

    const loadCurrent = async () => {
      setLoading(true);
      setError('');
  timeoutHandledRef.current = true;
      try {
        const current = await getCurrentProblem(sessionId);
        setProblemData(current);
        setRemainingSeconds(current.remainingSeconds || 0);
        setStartedAt(Date.now());
  timeoutHandledRef.current = false;
      } catch (e) {
        setError(e.message || '현재 문제를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    loadCurrent();
  }, [sessionId, navigate, problemData]);

  useEffect(() => {
    if (!problemData) return;
    timeoutHandledRef.current = false;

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

  const subjectLabel = SUBJECT_LABEL[toUiSubjectCode(problemData?.subjectCode)] || problemData?.subjectCode || '-';
  const difficultyLabel = toUiDifficulty(problemData?.difficulty) || problemData?.difficulty || '-';
  const modeLabel = toUiStudyMode(problemData?.studyMode) === 'exam' ? '시험 모드' : '퀴즈 모드';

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

      const subjectKey = toUiSubjectCode(problemData.subjectCode);
      const difficultyLabel = toUiDifficulty(problemData.difficulty);
      const difficultyKey = DIFFICULTY_KEY_MAP[difficultyLabel] || 'easy';

      if (result.correct) {
        removeWrongProblem(subjectKey, problemData.problemId);
      } else {
        addWrongProblem({
          subject: subjectKey,
          id: problemData.problemId,
          difficulty: difficultyLabel,
          difficultyKey,
          question: problemData.question,
          choices: (problemData.choices || []).map((choice) => choice.content),
          answerIndex: result.correctChoiceNumber != null ? Math.max(0, result.correctChoiceNumber - 1) : null,
          userSelectedIndex: selectedOption,
          explanation: result.explanation || '',
        });
      }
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
      // ignore
    }

    const result = await getSessionResult(sessionId);
    const uiSubject = toUiSubjectCode(problemData?.subjectCode || location.state?.session?.subjectCode);
    const uiDifficulty = toUiDifficulty(problemData?.difficulty || location.state?.session?.difficulty);
    const uiMode = toUiStudyMode(problemData?.studyMode || location.state?.session?.studyMode);

    appendStudyHistory(
      createHistoryEntryFromSessionResult({
        sessionId,
        subject: uiSubject,
        difficulty: uiDifficulty,
        mode: uiMode,
        result,
      })
    );

    navigate('/results', {
      replace: true,
      state: {
        sessionId,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        totalScore: result.correctCount * 10,
        subject: uiSubject,
        difficulty: uiDifficulty,
        mode: uiMode,
        problems: (result.problems || []).map((item) => ({
          question: item.question,
          answerIndex: Math.max(0, (item.correctChoiceNumber || 1) - 1),
          userSelectedIndex:
            item.selectedChoiceNumber == null ? -1 : Math.max(0, item.selectedChoiceNumber - 1),
          explanation: item.explanation,
        })),
      },
    });
  }, [
    sessionId,
    removeContinueStudy,
    problemData?.subjectCode,
    problemData?.difficulty,
    problemData?.studyMode,
    location.state?.session?.subjectCode,
    location.state?.session?.difficulty,
    location.state?.session?.studyMode,
    navigate,
  ]);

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
      const next = await getNextProblem(sessionId);
      if (!next?.available) {
        await finishAndGoResult();
        return;
      }

      setProblemData(next);
      setSelectedOption(null);
      setSubmission(null);
      setRemainingSeconds(next.remainingSeconds || 0);
      setStartedAt(Date.now());
    } catch (e) {
      setError(e.message || '다음 문제를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (!sessionId) return null;
  if (loading && !problemData) return <div className="loading">문제를 불러오는 중...</div>;

  if (!problemData) {
    return (
      <div className="error">
        <div>{error || '문제를 불러오지 못했습니다.'}</div>
        <div style={{ marginTop: 12 }}>
          <button className="btn-submit" type="button" onClick={() => navigate('/select-course')}>
            과목 선택으로 이동
          </button>
        </div>
      </div>
    );
  }

  const showAnswer = !!submission;
  const correctAnswerIndex = submission?.correctChoiceNumber
    ? submission.correctChoiceNumber - 1
    : null;
  const percent =
    problemData.totalProblemCount > 0
      ? (problemData.currentProblemOrder / problemData.totalProblemCount) * 100
      : 0;

  return (
    <div className={`problem-page ${theme}`}>
      <header className="problem-header">
        <div className="header-content">
          <div className="brand">
            <div className="brand-icon">📘</div>
            <div className="brand-title">{subjectLabel}</div>
          </div>
          <div className="header-left" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span>{difficultyLabel}</span>
            <span>{modeLabel}</span>
            <span className="timer">{formatClock(remainingSeconds)}</span>
          </div>
        </div>
      </header>

      <main className="problem-content">
        {error && <div className="auth-alert error">{error}</div>}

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
        />

        <div className="problem-actions" style={{ marginTop: 16, display: 'flex', gap: 10 }}>
          <button className="btn-submit" type="button" disabled={loading || selectedOption === null || !!submission} onClick={handleSubmit}>
            제출
          </button>
          <button className="btn-submit" type="button" disabled={loading || !submission} onClick={handleNext}>
            {submission?.nextProblemAvailable ? '다음 문제' : '결과 보기'}
          </button>
        </div>
      </main>
    </div>
  );
}
