import { request } from './apiClient';
import { toUiDifficulty, toUiSubjectCode } from './learningSession';

export async function getWrongNotes() {
  const data = await request('/api/wrong-notes', { method: 'GET' });
  const problems = Array.isArray(data?.problems) ? data.problems : [];

  return {
    wrongCount: Number(data?.wrongCount || problems.length || 0),
    problems: problems.map((item) => ({
      problemId: item.problemId,
      subject: toUiSubjectCode(item.subjectCode),
      difficulty: toUiDifficulty(item.difficulty),
      question: item.question,
      selectedChoice: item.selectedChoice,
      correctChoice: item.correctChoice,
    })),
  };
}

export async function getWrongNoteDetail(problemId) {
  return request(`/api/wrong-notes/${problemId}`, { method: 'GET' });
}
