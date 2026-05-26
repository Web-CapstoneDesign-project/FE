import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { useTheme } from '../../contexts/ThemeContext';
import * as localAuth from '../../services/localAuth';
import { readStudyHistory, SUBJECT_LABELS, summarizeStudyHistory } from '../../services/studyHistory';
import { formatRelativeTime } from '../../utils/format';
import cslogo from '../../assets/cslogo.svg';
import '../../styles/home.scss';

function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const raf = useRef(null);

  useEffect(() => {
    if (target === 0) { setValue(0); return; }
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  return value;
}

export default function Home() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('사용자');
  const [statsData, setStatsData] = useState({ todayProblems: 0, correctRate: 0, studyStreak: 0 });
  const [recentActivities, setRecentActivities] = useState([]);

  const todayProblems = useCountUp(statsData.todayProblems);
  const correctRate   = useCountUp(statsData.correctRate);
  const studyStreak   = useCountUp(statsData.studyStreak);

  const fetchUser = useCallback(async () => {
    try {
      const result = await localAuth.getUser();
      if (result.success && result.user?.name) {
        setUserName(result.user.name);
        setIsLoggedIn(true);
      } else {
        setUserName('사용자');
        setIsLoggedIn(false);
      }
    } catch {
      setIsLoggedIn(false);
    }
  }, []);

  const loadData = useCallback(() => {
    try {
      const history = readStudyHistory();
      const summary = summarizeStudyHistory(history);
      setStatsData({
        todayProblems: summary.todaySolved   ?? 0,
        correctRate:   summary.correctRate   ?? 0,
        studyStreak:   summary.streak        ?? 0,
      });
      const colors = ['green', 'blue', 'purple', 'orange', 'pink'];
      setRecentActivities(
        history.slice(0, 5).map((r, i) => ({
          id: i,
          subject:      SUBJECT_LABELS[r.subject] || r.subjectLabel || r.subject,
          difficulty:   r.difficulty || '중급',
          problemCount: r.total || 0,
          timestamp:    formatRelativeTime(r.date),
          color:        colors[i % colors.length],
        }))
      );
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchUser();
    loadData();
    const onFocus = () => { loadData(); fetchUser(); };
    window.addEventListener('focus', onFocus);
    window.addEventListener('user-updated', fetchUser);
    const timer = setInterval(loadData, 5000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('user-updated', fetchUser);
      clearInterval(timer);
    };
  }, [fetchUser, loadData]);

  const handleAuthToggle = async () => {
    if (isLoggedIn) {
      await localAuth.logout();
      setIsLoggedIn(false);
      navigate('/auth/login');
    } else {
      navigate('/auth/login');
    }
  };

  return (
    <div className="home-container">
      <header className="home-header">
        <div className="header-content">
          <div className="brand">
            <div className="brand-icon">
              <img className="cslogo" src={cslogo} alt="CSTime 로고" />
            </div>
            <h1 className="brand-title">CSTime</h1>
          </div>
          <div className="header-actions">
            <button className="header-btn theme-toggle" onClick={toggleTheme} aria-label="테마 전환">
              <Icon icon={theme === 'dark' ? 'lucide:sun' : 'lucide:moon'} width={16} height={16} />
              {theme === 'dark' ? '라이트' : '다크'}
            </button>
            {isLoggedIn && (
              <button className="header-btn" onClick={() => navigate('/mypage')}>
                <Icon icon="lucide:user-circle" width={16} height={16} />
                마이페이지
              </button>
            )}
            <button className="header-btn" onClick={handleAuthToggle}>
              <Icon icon={isLoggedIn ? 'lucide:log-out' : 'lucide:log-in'} width={16} height={16} />
              {isLoggedIn ? '로그아웃' : '로그인'}
            </button>
          </div>
        </div>
      </header>

      <main className="home-main page-enter">
        <div className="greeting">
          <h2 className="greeting-title">
            안녕하세요, {userName}님! <Icon className="inline-icon" icon="lucide:sparkles" width={28} height={28} />
          </h2>
          <p className="greeting-subtitle">오늘도 열심히 학습해봐요.</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card stagger-item">
            <div className="stat-icon blue"><Icon icon="lucide:book-open" width={20} height={20} /></div>
            <div className="stat-content">
              <p className="stat-label">오늘 푼 문제</p>
              <p className="stat-value">{todayProblems}<span className="stat-unit">개</span></p>
            </div>
          </div>
          <div className="stat-card stagger-item">
            <div className="stat-icon green"><Icon icon="lucide:check-circle" width={20} height={20} /></div>
            <div className="stat-content">
              <p className="stat-label">정답률</p>
              <p className="stat-value">{correctRate}<span className="stat-unit">%</span></p>
            </div>
          </div>
          <div className="stat-card stagger-item">
            <div className="stat-icon orange"><Icon icon="lucide:flame" width={20} height={20} /></div>
            <div className="stat-content">
              <p className="stat-label">연속 학습</p>
              <p className="stat-value">{studyStreak}<span className="stat-unit">일</span></p>
            </div>
          </div>
        </div>

        <div className="action-grid">
          {[
            { color: 'green',  icon: 'lucide:zap',      title: '빠른 시작',   desc: '과목과 난이도를 선택하고 바로 시작',     onClick: () => navigate('/select-course') },
            { color: 'yellow', icon: 'lucide:star',     title: '오늘 추천',   desc: '오늘의 맞춤 퀴즈 추천 문제',           onClick: () => navigate('/select-recommend') },
            { color: 'blue',   icon: 'lucide:bookmark', title: '이어서 학습', desc: '이전에 풀던 문제를 이어서 학습',        onClick: () => navigate('/continue-study') },
          ].map((card) => (
            <div key={card.title} className={`action-card ${card.color}`} onClick={card.onClick} role="button" tabIndex={0}>
              <div className={`action-icon-box ${card.color}`}>
                <Icon icon={card.icon} width={22} height={22} />
              </div>
              <h3 className="action-title">{card.title}</h3>
              <p className="action-desc">{card.desc}</p>
              <span className="action-btn">시작하기 →</span>
            </div>
          ))}
        </div>

        <div className="recent-activity">
          <h3 className="section-title">최근 활동</h3>
          <div className="activity-list">
            {recentActivities.length === 0 ? (
              <div className="activity-empty">
                <Icon icon="lucide:inbox" width={32} height={32} />
                <p>아직 학습 기록이 없어요. 첫 문제를 풀어볼까요?</p>
              </div>
            ) : (
              recentActivities.map((a) => (
                <div key={a.id} className="activity-item stagger-item">
                  <div className={`activity-dot ${a.color}`} />
                  <div className="activity-content">
                    <p className="activity-title">{a.subject} · {a.difficulty} · {a.problemCount}개 완료</p>
                    <p className="activity-time">{a.timestamp}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
