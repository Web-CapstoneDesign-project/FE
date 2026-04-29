import React from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { Icon } from '@iconify/react';
import '../../styles/mypage.css';

const TABS = [
  { path: '/mypage',                  label: '대시보드', icon: 'lucide:layout-dashboard', exact: true },
  { path: '/mypage/study-anal',       label: '학습 분석', icon: 'lucide:bar-chart-2' },
  { path: '/mypage/wrong-note',       label: '오답 노트', icon: 'lucide:notebook-pen' },
  { path: '/mypage/achievement',      label: '성취도',   icon: 'lucide:trophy' },
  { path: '/mypage/settings',         label: '설정',     icon: 'lucide:settings' },
  { path: '/mypage/job-recommendation', label: '직무 추천', icon: 'lucide:briefcase' },
];

const MyPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const isActive = (tab) => {
        if (tab.exact) return location.pathname === '/mypage' || location.pathname === '/mypage/';
        return location.pathname.startsWith(tab.path);
    };

    return (
        <>
            <header className="mypage-header">
                <div className="mypage-header-inner">
                    <button className="mypage-btn-back" aria-label="뒤로가기" onClick={() => navigate(-1)}>← Back</button>
                    <div className="mypage-brand">
                        <div className="mypage-brand-icon">📘</div>
                        <h1 className="mypage-brand-title">마이페이지</h1>
                    </div>
                    <button className="mypage-btn-home" onClick={() => navigate('/home')}>메인으로</button>
                </div>
            </header>

            <div className="mypage-container">
                <nav className="selectTab">
                    {TABS.map((tab) => (
                        <button
                            key={tab.path}
                            type="button"
                            className={isActive(tab) ? 'tab-btn active' : 'tab-btn'}
                            onClick={() => navigate(tab.path)}
                        >
                            <span className="tab-icon">
                                <Icon icon={tab.icon} width={18} height={18} />
                            </span>
                            <span className="tab-label">{tab.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="mypage-content">
                    <Outlet />
                </div>
            </div>
        </>
    );
};

export default MyPage;
