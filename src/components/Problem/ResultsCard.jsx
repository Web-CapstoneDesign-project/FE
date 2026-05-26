import React from 'react';
import { subjectLabel } from '../../utils/mappings';

const ResultsCard = ({ results }) => {
  const problems = Array.isArray(results.problems) ? results.problems : [];
  const totalProblems = Number(results.totalProblemCount || problems.length || 0);
  const submittedCount = Number(results.submittedCount ?? problems.filter((p) => p.userSelectedIndex >= 0).length);
  const safeCorrectCount = Number(results.correctCount || 0);
  const wrongCount = Number(results.wrongCount ?? Math.max(submittedCount - safeCorrectCount, 0));
  const scorePercent = Number.isFinite(Number(results.accuracy))
    ? Math.round(Number(results.accuracy))
    : totalProblems > 0
      ? Math.round((safeCorrectCount / totalProblems) * 100)
      : 0;
  const ringRatio = totalProblems > 0 ? Math.min(1, Math.max(0, scorePercent / 100)) : 0;

  const getGrade = () => {
    if (scorePercent >= 90) return ['A', '매우 우수'];
    if (scorePercent >= 80) return ['B', '우수'];
    if (scorePercent >= 70) return ['C', '보통'];
    if (scorePercent >= 60) return ['D', '노력 필요'];
    return ['F', '더 많은 학습 필요'];
  };

  const [grade, gradeText] = getGrade();

  const isCorrectProblem = (problem) => {
    if (typeof problem.isCorrect === 'boolean') return problem.isCorrect;
    return problem.userSelectedIndex >= 0 && problem.userSelectedIndex === problem.answerIndex;
  };

  return (
    <div className="results-card">
      <div className="results-header">
        <div className="subject-info">
          {subjectLabel(results.subject)}
          {results.difficulty && ` - ${results.difficulty}`}
        </div>
        <div className="result-circle">
          <svg className="progress-ring" width="160" height="160">
            <circle
              className="progress-ring-bg"
              stroke="var(--bg-secondary)"
              strokeWidth="8"
              fill="transparent"
              r="70"
              cx="80"
              cy="80"
            />
            <circle
              className="progress-ring-progress"
              stroke="url(#gradient)"
              strokeWidth="8"
              fill="transparent"
              r="70"
              cx="80"
              cy="80"
              style={{
                strokeDasharray: `${2 * Math.PI * 70}`,
                strokeDashoffset: `${2 * Math.PI * 70 * (1 - ringRatio)}`,
              }}
            />
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
          </svg>
          <div className="result-percentage">
            <span className="percentage-value">{scorePercent}</span>
            <span className="percentage-symbol">%</span>
          </div>
        </div>
      </div>

      <div className="score-details">
        <div className="score-item">
          <span className="score-label">등급</span>
          <span className="score-value">{grade}</span>
          <span className="score-label">{gradeText}</span>
        </div>
        <div className="score-item">
          <span className="score-label">정답 수</span>
          <span className="score-value">{safeCorrectCount}</span>
        </div>
        <div className="score-item">
          <span className="score-label">오답 수</span>
          <span className="score-value">{wrongCount}</span>
        </div>
        <div className="score-item">
          <span className="score-label">제출 수</span>
          <span className="score-value">{submittedCount}</span>
        </div>
        <div className="score-item">
          <span className="score-label">총 문제 수</span>
          <span className="score-value">{totalProblems}</span>
        </div>
      </div>

      <div className="problem-review">
        <h3 className="review-title">문제 리뷰</h3>
        {problems.map((problem, index) => {
          const correct = isCorrectProblem(problem);
          const order = problem.problemOrder || index + 1;

          return (
            <div key={problem.problemId || index} className="review-item">
              <div className="review-header">
                <div className="review-number-container">
                  <span className="review-number">{order}번</span>
                  {correct ? (
                    <span className="review-result correct">
                      <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                      정답
                    </span>
                  ) : (
                    <span className="review-result wrong">
                      <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                      오답
                    </span>
                  )}
                </div>
              </div>
              <div className="review-content">
                <p className="review-question">{problem.question}</p>
                <div className="review-answers">
                  <div className="answer-row">
                    <div className="answer-label">선택한 답안</div>
                    <div className={`answer-value ${correct ? 'correct' : 'wrong'}`}>
                      {problem.userSelectedIndex >= 0 ? `${problem.userSelectedIndex + 1}번` : '미응답'}
                    </div>
                  </div>
                  <div className="answer-row">
                    <div className="answer-label">정답</div>
                    <div className="answer-value correct">{problem.answerIndex + 1}번</div>
                  </div>
                </div>
                {problem.explanation && (
                  <div className="review-explanation">
                    <div className="explanation-header">
                      <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="16" x2="12" y2="12"></line>
                        <line x1="12" y1="8" x2="12.01" y2="8"></line>
                      </svg>
                      해설
                    </div>
                    <div className="explanation-content">{problem.explanation}</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ResultsCard;
