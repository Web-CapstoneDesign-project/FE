// 과목/난이도/모드/시간을 선택하여 학습을 시작하는 화면
// - 계약(입력/출력):
//   입력 props: onStart?(payload)
//   출력 payload: { subject('os'|'ds'|'db'), difficulty('초급'|'중급'|'고급'|null), mode('quiz'|'exam'|null), studyTimeMin(number|null) }
// - 동작 개요:
//   1) 과목/난이도/모드/시간을 선택(일부 섹션은 HIDE로 숨김 가능)
//   2) [학습 시작] 클릭 시 payload 생성 → onStart 호출 또는 라우팅으로 전달
//   3) 추후: subject/difficulty에 따른 문제 JSON/API 로딩, exam 모드의 타이머는 /exam 페이지에서 처리
// - 접근성: 키보드 Enter로 시작, 버튼에 role/aria 명시 일부 적용
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import {
  DIFFICULTY_OPTIONS,
  MODE_OPTIONS,
  SUBJECT_DEFINITIONS,
  enrichSubject,
  groupSubjects,
  listSubjects,
  startSession,
  getCurrentProblem,
  toApiDifficulty,
  toApiStudyMode,
  toApiSubjectCode,
} from "../../services/learningSession";
import "../../styles/select.scss";

/**
 * 데이터 연동/구조 안내 (설계 주석)
 *
 * 1) 과목별 문제 JSON 구조 예시 (subject -> difficulty -> problems)
 *    - 실제 문제는 BE(data/problems) 기반 API를 통해 제공됩니다.
 *    - FE는 학습 세션 API(/api/learning-sessions)를 통해 문제를 받습니다.
 *    {
 *      "subject": "os",                     // 과목 키 (os | ds | db)
 *      "difficulties": {
 *        "초급": [{ id: 1, type: "mcq", question: "...", options: [...], answer: 2 }],
 *        "중급": [{ id: 10, ... }],
 *        "고급": [{ id: 20, ... }]
 *      }
 *    }
 *
 * 2) 선택 로직
 *    - 과목(subject)과 난이도(difficulty) 선택 시 해당 JSON을 로드하고, 난이도에 맞는 문제 리스트를 준비합니다.
 *    - 퀴즈 모드(quiz): 한 문제씩 즉시 채점 UI로 이동
 *    - 시험 모드(exam): 전체 문제를 한 번에 풀고 제출, 타이머(학습 시간 설정) 적용
 *
 * 3) API/라우팅 예시 (추후 구현)
 *    - GET /api/problems?subject=os&difficulty=중급
 *    - navigate('/quiz',   { state: { problems, subject, difficulty } })
 *    - navigate('/exam',   { state: { problems, subject, difficulty, timeLimitMin } })
 */

/**
 * 학습 과목 선택 페이지 (단독 파일 버전)
 * - 과목 선택
 * - 난이도 선택 (HIDE 토글)
 * - 학습 모드 선택 (HIDE 토글)
 * - 학습 시간 슬라이더 (HIDE 토글)
 * - [학습 시작] 버튼 (선택 조건 충족 시 활성화)
 *
 * onStart(optional): (payload) => void
 *  payload = { subject, difficulty, mode, studyTimeMin }
 */
const FALLBACK_SUBJECTS = SUBJECT_DEFINITIONS.map(enrichSubject);

