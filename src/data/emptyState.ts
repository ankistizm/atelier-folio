import { PlannerState } from '../types/planner';
import { getTodayIso } from '../utils/dates';

export function createEmptyPlannerState(): PlannerState {
  return {
    setupCompleted: false,
    settings: {
      name: '',
      title: '',
      city: '',
      quote: '',
      theme: 'espresso',
      soundEnabled: true,
      workStartHour: 8,
      workEndHour: 21,
      focusMinutes: 50,
      weekStartsMonday: true,
      defaultSpread: 'daily',
    },
    activeSpread: 'daily',
    selectedDate: getTodayIso(),
    days: {},
    tasks: [],
    habits: [],
    papers: [],
    deadlines: [],
    labNotes: [],
    notes: [],
    activeNoteId: '',
    readingQueue: [],
    weeklyGoals: [],
    kv: {},
  };
}
