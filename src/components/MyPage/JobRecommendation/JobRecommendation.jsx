import { useEffect, useMemo, useState } from 'react';
import SubjectAnalysis from './SubjectAnalysis.jsx';
import { request } from '../../../services/apiClient';
import { subjectLabel, toUiSubjectCode } from '../../../utils/mappings';

function parseRecommendationList(value) {
    return String(value || '')
        .split(/\r?\n|,|;|·|ㆍ/g)
        .map((item) => item
            .replace(/^\s*[-*]\s*/, '')
            .replace(/^\s*\d+[.)]\s*/, '')
            .trim())
        .filter(Boolean);
}

const EMPTY_MESSAGE = '직무 추천은 학습 세션을 완료한 뒤 확인할 수 있습니다.';

const JobRecommendation = () => {
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');
    const [data, setData] = useState(null);

    const loadRecommendation = async ({ generate = false } = {}) => {
        if (generate) setGenerating(true);
        else setLoading(true);

        setError('');
        try {
            const recommendation = await request(
                generate ? '/api/recommendations/generate' : '/api/recommendations',
                { method: generate ? 'POST' : 'GET' }
            );
            setData(recommendation);
        } catch (e) {
            if (e.code === 'NO_SUBMISSION_DATA') {
                setError(EMPTY_MESSAGE);
            } else {
                setError(e.message || '직무 추천 정보를 불러오지 못했습니다.');
            }
            setData(null);
        } finally {
            setLoading(false);
            setGenerating(false);
        }
    };

    useEffect(() => {
        let mounted = true;

        const load = async () => {
            await loadRecommendation();
            if (!mounted) return;
        };

        load();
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

        const jobs = parseRecommendationList(data.recommendedJobs);

        return {
            job: jobs.length ? jobs.join(', ') : (data.recommendedJobs || '-'),
            description: data.recommendationReason || '추천 이유 데이터가 없습니다.',
            match: `${Math.round(Number(data.accuracy || 0))}%`,
        };
    }, [data]);

    const subjects = useMemo(() => {
        if (!data) return [];

        const jobs = parseRecommendationList(data.recommendedJobs);
        const code = data.bestSubject || 'DS';
        const accuracy = Math.round(Number(data.accuracy || 0));

        return [
            {
                key: toUiSubjectCode(code),
                name: data.subjectName || subjectLabel(code),
                accuracy,
                style: accuracy >= 80 ? '강점' : '성장 가능',
                recommendedJobs: jobs.length ? jobs : ['추천 직무 준비 중'],
                reason: data.recommendationReason || '추천 이유 정보가 없습니다.',
                roadmap: data.roadmap || null,
            },
        ];
    }, [data]);

    return (
        <div className="mypage-container">
            <main className="job-page-wrapper">
                <h2 className="page-title">직무 추천</h2>
                <p className="page-subtitle">학습 성과를 바탕으로 맞춤형 직무를 추천해드립니다.</p>

                {loading && <p>추천 정보를 불러오는 중입니다...</p>}
                {error && <p style={{ color: 'var(--danger, #dc2626)' }}>{error}</p>}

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
                        <span>종합 매칭률</span>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button
                        className="generate-btn"
                        type="button"
                        onClick={() => loadRecommendation({ generate: true })}
                        disabled={loading || generating}
                    >
                        {generating ? '추천 생성 중...' : data ? '추천 다시 생성' : '추천 생성'}
                    </button>
                </div>

                <h2 className="page-title" style={{ marginTop: '3rem' }}>과목별 직무 분석</h2>
                {subjects.map((subject) => (
                    <SubjectAnalysis key={subject.key} subject={subject} />
                ))}
            </main>
        </div>
    );
};

export default JobRecommendation;