export default function SelectPage({ onStart, ...props }) {
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState(FALLBACK_SUBJECTS);
  const [subjectsLoading, setSubjectsLoading] = useState(false);
  const [error, setError] = useState("");

  const [subject, setSubject] = useState(null);
  const [difficulty, setDifficulty] = useState(null);
  const [mode, setMode] = useState(null);
  const [studyTime, setStudyTime] = useState(30);

  useEffect(() => {
    let mounted = true;

    const loadSubjects = async () => {
      setSubjectsLoading(true);
      setError("");
      try {
        const data = await listSubjects();
        if (!mounted) return;

        if (Array.isArray(data) && data.length > 0) {
          setSubjects(data.map(enrichSubject));
        } else {
          setSubjects(FALLBACK_SUBJECTS);
        }
      } catch (e) {
        if (!mounted) return;
        setSubjects(FALLBACK_SUBJECTS);
        setError(e.message || "과목 목록을 불러오지 못했습니다.");
      } finally {
        if (mounted) setSubjectsLoading(false);
      }
    };

    loadSubjects();
    return () => {
      mounted = false;
    };
  }, []);

  const canStart = useMemo(() => {
    return !!subject && !!difficulty && !!mode;
  }, [subject, difficulty, mode]);

  const subjectGroups = useMemo(() => Object.values(groupSubjects(subjects)), [subjects]);

  const handleStart = async () => {
    if (!canStart) return;

    setError("");

    let payload = {
      subject,
      difficulty,
      mode,
      studyTimeMin: Number(studyTime),
    };

    if (typeof onStart === "function") {
      try {
        const result = await onStart(payload);
        if (result === null) return;
        if (result && typeof result === 'object') {
          payload = { ...payload, ...result };
        }
      } catch (e) {
        setError(e.message || '학습 시작 준비에 실패했습니다.');
        return;
      }
    }

    try {
      const session = await startSession({
        subjectCode: toApiSubjectCode(payload.subject),
        difficulty: toApiDifficulty(payload.difficulty),
        studyMode: toApiStudyMode(payload.mode),
        durationMinutes: Math.max(10, Math.min(60, Number(payload.studyTimeMin) || 30)),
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
      setError(e.message || '학습 세션 시작에 실패했습니다.');
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canStart, subject, difficulty, mode, studyTime]);

  return (
    <div className="select-root">
      {/* HEADER */}
      <header className="select-header">
        <div className="header-inner">
          {/* 뒤로가기: 브라우저 히스토리로 이전 페이지 이동 */}
          <button className="icon-back" aria-label="뒤로가기" onClick={() => navigate(-1)}>
           ← 이전으로
          </button>
          <div className="brand">
            <div className="brand-icon"><Icon icon="lucide:book-open" width={20} height={20} /></div>
            <h1 className="brand-title">CSTime</h1>
          </div>
          <button className="link-home" onClick={() => navigate('/home')}>메인으로</button>
        </div>
      </header>

      {/* BODY */}
      <main className="select-body">
        <section className="container">
          {/* 타이틀 */}
          <div className="section-head">
            {props.isRecommend ? (
              <>
                <h2 className="title">오늘 추천 문제</h2>
                <p className="subtitle">오답이 많은 태그를 기반으로 추천된 문제입니다</p>
              </>
            ) : (
              <>
                <h2 className="title">과목 선택</h2>
                <p className="subtitle">학습할 과목과 설정을 선택하세요</p>
              </>
            )}
          </div>

          {error && (
            <div className="auth-alert error" role="alert" style={{ marginBottom: 12 }}>
              <Icon icon="lucide:alert-circle" width={15} height={15} />
              <span>{error}</span>
            </div>
          )}

          <div className="block">
            <div className="block-head">
              <h3 className="block-title">과목 선택</h3>
            </div>
            {subjectGroups.map((group) => (
              <div className="subject-group" key={group.groupCode}>
                <div className="subject-group-title">{group.groupName}</div>
                <div className="card-grid">
                  {group.subjects.map((item) => (
                    <SubjectCard
                      key={item.code}
                      active={subject === item.code}
                      color={item.color}
                      title={item.name}
                      icon={item.icon}
                      onClick={() => setSubject(item.code)}
                    />
                  ))}
                </div>
              </div>
            ))}
            {subjectsLoading && (
              <div className="loading-hint">
                <Icon icon="lucide:loader-circle" className="spin" width={14} height={14} />
                과목 불러오는 중…
              </div>
            )}
          </div>

          <div className="block">
            <div className="block-head">
              <h3 className="block-title">난이도 선택</h3>
            </div>
            <div className="pill-grid">
              {DIFFICULTY_OPTIONS.map((item) => (
                <Pill
                  key={item.key}
                  active={difficulty === item.key}
                  onClick={() => setDifficulty(item.key)}
                  title={item.label}
                  desc={item.key === 'easy' ? '기본 개념 중심' : item.key === 'medium' ? '응용 문제 포함' : '심화 문제 중심'}
                  icon={item.icon}
                />
              ))}
            </div>
          </div>

          <div className="block">
            <div className="block-head">
              <h3 className="block-title">학습 모드</h3>
            </div>
            <div className="mode-grid">
              {MODE_OPTIONS.map((item) => (
                <ModeCard
                  key={item.key}
                  active={mode === item.key}
                  title={item.label}
                  desc={item.key === 'quiz' ? '정답 즉시 확인' : '전체 완료 후 채점'}
                  icon={item.icon}
                  onClick={() => setMode(item.key)}
                />
              ))}
            </div>
          </div>

          <div className="block">
            <div className="block-head">
              <h3 className="block-title">학습 시간 설정</h3>
            </div>
            <div className="time-box">
              <div className="time-row">
                <span className="time-label">
                  <Icon icon="lucide:timer" width={15} height={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  학습 시간
                </span>
                <span className="time-value">{studyTime}분</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                step={5}
                value={studyTime}
                onChange={(e) => setStudyTime(e.target.value)}
                className="time-range"
                style={{ '--fill': `${((Number(studyTime) - 10) / 50) * 100}%` }}
              />
              <div className="time-minmax">
                <span>10분</span>
                <span>60분</span>
              </div>
            </div>
          </div>

          <div className="action-row">
            <div className="start-wrap" data-tooltip={!canStart ? "과목, 난이도, 모드를 모두 선택해주세요" : undefined}>
              <button
                className={`btn-start ${canStart ? "on" : "off"}`}
                disabled={!canStart}
                onClick={handleStart}
              >
                <Icon icon="lucide:play" width={16} height={16} />
                학습 시작
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/* 서브 컴포넌트  */

function SubjectCard({ active, color, title, icon, onClick }) {
  return (
    <button
      className={`subject-card ${active ? "active" : ""} color-${color}`}
      onClick={onClick}
      type="button"
    >
      {active && (
        <span className="subject-check">
          <Icon icon="lucide:check" width={11} height={11} />
        </span>
      )}
      <div className={`subject-icon ${color}`}>
        <Icon icon={icon} width={22} height={22} />
      </div>
      <div className="subject-title">{title}</div>
    </button>
  );
}

function Pill({ active, title, desc, icon, onClick }) {
  return (
    <button className={`pill ${active ? "active" : ""}`} onClick={onClick} type="button">
      <div className="pill-head">
        {icon && <Icon icon={icon} width={14} height={14} className="pill-icon" />}
        <div className="pill-title">{title}</div>
      </div>
      <div className="pill-desc">{desc}</div>
    </button>
  );
}

function ModeCard({ active, title, desc, icon, onClick, highlight = false }) {
  return (
    <button
      className={`mode-card ${active ? "active" : ""} ${highlight ? "highlight" : ""}`}
      onClick={onClick}
      type="button"
    >
      <div className="mode-head">
        {icon && <Icon icon={icon} width={15} height={15} className="mode-icon" />}
        <div className="mode-title">{title}</div>
      </div>
      <div className="mode-desc">{desc}</div>
    </button>
  );
}

