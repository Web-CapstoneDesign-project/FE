import React, { useEffect, useMemo, useState } from "react";
import { getWrongNoteDetail, getWrongNotes } from "../../../services/wrongNotesApi";
import { listSubjects } from "../../../services/learningSession";
import { SUBJECT_DEFINITIONS, enrichSubject, subjectLabel, toDifficultyKey, toUiDifficulty } from "../../../utils/mappings";
import SubjectFilter from "./SubjectFilter";
import DifficultyFilter from "./DifficultyFilter";
import ProblemItem from "./ProblemItem";

import "./ReviewNote.scss";

const FALLBACK_SUBJECTS = SUBJECT_DEFINITIONS.map(enrichSubject);

function normalizeApiWrongItem(summary, detail) {
    const diffLabel = toUiDifficulty(summary.difficulty) || "중급";
    const diffKey = summary.difficultyKey || toDifficultyKey(summary.difficulty) || "medium";

    const choiceArray = Array.isArray(detail?.choices)
        ? detail.choices
            .slice()
            .sort((a, b) => Number(a.choiceNumber || 0) - Number(b.choiceNumber || 0))
            .map((choice) => (typeof choice === "string" ? choice : choice.content || ""))
        : [];

    const selectedNumber = detail?.selectedChoice ?? summary.selectedChoice;
    const correctNumber = detail?.correctChoice ?? summary.correctChoice;

    return {
        id: summary.problemId,
        problemId: summary.problemId,
        subject: summary.subject,
        subjectKey: summary.subject,
        subjectLabel: subjectLabel(summary.subject),
        difficulty: diffLabel,
        difficultyKey: diffKey,
        question: detail?.question || summary.question || "",
        choices: choiceArray,
        answerIndex: typeof correctNumber === "number" ? Math.max(0, correctNumber - 1) : -1,
        userSelectedIndex: typeof selectedNumber === "number" ? Math.max(0, selectedNumber - 1) : -1,
        explanation: detail?.explanation || "",
    };
}

const ReviewNote = () => {
    const [selectedSubject, setSelectedSubject] = useState("all");
    const [selectedDifficulty, setSelectedDifficulty] = useState("all");
    const [showExplanation, setShowExplanation] = useState({});
    const [allWrongProblems, setAllWrongProblems] = useState([]);
    const [subjects, setSubjects] = useState(FALLBACK_SUBJECTS);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        let mounted = true;

        const loadSubjects = async () => {
            try {
                const data = await listSubjects();
                if (!mounted) return;
                setSubjects(Array.isArray(data) && data.length > 0 ? data.map(enrichSubject) : FALLBACK_SUBJECTS);
            } catch {
                if (mounted) setSubjects(FALLBACK_SUBJECTS);
            }
        };

        loadSubjects();
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        const loadWrongProblems = async () => {
            setLoading(true);
            setLoadError("");

            try {
                const wrongList = await getWrongNotes({
                    subject: selectedSubject,
                    difficulty: selectedDifficulty,
                });
                const summaries = Array.isArray(wrongList?.problems) ? wrongList.problems : [];

                const details = await Promise.allSettled(
                    summaries.map((item) => getWrongNoteDetail(item.problemId))
                );

                const merged = summaries.map((summary, index) => {
                    const detailResult = details[index];
                    const detail = detailResult?.status === "fulfilled" ? detailResult.value : null;
                    return normalizeApiWrongItem(summary, detail);
                });

                setAllWrongProblems(merged);
            } catch (e) {
                console.error("failed to load wrong notes from api", e);
                setLoadError(e.message || "오답노트를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.");
                setAllWrongProblems([]);
            } finally {
                setLoading(false);
            }
        };

        loadWrongProblems();
    }, [selectedSubject, selectedDifficulty]);

    const filteredProblems = useMemo(() => {
        return allWrongProblems.filter(
            (p) =>
                (selectedSubject === "all" || p.subjectKey === selectedSubject) &&
                (selectedDifficulty === "all" || p.difficultyKey === selectedDifficulty)
        );
    }, [allWrongProblems, selectedSubject, selectedDifficulty]);

    const toggleExplanation = (id) => {
        setShowExplanation((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    return (
        <div className="review-note-container">
            <SubjectFilter
                selectedSubject={selectedSubject}
                setSelectedSubject={setSelectedSubject}
                totalCount={allWrongProblems.length}
                subjects={subjects}
            />

            <DifficultyFilter
                selectedDifficulty={selectedDifficulty}
                setSelectedDifficulty={setSelectedDifficulty}
            />

            <div className="wrong-list">
                {loading ? (
                    <div className="no-wrong-note">오답노트를 불러오는 중입니다...</div>
                ) : loadError ? (
                    <div className="no-wrong-note">{loadError}</div>
                ) : filteredProblems.length === 0 ? (
                    <div className="no-wrong-note">해당 조건의 오답이 없습니다.</div>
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
