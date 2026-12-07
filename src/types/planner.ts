export type SpreadId = 'monthly' | 'weekly' | 'daily' | 'academic' | 'notes' | 'settings';

export type ThemeId = 'espresso' | 'linen' | 'obsidian';

export interface SpreadMeta {
  id: SpreadId;
  index: number;
  label: string;
  shortLabel: string;
  leftTitle: string;
  rightTitle: string;
  tabColor: string;
}

export interface TimeBlock {
  id: string;
  date: string;
  time: string;
  endTime?: string;
  title: string;
  category: 'code' | 'academic' | 'meeting' | 'city';
  completed: boolean;
  notes?: string;
}

export interface DayEntry {
  date: string; // YYYY-MM-DD
  schedule: TimeBlock[];
  reflection: string;
  energyMood: 'Derin Odak' | 'Akışta' | 'Yoğun' | 'Sakin';
  weather?: string;
}

export interface TaskItem {
  id: string;
  date?: string; // YYYY-MM-DD
  title: string;
  domain: 'dev' | 'academic' | 'personal';
  priority: 'P0' | 'P1' | 'P2';
  tag?: string;
  completed: boolean;
  createdAt: string;
}

export interface HabitItem {
  id: string;
  label: string;
  doneDates: string[];
}

export type PaperStage = 'Taslak' | 'Deney / Kod' | 'Hakemde' | 'Revizyon' | 'Kabul';

export interface PaperItem {
  id: string;
  title: string;
  venue: string;
  stage: PaperStage;
  progress: number;
  coAuthors: string;
  deadline?: string;
  notes: string;
  citationKey?: string;
}

export interface DeadlineItem {
  id: string;
  title: string;
  kind: 'CFP' | 'Hibe / Proje' | 'Ders / Seminer' | 'Jüri' | 'Özel';
  date: string; // YYYY-MM-DD
  location?: string;
  notes?: string;
}

export interface LabNote {
  id: string;
  topic: string;
  date: string;
  summary: string;
  actionItem: string;
}

export type NoteCategory = 'Mimari' | 'Literatür' | 'Algoritma' | 'Ders' | 'Fikir';

export interface NoteItem {
  id: string;
  title: string;
  category: NoteCategory;
  tags: string[];
  content: string;
  updatedAt: string;
  pinned?: boolean;
}

export interface ReadingItem {
  id: string;
  title: string;
  authorOrVenue: string;
  status: 'Sırada' | 'Okunuyor' | 'Özetlendi';
  takeaway?: string;
}

export interface WeeklyGoal {
  id: string;
  weekKey: string; // YYYY-Www or Monday ISO YYYY-MM-DD
  text: string;
  done: boolean;
}

export interface PlannerSettings {
  name: string;
  title: string;
  city: string;
  quote: string;
  theme: ThemeId;
  soundEnabled: boolean;
  workStartHour: number;
  workEndHour: number;
  focusMinutes: number;
  weekStartsMonday: boolean;
  defaultSpread: 'daily' | 'weekly' | 'monthly';
}

export interface PlannerState {
  setupCompleted: boolean;
  settings: PlannerSettings;
  activeSpread: SpreadId;
  selectedDate: string; // YYYY-MM-DD
  days: Record<string, DayEntry>;
  tasks: TaskItem[];
  habits: HabitItem[];
  papers: PaperItem[];
  deadlines: DeadlineItem[];
  labNotes: LabNote[];
  notes: NoteItem[];
  activeNoteId: string;
  readingQueue: ReadingItem[];
  weeklyGoals: WeeklyGoal[];
  kv: Record<string, string>;
}
