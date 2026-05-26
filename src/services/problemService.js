import { request } from './apiClient';

export async function generateProblems({ subSubjectCode, difficulty, count }) {
  return request('/api/problems/generate', {
    method: 'POST',
    body: JSON.stringify({ subSubjectCode, difficulty, count }),
  });
}
