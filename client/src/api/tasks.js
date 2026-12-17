import { request } from './request.js';

export function listTasks({ status = '', course = '', page = 1, limit = 10 } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (course) params.set('course', course);
  params.set('page', String(page));
  params.set('limit', String(limit));
  return request(`/api/tasks?${params.toString()}`);
}

export function getTask(id) {
  return request(`/api/tasks/${id}`);
}

export function createTask(payload) {
  return request('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTask(id, payload) {
  return request(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteTask(id) {
  return request(`/api/tasks/${id}`, {
    method: 'DELETE',
  });
}
