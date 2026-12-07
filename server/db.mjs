import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const DB_PATH = path.join(DATA_DIR, 'atelier-folio.db');

let dbInstance = null;

export function getDb() {
  if (dbInstance) return dbInstance;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  dbInstance = db;
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      setup_completed INTEGER NOT NULL DEFAULT 0,
      name TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      quote TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT 'espresso',
      sound_enabled INTEGER NOT NULL DEFAULT 1,
      work_start_hour INTEGER NOT NULL DEFAULT 8,
      work_end_hour INTEGER NOT NULL DEFAULT 21,
      focus_minutes INTEGER NOT NULL DEFAULT 50,
      week_starts_monday INTEGER NOT NULL DEFAULT 1,
      default_spread TEXT NOT NULL DEFAULT 'daily'
    );

    INSERT OR IGNORE INTO settings (id, setup_completed) VALUES (1, 0);

    CREATE TABLE IF NOT EXISTS day_entries (
      date TEXT PRIMARY KEY,
      reflection TEXT NOT NULL DEFAULT '',
      energy_mood TEXT NOT NULL DEFAULT 'Derin Odak',
      weather TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS schedule_blocks (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'academic',
      completed INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_blocks_date ON schedule_blocks(date);

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      date TEXT,
      title TEXT NOT NULL,
      domain TEXT NOT NULL DEFAULT 'academic',
      priority TEXT NOT NULL DEFAULT 'P1',
      tag TEXT NOT NULL DEFAULT '',
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(date);

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS habit_logs (
      habit_id TEXT NOT NULL,
      date TEXT NOT NULL,
      PRIMARY KEY (habit_id, date),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS papers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      venue TEXT NOT NULL DEFAULT '',
      stage TEXT NOT NULL DEFAULT 'Taslak',
      progress INTEGER NOT NULL DEFAULT 0,
      co_authors TEXT NOT NULL DEFAULT '',
      deadline TEXT NOT NULL DEFAULT '',
      citation_key TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS deadlines (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'CFP',
      date TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_deadlines_date ON deadlines(date);

    CREATE TABLE IF NOT EXISTS lab_notes (
      id TEXT PRIMARY KEY,
      topic TEXT NOT NULL,
      date TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      action_item TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Mimari',
      tags TEXT NOT NULL DEFAULT '[]',
      content TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      pinned INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS reading_queue (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author_or_venue TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Sırada',
      takeaway TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS weekly_goals (
      id TEXT PRIMARY KEY,
      week_key TEXT NOT NULL,
      text TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_weekly_goals_week ON weekly_goals(week_key);

    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    );
  `);
}

export function resetDatabase() {
  const db = getDb();
  db.exec(`
    DELETE FROM habit_logs;
    DELETE FROM habits;
    DELETE FROM schedule_blocks;
    DELETE FROM day_entries;
    DELETE FROM tasks;
    DELETE FROM papers;
    DELETE FROM deadlines;
    DELETE FROM lab_notes;
    DELETE FROM notes;
    DELETE FROM reading_queue;
    DELETE FROM weekly_goals;
    DELETE FROM kv_store;
    UPDATE settings SET
      setup_completed = 0,
      name = '',
      title = '',
      city = '',
      quote = '',
      theme = 'espresso',
      sound_enabled = 1,
      work_start_hour = 8,
      work_end_hour = 21,
      focus_minutes = 50,
      week_starts_monday = 1,
      default_spread = 'daily'
    WHERE id = 1;
  `);
}

export function getFullState() {
  const db = getDb();
  const s = db.prepare('SELECT * FROM settings WHERE id = 1').get();

  const dayRows = db.prepare('SELECT * FROM day_entries').all();
  const blockRows = db.prepare('SELECT * FROM schedule_blocks ORDER BY start_time ASC').all();

  const days = {};
  for (const d of dayRows) {
    days[d.date] = {
      date: d.date,
      reflection: d.reflection || '',
      energyMood: d.energy_mood || 'Derin Odak',
      weather: d.weather || '',
      schedule: [],
    };
  }
  for (const b of blockRows) {
    if (!days[b.date]) {
      days[b.date] = {
        date: b.date,
        reflection: '',
        energyMood: 'Derin Odak',
        weather: '',
        schedule: [],
      };
    }
    days[b.date].schedule.push({
      id: b.id,
      date: b.date,
      time: b.start_time,
      endTime: b.end_time || undefined,
      title: b.title,
      category: b.category,
      completed: Boolean(b.completed),
      notes: b.notes || undefined,
    });
  }

  const tasks = db
    .prepare('SELECT * FROM tasks ORDER BY completed ASC, created_at DESC')
    .all()
    .map((t) => ({
      id: t.id,
      date: t.date || undefined,
      title: t.title,
      domain: t.domain,
      priority: t.priority,
      tag: t.tag || undefined,
      completed: Boolean(t.completed),
      createdAt: t.created_at,
    }));

  const habitLogs = db.prepare('SELECT * FROM habit_logs').all();
  const habits = db
    .prepare('SELECT * FROM habits ORDER BY sort_order ASC')
    .all()
    .map((h) => ({
      id: h.id,
      label: h.label,
      doneDates: habitLogs.filter((l) => l.habit_id === h.id).map((l) => l.date),
    }));

  const papers = db
    .prepare('SELECT * FROM papers')
    .all()
    .map((p) => ({
      id: p.id,
      title: p.title,
      venue: p.venue,
      stage: p.stage,
      progress: Number(p.progress),
      coAuthors: p.co_authors,
      deadline: p.deadline || undefined,
      citationKey: p.citation_key || undefined,
      notes: p.notes || '',
    }));

  const deadlines = db
    .prepare('SELECT * FROM deadlines ORDER BY date ASC')
    .all()
    .map((d) => ({
      id: d.id,
      title: d.title,
      kind: d.kind,
      date: d.date,
      location: d.location || undefined,
      notes: d.notes || undefined,
    }));

  const labNotes = db
    .prepare('SELECT * FROM lab_notes ORDER BY date DESC')
    .all()
    .map((l) => ({
      id: l.id,
      topic: l.topic,
      date: l.date,
      summary: l.summary,
      actionItem: l.action_item,
    }));

  const notes = db
    .prepare('SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC')
    .all()
    .map((n) => {
      let parsedTags = [];
      try {
        parsedTags = JSON.parse(n.tags || '[]');
      } catch {
        parsedTags = [];
      }
      return {
        id: n.id,
        title: n.title,
        category: n.category,
        tags: parsedTags,
        content: n.content,
        updatedAt: n.updated_at,
        pinned: Boolean(n.pinned),
      };
    });

  const readingQueue = db
    .prepare('SELECT * FROM reading_queue')
    .all()
    .map((r) => ({
      id: r.id,
      title: r.title,
      authorOrVenue: r.author_or_venue,
      status: r.status,
      takeaway: r.takeaway || undefined,
    }));

  const weeklyGoals = db
    .prepare('SELECT * FROM weekly_goals')
    .all()
    .map((g) => ({
      id: g.id,
      weekKey: g.week_key,
      text: g.text,
      done: Boolean(g.done),
    }));

  const kvRows = db.prepare('SELECT * FROM kv_store').all();
  const kv = {};
  for (const row of kvRows) {
    kv[row.key] = row.value;
  }

  return {
    setupCompleted: Boolean(s.setup_completed),
    settings: {
      name: s.name || '',
      title: s.title || '',
      city: s.city || '',
      quote: s.quote || '',
      theme: s.theme || 'espresso',
      soundEnabled: Boolean(s.sound_enabled),
      workStartHour: Number(s.work_start_hour ?? 8),
      workEndHour: Number(s.work_end_hour ?? 21),
      focusMinutes: Number(s.focus_minutes ?? 50),
      weekStartsMonday: Boolean(s.week_starts_monday ?? 1),
      defaultSpread: s.default_spread || 'daily',
    },
    days,
    tasks,
    habits,
    papers,
    deadlines,
    labNotes,
    notes,
    readingQueue,
    weeklyGoals,
    kv,
  };
}
