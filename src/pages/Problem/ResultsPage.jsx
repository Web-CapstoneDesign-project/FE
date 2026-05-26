// src/pages/Problem/ResultsPage.jsx
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import ResultsPageComponent from '../../components/Problem/ResultsPage';
import '../../styles/problem.scss';

export default function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const results = location.state || {
    correctCount: 0,
    wrongCount: 0,
    totalScore: 0,
    problems: [],
    subject: '',
    difficulty: ''
  };

  const handleRetry = () => {
    navigate('/select-course');
  };

  const handleHome = () => {
    navigate('/home');
  };

  return (
    <ResultsPageComponent
      results={results}
      onRetry={handleRetry}
      onHome={handleHome}
      theme={theme}
    />
  );
}
