import { PlannerSettings, PlannerState } from '../types/planner';

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API hatası: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface ApiStateResponse {
  setupCompleted: boolean;
  settings: PlannerSettings;
  days: PlannerState['days'];
  tasks: PlannerState['tasks'];
  habits: PlannerState['habits'];
  papers: PlannerState['papers'];
  deadlines: PlannerState['deadlines'];
  labNotes: PlannerState['labNotes'];
  notes: PlannerState['notes'];
  readingQueue: PlannerState['readingQueue'];
  weeklyGoals: PlannerState['weeklyGoals'];
  kv: Record<string, string>;
}

export const api = {
  fetchState: () => req<ApiStateResponse>('/api/state'),
  completeSetup: (payload: PlannerSettings & { initialHabits: string[] }) =>
    req<ApiStateResponse>('/api/setup', { method: 'POST', body: JSON.stringify(payload) }),
  updateSettings: (patch: Partial<PlannerSettings>) =>
    req('/api/settings', { method: 'PATCH', body: JSON.stringify(patch) }),
  resetDatabase: () => req<ApiStateResponse>('/api/reset', { method: 'POST' }),

  saveDayMeta: (date: string, data: { reflection?: string; energyMood?: string; weather?: string }) =>
    req(`/api/days/${encodeURIComponent(date)}`, { method: 'PUT', body: JSON.stringify(data) }),

  addBlock: (block: Record<string, unknown>) =>
    req('/api/blocks', { method: 'POST', body: JSON.stringify(block) }),
  updateBlock: (id: string, patch: Record<string, unknown>) =>
    req(`/api/blocks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteBlock: (id: string) =>
    req(`/api/blocks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addTask: (task: Record<string, unknown>) =>
    req('/api/tasks', { method: 'POST', body: JSON.stringify(task) }),
  updateTask: (id: string, patch: Record<string, unknown>) =>
    req(`/api/tasks/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteTask: (id: string) =>
    req(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addHabit: (habit: { id: string; label: string }) =>
    req('/api/habits', { method: 'POST', body: JSON.stringify(habit) }),
  toggleHabit: (id: string, date: string) =>
    req(`/api/habits/${encodeURIComponent(id)}/toggle`, { method: 'POST', body: JSON.stringify({ date }) }),
  deleteHabit: (id: string) =>
    req(`/api/habits/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addPaper: (paper: Record<string, unknown>) =>
    req('/api/papers', { method: 'POST', body: JSON.stringify(paper) }),
  updatePaper: (id: string, patch: Record<string, unknown>) =>
    req(`/api/papers/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deletePaper: (id: string) =>
    req(`/api/papers/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addDeadline: (deadline: Record<string, unknown>) =>
    req('/api/deadlines', { method: 'POST', body: JSON.stringify(deadline) }),
  deleteDeadline: (id: string) =>
    req(`/api/deadlines/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addLabNote: (note: Record<string, unknown>) =>
    req('/api/lab-notes', { method: 'POST', body: JSON.stringify(note) }),
  deleteLabNote: (id: string) =>
    req(`/api/lab-notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addNote: (note: Record<string, unknown>) =>
    req('/api/notes', { method: 'POST', body: JSON.stringify(note) }),
  updateNote: (id: string, patch: Record<string, unknown>) =>
    req(`/api/notes/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteNote: (id: string) =>
    req(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addReading: (item: Record<string, unknown>) =>
    req('/api/reading', { method: 'POST', body: JSON.stringify(item) }),
  updateReading: (id: string, patch: Record<string, unknown>) =>
    req(`/api/reading/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteReading: (id: string) =>
    req(`/api/reading/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  addWeeklyGoal: (goal: Record<string, unknown>) =>
    req('/api/weekly-goals', { method: 'POST', body: JSON.stringify(goal) }),
  updateWeeklyGoal: (id: string, patch: Record<string, unknown>) =>
    req(`/api/weekly-goals/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteWeeklyGoal: (id: string) =>
    req(`/api/weekly-goals/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  setKv: (key: string, value: string) =>
    req(`/api/kv/${encodeURIComponent(key)}`, { method: 'PUT', body: JSON.stringify({ value }) }),
};
