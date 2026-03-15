import { request } from './apiClient';

export async function getMyProfile() {
  return request('/api/users/me', { method: 'GET' });
}

export async function updateMyProfile(payload) {
  return request('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function getMySettings() {
  return request('/api/users/me/settings', { method: 'GET' });
}

export async function updateMySettings(payload) {
  return request('/api/users/me/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
