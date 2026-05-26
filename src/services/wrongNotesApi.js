import { request } from './apiClient';
import { toApiDifficulty, toApiSubjectCode, toDifficultyKey, toUiDifficulty, toUiSubjectCode } from './learningSession';

function buildWrongNotesPath({ subject, difficulty } = {}) {
  const params = new URLSearchParams();

  if (subject && subject !== 'all') {
    params.set('subjectCode', toApiSubjectCode(subject));
  }

  if (difficulty && difficulty !== 'all') {
    params.set('difficulty', toApiDifficulty(difficulty));
  }

  const query = params.toString();
  return query ? `/api/wrong-notes?${query}` : '/api/wrong-notes';
}

export async function getWrongNotes(filters = {}) {
  const data = await request(buildWrongNotesPath(filters), { method: 'GET' });
  const problems = Array.isArray(data?.problems) ? data.problems : [];

  return {
    wrongCount: Number(data?.wrongCount || problems.length || 0),
    problems: problems.map((item) => ({
      problemId: item.problemId,
      subject: toUiSubjectCode(item.subjectCode),
      difficulty: toUiDifficulty(item.difficulty),
      difficultyKey: toDifficultyKey(item.difficulty),
      question: item.question,
      selectedChoice: item.selectedChoice,
      correctChoice: item.correctChoice,
    })),
  };
}

export async function getWrongNoteDetail(problemId) {
  return request(`/api/wrong-notes/${problemId}`, { method: 'GET' });
}
