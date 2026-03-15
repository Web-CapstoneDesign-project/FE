import { useEffect, useMemo, useState } from 'react';
import SubjectAnalysis from './SubjectAnalysis.jsx';
import { request } from '../../../services/apiClient';

const SUBJECT_LABEL = {
    DS: '자료구조',
    OS: '운영체제',
    DB: '데이터베이스',
};

const SUBJECT_KEY = {
    DS: 'ds',
    OS: 'os',
    DB: 'db',
};

const JobRecommendation = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [data, setData] = useState(null);

    useEffect(() => {
        let mounted = true;

        const loadRecommendation = async () => {
            setLoading(true);
            setError('');
            try {
                let recommendation = null;
                try {
                    recommendation = await request('/api/recommendations', { method: 'GET' });
                } catch {
                    recommendation = await request('/api/recommendations/generate', { method: 'POST' });
                }

                if (!mounted) return;
                setData(recommendation);
            } catch (e) {
                if (!mounted) return;
                setError(e.message || '직무 추천 정보를 불러오지 못했습니다.');
            } finally {
                if (mounted) setLoading(false);
            }
        };

        loadRecommendation();
        return () => {
            mounted = false;
        };
    }, []);

    const overall = useMemo(() => {
        if (!data) {
            return {
                job: '-',
                description: '추천 데이터가 없습니다.',
                match: '-%',
            };
        }

        return {
            job: data.recommendedJobs || '-',
            description: data.recommendationReason || '추천 사유 데이터가 없습니다.',
            match: `${Math.round(Number(data.accuracy || 0))}%`,
        };
    }, [data]);

    const subjects = useMemo(() => {
        if (!data) return [];

        const jobs = String(data.recommendedJobs || '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);

        const code = data.bestSubject || 'DS';
        return [
            {
                key: SUBJECT_KEY[code] || 'ds',
                name: data.subjectName || SUBJECT_LABEL[code] || code,
                accuracy: Math.round(Number(data.accuracy || 0)),
                style: Number(data.accuracy || 0) >= 80 ? '실전형' : '성장형',
                recommendedJobs: jobs,
                reason: data.recommendationReason || '추천 사유 정보가 없습니다.',
                skills: [],
            },
        ];
    }, [data]);

    return (
        <div className="mypage-container">
            
            <main className="job-page-wrapper">
            
                <h2 className="page-title">직무 추천</h2>
                <p className="page-subtitle">학습 성과를 바탕으로 맞춤형 직무를 추천해드립니다</p>

                {loading && <p>추천 정보를 불러오는 중입니다...</p>}
                {error && <p style={{ color: 'var(--danger, #dc2626)' }}>{error}</p>}

                {/*적합한 직무 탭*/}
                <div className="match-card">
                    <div>
                        <p style={{ opacity: 0.8 }}>가장 적합한 직무</p>
                        <h3 className="match-card-job">{overall.job}</h3>
                        <p>{overall.description}</p>
                    </div>
                    <div className="match-card-match">
                        <div className="match-ring">
                            {overall.match}
                        </div>
                        <span>종합 매칭도</span>
                    </div>
                </div>

                {/*과목별 직무 분석 탭*/}
                <h2 className="page-title" style={{ marginTop: '3rem' }}>과목별 직무 분석</h2>
                {subjects.map(subject => (
                    <SubjectAnalysis key={subject.key} subject={subject} />
                ))}
            </main>
        </div>
    );
}
export default JobRecommendation;