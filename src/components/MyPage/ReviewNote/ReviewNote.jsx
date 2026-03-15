import React, { useState, useMemo, useEffect } from "react";
import * as wrongProblemsService from "../../../services/wrongProblems";
import { getWrongNoteDetail, getWrongNotes } from "../../../services/wrongNotesApi";
import SubjectFilter from "./SubjectFilter";
import DifficultyFilter from "./DifficultyFilter";
import ProblemItem from "./ProblemItem";

import "./ReviewNote.css";

const SUBJECT_MAP = {
    os: "운영체제",
    ds: "자료구조",
    db: "데이터베이스",
};

const DIFFICULTY_MAP = {
    easy: "초급",
    medium: "중급",
    hard: "고급",
};

const REVERSE_DIFFICULTY_MAP = {
    "초급": "easy",
    "중급": "medium",
    "고급": "hard",
};

function normalizeLocalWrongItems(wrongItems) {
    return wrongItems
        .filter((entry) => entry && entry.question && Array.isArray(entry.choices))
        .map((entry) => {
            const diffLabel = entry.difficulty || DIFFICULTY_MAP[entry.difficultyKey] || '중급';
            const diffKey = entry.difficultyKey || REVERSE_DIFFICULTY_MAP[diffLabel] || 'medium';

            return {
                ...entry,
                id: entry.id ?? entry.problemId,
                subjectKey: entry.subject,
                difficulty: diffLabel,
                difficultyKey: diffKey,
                subjectLabel: SUBJECT_MAP[entry.subject] || entry.subject,
            };
        });
}

function normalizeApiWrongItem(summary, detail) {
    const diffLabel = summary.difficulty || '중급';
    const diffKey = REVERSE_DIFFICULTY_MAP[diffLabel] || 'medium';

    const choiceArray = Array.isArray(detail?.choices)
        ? detail.choices.map((choice) => (typeof choice === 'string' ? choice : choice.content || ''))
        : [];

    const selectedNumber = detail?.selectedChoice ?? summary.selectedChoice;
    const correctNumber = detail?.correctChoice ?? summary.correctChoice;

    return {
        id: summary.problemId,
        problemId: summary.problemId,
        subject: summary.subject,
        subjectKey: summary.subject,
        subjectLabel: SUBJECT_MAP[summary.subject] || summary.subject,
        difficulty: diffLabel,
        difficultyKey: diffKey,
        question: detail?.question || summary.question || '',
        choices: choiceArray,
        answerIndex: typeof correctNumber === 'number' ? Math.max(0, correctNumber - 1) : -1,
        userSelectedIndex: typeof selectedNumber === 'number' ? Math.max(0, selectedNumber - 1) : -1,
        explanation: detail?.explanation || '',
    };
}

const ReviewNote = () => {
    const [selectedSubject, setSelectedSubject] = useState("all");
    const [selectedDifficulty, setSelectedDifficulty] = useState("all");
    const [showExplanation, setShowExplanation] = useState({});
    const [allWrongProblems, setAllWrongProblems] = useState([]);

    useEffect(() => {
        const loadWrongProblems = async () => {
            try {
                // 1) 서버 wrong-notes API 우선 시도
                const wrongList = await getWrongNotes();
                const summaries = Array.isArray(wrongList?.problems) ? wrongList.problems : [];

                if (summaries.length > 0) {
                    const details = await Promise.allSettled(
                        summaries.map((item) => getWrongNoteDetail(item.problemId))
                    );

                    const merged = summaries.map((summary, index) => {
                        const detailResult = details[index];
                        const detail = detailResult?.status === 'fulfilled' ? detailResult.value : null;
                        return normalizeApiWrongItem(summary, detail);
                    });

                    setAllWrongProblems(merged);
                    return;
                }
            } catch {
                // 2) API 미구현/오류 시 로컬 fallback
            }

            try {
                const wrongItems = wrongProblemsService.getAll();
                const enrichedProblems = normalizeLocalWrongItems(wrongItems);

                setAllWrongProblems(enrichedProblems);
            } catch (e) {
                console.error('failed to load wrong problems', e);
                setAllWrongProblems([]);
            }
        };

        loadWrongProblems();
    }, []);

    const filteredProblems = useMemo(() => {
        return allWrongProblems.filter(
            p =>
                (selectedSubject === "all" || p.subjectKey === selectedSubject) &&
                (selectedDifficulty === "all" || p.difficultyKey === selectedDifficulty)
        );
    }, [allWrongProblems, selectedSubject, selectedDifficulty]);

    const toggleExplanation = id => {
        setShowExplanation(prev => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <div className="review-note-container">
            <SubjectFilter
                selectedSubject={selectedSubject}
                setSelectedSubject={setSelectedSubject}
                totalCount={allWrongProblems.length}
            />

            <DifficultyFilter
                selectedDifficulty={selectedDifficulty}
                setSelectedDifficulty={setSelectedDifficulty}
            />

            <div className="wrong-list">
                {filteredProblems.length === 0 ? (
                    <div className="no-wrong-note">해당 조건의 오답이 없습니다 🎉</div>
                ) : (
                    filteredProblems.map((p, index) => (
                        <ProblemItem
                            key={p.id}
                            p={p}
                            index={index}
                            showExplanation={showExplanation}
                            toggleExplanation={toggleExplanation}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default ReviewNote;
