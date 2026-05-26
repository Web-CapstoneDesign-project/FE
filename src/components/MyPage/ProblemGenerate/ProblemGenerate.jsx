import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateProblems } from '../../../services/problemService';
import {
  DIFFICULTY_OPTIONS,
  SUBJECT_DEFINITIONS,
  enrichSubject,
  getCurrentProblem,
  listSubjects,
  startSession,
  toApiDifficulty,
} from '../../../services/learningSession';

const FALLBACK_SUBJECTS = SUBJECT_DEFINITIONS.map(enrichSubject);

export default function ProblemGenerate() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState(FALLBACK_SUBJECTS);
  const [subSubjectCode, setSubSubjectCode] = useState(FALLBACK_SUBJECTS[0].code);
  const [difficulty, setDifficulty] = useState('BEGINNER');
  const [count, setCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [startLoading, setStartLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const loadSubjects = async () => {
      try {
        const data = await listSubjects();
        if (!mounted) return;
        const nextSubjects = Array.isArray(data) && data.length > 0 ? data.map(enrichSubject) : FALLBACK_SUBJECTS;
        setSubjects(nextSubjects);
        setSubSubjectCode((current) =>
          nextSubjects.some((item) => item.code === current) ? current : nextSubjects[0]?.code || 'DS'
        );
      } catch {
        if (mounted) setSubjects(FALLBACK_SUBJECTS);
      }
    };

    loadSubjects();
    return () => {
      mounted = false;
    };
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setResult(null);
    setError('');

    try {
      const data = await generateProblems({
        subSubjectCode,
        difficulty: toApiDifficulty(difficulty),
        count,
      });
      setResult(data);
    } catch (e) {
      setError(e.message || '문제 생성에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartGeneratedSession = async () => {
    setStartLoading(true);
    setError('');

    try {
      const session = await startSession({
        subjectCode: subSubjectCode,
        difficulty: toApiDifficulty(difficulty),
        studyMode: 'QUIZ',
        durationMinutes: 30,
      });
      const currentProblem = await getCurrentProblem(session.sessionId);

      navigate('/problem', {
        state: {
          sessionId: session.sessionId,
          session,
          currentProblem,
        },
      });
    } catch (e) {
      setError(e.message || '생성한 문제로 학습을 시작하지 못했습니다.');
    } finally {
      setStartLoading(false);
    }
  };

  return (
    <div className="problem-generate-root">
      <h3 className="problem-generate-title">AI 문제 생성</h3>
      <p className="problem-generate-desc">
        선택한 과목과 난이도에 맞춰 AI가 문제를 생성하고 DB에 저장합니다.
      </p>

      <div className="problem-generate-form">
        <div className="generate-field">
          <label className="generate-label">과목</label>
          <select
            className="generate-select"
            value={subSubjectCode}
            onChange={(e) => setSubSubjectCode(e.target.value)}
            disabled={loading || startLoading}
          >
            {subjects.map((subject) => (
              <option key={subject.code} value={subject.code}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>

        <div className="generate-field">
          <label className="generate-label">난이도</label>
          <select
            className="generate-select"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            disabled={loading || startLoading}
          >
            {DIFFICULTY_OPTIONS.map((item) => (
              <option key={item.api} value={item.api}>{item.label}</option>
            ))}
          </select>
        </div>

        <div className="generate-field">
          <label className="generate-label">문제 개수 (1~10)</label>
          <input
            className="generate-input"
            type="number"
            min={1}
            max={10}
            value={count}
            onChange={(e) => setCount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
            disabled={loading || startLoading}
          />
        </div>

        <button
          className="generate-btn"
          onClick={handleGenerate}
          disabled={loading || startLoading}
        >
          {loading ? '생성 중...' : '문제 생성'}
        </button>
      </div>

      {error && <p className="generate-error">{error}</p>}

      {result && (
        <div className="generate-result">
          <p className="generate-result-title">{result.generatedCount}개 문제 생성 완료</p>
          <p className="generate-result-ids">
            문제 ID: {result.problemIds?.join(', ') || '-'}
          </p>
          <button
            className="generate-btn"
            type="button"
            onClick={handleStartGeneratedSession}
            disabled={startLoading || loading}
          >
            {startLoading ? '학습 시작 중...' : '이 과목으로 바로 학습'}
          </button>
        </div>
      )}
    </div>
  );
}
