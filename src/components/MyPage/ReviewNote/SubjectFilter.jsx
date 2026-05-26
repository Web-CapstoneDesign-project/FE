import React from "react";
import { subjectLabel } from "../../../utils/mappings";

const SubjectFilter = ({ selectedSubject, setSelectedSubject, totalCount, subjects = [] }) => {
    return (
        <div className="subject-tabs">
            <button
                className={selectedSubject === "all" ? "active" : ""}
                onClick={() => setSelectedSubject("all")}
            >
                전체 과목 ({totalCount})
            </button>

            {subjects.map((subject) => {
                const key = subject.ui || subject.code;
                return (
                    <button
                        key={key}
                        className={selectedSubject === key ? "active" : ""}
                        onClick={() => setSelectedSubject(key)}
                    >
                        {subject.name || subjectLabel(subject.code || key)}
                    </button>
                );
            })}
        </div>
    );
};

export default SubjectFilter;
