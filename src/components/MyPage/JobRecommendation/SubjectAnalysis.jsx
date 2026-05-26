import SubjectIcon from './SubjectIcon';
import { Icon } from '@iconify/react';

const SubjectAnalysis = ({ subject }) => (
    <div className="subject-analysis-card">
        <div className="subject-analysis-header">
            <div className="subject-info">
                <SubjectIcon type={subject.key} />
                <div className="subject-details">
                    <h3>{subject.name}</h3>
                    <p className="subject-meta">
                        정확도: <span className="accent">{subject.accuracy}%</span>
                    </p>
                </div>
            </div>
            <span className="subject-style">
                {subject.style}
            </span>
        </div>

        {/* 추천 직무 */}
        <div className="analysis-sub-section">
            <p className="analysis-section-title">
                <Icon icon="lucide:briefcase-business" width={16} height={16} /> 추천 직무
            </p>
            <div className="pill-container">
                {subject.recommendedJobs.map((job, i) => (
                    <span key={i} className="pill-job">
                        {job}
                    </span>
                ))}
            </div>
        </div>

        {/* 추천 이유 */}
        <div className="analysis-sub-section">
            <p className="analysis-section-title">
                <Icon icon="lucide:lightbulb" width={16} height={16} /> 추천 이유
            </p>
            <p className="analysis-section-content">{subject.reason}</p>
        </div>

        {/* 학습 로드맵 */}
        {subject.roadmap && (
            <div className="analysis-sub-section">
                <p className="analysis-section-title">
                    <Icon icon="lucide:map" width={16} height={16} /> 학습 로드맵
                </p>
                <div className="roadmap-meta">
                    <span className="roadmap-target">목표: {subject.roadmap.targetJob}</span>
                    <span className="roadmap-duration">예상 기간: {subject.roadmap.totalMonths}개월</span>
                </div>
                <div className="roadmap-steps">
                    {subject.roadmap.steps.map((step) => (
                        <div key={step.stepNumber} className="roadmap-step">
                            <div className="roadmap-step-header">
                                <span className="roadmap-step-number">STEP {step.stepNumber}</span>
                                <span className="roadmap-step-phase">{step.phase}</span>
                                <span className="roadmap-step-duration">{step.duration}</span>
                            </div>
                            <div className="pill-container" style={{ marginTop: '0.5rem' }}>
                                {step.topics.map((topic, i) => (
                                    <span key={i} className="pill-skill">
                                        {topic}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}
    </div>
);

export default SubjectAnalysis;
