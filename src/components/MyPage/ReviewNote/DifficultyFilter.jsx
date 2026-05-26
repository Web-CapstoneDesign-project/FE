import React from "react";
import { DIFFICULTY_OPTIONS } from "../../../utils/mappings";

const DifficultyFilter = ({ selectedDifficulty, setSelectedDifficulty }) => {
    return (
        <div className="difficulty-tabs">
            <button
                className={selectedDifficulty === "all" ? "active" : ""}
                onClick={() => setSelectedDifficulty("all")}
            >
                전체 난이도
            </button>

            {DIFFICULTY_OPTIONS.map(({ key, label }) => (
                <button
                    key={key}
                    className={selectedDifficulty === key ? "active" : ""}
                    onClick={() => setSelectedDifficulty(key)}
                >
                    {label}
                </button>
            ))}
        </div>
    );
};

export default DifficultyFilter;
