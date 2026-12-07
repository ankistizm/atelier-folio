import fs from 'node:fs';
import { DB_PATH, getDb, getFullState, resetDatabase } from './db.mjs';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5_000_000) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  try {
    const db = getDb();

    // GET /api/state
    if (method === 'GET' && pathname === '/api/state') {
      return sendJson(res, 200, getFullState());
    }

    // GET /api/export-db
    if (method === 'GET' && pathname === '/api/export-db') {
      const buf = fs.readFileSync(DB_PATH);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-sqlite3');
      res.setHeader('Content-Disposition', 'attachment; filename="atelier-folio.db"');
      res.end(buf);
      return;
    }

    // POST /api/setup
    if (method === 'POST' && pathname === '/api/setup') {
      const body = await readJsonBody(req);
      db.prepare(`
        UPDATE settings SET
          setup_completed = 1,
          name = ?,
          title = ?,
          city = ?,
          quote = ?,
          theme = ?,
          sound_enabled = ?,
          work_start_hour = ?,
          work_end_hour = ?,
          focus_minutes = ?,
          week_starts_monday = ?,
          default_spread = ?
        WHERE id = 1
      `).run(
        String(body.name ?? '').trim(),
        String(body.title ?? '').trim(),
        String(body.city ?? '').trim(),
        String(body.quote ?? '').trim(),
        String(body.theme ?? 'espresso'),
        body.soundEnabled === false ? 0 : 1,
        Number(body.workStartHour ?? 8),
        Number(body.workEndHour ?? 21),
        Number(body.focusMinutes ?? 50),
        body.weekStartsMonday === false ? 0 : 1,
        String(body.defaultSpread ?? 'daily')
      );

      if (Array.isArray(body.initialHabits)) {
        const insertHabit = db.prepare('INSERT OR IGNORE INTO habits (id, label, sort_order) VALUES (?, ?, ?)');
        body.initialHabits.forEach((label, idx) => {
          const clean = String(label || '').trim();
          if (clean) {
            insertHabit.run(`h-${Date.now()}-${idx}`, clean, idx);
          }
        });
      }

      return sendJson(res, 200, getFullState());
    }

    // PATCH /api/settings
    if (method === 'PATCH' && pathname === '/api/settings') {
      const body = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM settings WHERE id = 1').get();
      db.prepare(`
        UPDATE settings SET
          name = ?,
          title = ?,
          city = ?,
          quote = ?,
          theme = ?,
          sound_enabled = ?,
          work_start_hour = ?,
          work_end_hour = ?,
          focus_minutes = ?,
          week_starts_monday = ?,
          default_spread = ?
        WHERE id = 1
      `).run(
        body.name !== undefined ? String(body.name) : cur.name,
        body.title !== undefined ? String(body.title) : cur.title,
        body.city !== undefined ? String(body.city) : cur.city,
        body.quote !== undefined ? String(body.quote) : cur.quote,
        body.theme !== undefined ? String(body.theme) : cur.theme,
        body.soundEnabled !== undefined ? (body.soundEnabled ? 1 : 0) : cur.sound_enabled,
        body.workStartHour !== undefined ? Number(body.workStartHour) : cur.work_start_hour,
        body.workEndHour !== undefined ? Number(body.workEndHour) : cur.work_end_hour,
        body.focusMinutes !== undefined ? Number(body.focusMinutes) : cur.focus_minutes,
        body.weekStartsMonday !== undefined ? (body.weekStartsMonday ? 1 : 0) : cur.week_starts_monday,
        body.defaultSpread !== undefined ? String(body.defaultSpread) : cur.default_spread
      );
      return sendJson(res, 200, { ok: true });
    }

    // POST /api/reset
    if (method === 'POST' && pathname === '/api/reset') {
      resetDatabase();
      return sendJson(res, 200, getFullState());
    }

    // PUT /api/days/:date
    if (method === 'PUT' && pathname.startsWith('/api/days/')) {
      const date = decodeURIComponent(pathname.slice('/api/days/'.length));
      const body = await readJsonBody(req);
      const existing = db.prepare('SELECT * FROM day_entries WHERE date = ?').get(date);
      db.prepare(`
        INSERT INTO day_entries (date, reflection, energy_mood, weather)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(date) DO UPDATE SET
          reflection = excluded.reflection,
          energy_mood = excluded.energy_mood,
          weather = excluded.weather
      `).run(
        date,
        body.reflection !== undefined ? String(body.reflection) : existing?.reflection ?? '',
        body.energyMood !== undefined ? String(body.energyMood) : existing?.energy_mood ?? 'Derin Odak',
        body.weather !== undefined ? String(body.weather) : existing?.weather ?? ''
      );
      return sendJson(res, 200, { ok: true });
    }

    // Schedule Blocks CRUD
    if (method === 'POST' && pathname === '/api/blocks') {
      const b = await readJsonBody(req);
      db.prepare(`
        INSERT INTO schedule_blocks (id, date, start_time, end_time, title, category, completed, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        b.id,
        b.date,
        b.time,
        b.endTime || null,
        b.title,
        b.category || 'academic',
        b.completed ? 1 : 0,
        b.notes || ''
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/blocks/')) {
      const id = decodeURIComponent(pathname.slice('/api/blocks/'.length));
      const b = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM schedule_blocks WHERE id = ?').get(id);
      if (!cur) return sendJson(res, 404, { error: 'Not found' });
      db.prepare(`
        UPDATE schedule_blocks SET
          start_time = ?, end_time = ?, title = ?, category = ?, completed = ?, notes = ?
        WHERE id = ?
      `).run(
        b.time !== undefined ? b.time : cur.start_time,
        b.endTime !== undefined ? b.endTime : cur.end_time,
        b.title !== undefined ? b.title : cur.title,
        b.category !== undefined ? b.category : cur.category,
        b.completed !== undefined ? (b.completed ? 1 : 0) : cur.completed,
        b.notes !== undefined ? b.notes : cur.notes,
        id
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/blocks/')) {
      const id = decodeURIComponent(pathname.slice('/api/blocks/'.length));
      db.prepare('DELETE FROM schedule_blocks WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Tasks CRUD
    if (method === 'POST' && pathname === '/api/tasks') {
      const t = await readJsonBody(req);
      db.prepare(`
        INSERT INTO tasks (id, date, title, domain, priority, tag, completed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        t.id,
        t.date || null,
        t.title,
        t.domain || 'academic',
        t.priority || 'P1',
        t.tag || '',
        t.completed ? 1 : 0,
        t.createdAt
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
      const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
      const t = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
      if (!cur) return sendJson(res, 404, { error: 'Not found' });
      db.prepare(`
        UPDATE tasks SET title = ?, domain = ?, priority = ?, tag = ?, completed = ?, date = ?
        WHERE id = ?
      `).run(
        t.title !== undefined ? t.title : cur.title,
        t.domain !== undefined ? t.domain : cur.domain,
        t.priority !== undefined ? t.priority : cur.priority,
        t.tag !== undefined ? t.tag : cur.tag,
        t.completed !== undefined ? (t.completed ? 1 : 0) : cur.completed,
        t.date !== undefined ? t.date : cur.date,
        id
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/tasks/')) {
      const id = decodeURIComponent(pathname.slice('/api/tasks/'.length));
      db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Habits CRUD & toggle
    if (method === 'POST' && pathname === '/api/habits') {
      const h = await readJsonBody(req);
      const count = db.prepare('SELECT COUNT(*) AS c FROM habits').get().c;
      db.prepare('INSERT INTO habits (id, label, sort_order) VALUES (?, ?, ?)').run(h.id, h.label, count);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'POST' && pathname.match(/^\/api\/habits\/[^/]+\/toggle$/)) {
      const id = decodeURIComponent(pathname.split('/')[3]);
      const { date } = await readJsonBody(req);
      const exists = db.prepare('SELECT 1 FROM habit_logs WHERE habit_id = ? AND date = ?').get(id, date);
      if (exists) {
        db.prepare('DELETE FROM habit_logs WHERE habit_id = ? AND date = ?').run(id, date);
      } else {
        db.prepare('INSERT INTO habit_logs (habit_id, date) VALUES (?, ?)').run(id, date);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/habits/')) {
      const id = decodeURIComponent(pathname.slice('/api/habits/'.length));
      db.prepare('DELETE FROM habits WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Papers CRUD
    if (method === 'POST' && pathname === '/api/papers') {
      const p = await readJsonBody(req);
      db.prepare(`
        INSERT INTO papers (id, title, venue, stage, progress, co_authors, deadline, citation_key, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        p.id,
        p.title,
        p.venue || '',
        p.stage || 'Taslak',
        Number(p.progress ?? 0),
        p.coAuthors || '',
        p.deadline || '',
        p.citationKey || '',
        p.notes || ''
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/papers/')) {
      const id = decodeURIComponent(pathname.slice('/api/papers/'.length));
      const p = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM papers WHERE id = ?').get(id);
      if (!cur) return sendJson(res, 404, { error: 'Not found' });
      db.prepare(`
        UPDATE papers SET title = ?, venue = ?, stage = ?, progress = ?, co_authors = ?, deadline = ?, notes = ?
        WHERE id = ?
      `).run(
        p.title !== undefined ? p.title : cur.title,
        p.venue !== undefined ? p.venue : cur.venue,
        p.stage !== undefined ? p.stage : cur.stage,
        p.progress !== undefined ? Number(p.progress) : cur.progress,
        p.coAuthors !== undefined ? p.coAuthors : cur.co_authors,
        p.deadline !== undefined ? p.deadline : cur.deadline,
        p.notes !== undefined ? p.notes : cur.notes,
        id
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/papers/')) {
      const id = decodeURIComponent(pathname.slice('/api/papers/'.length));
      db.prepare('DELETE FROM papers WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Deadlines CRUD
    if (method === 'POST' && pathname === '/api/deadlines') {
      const d = await readJsonBody(req);
      db.prepare(`
        INSERT INTO deadlines (id, title, kind, date, location, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(d.id, d.title, d.kind || 'CFP', d.date, d.location || '', d.notes || '');
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/deadlines/')) {
      const id = decodeURIComponent(pathname.slice('/api/deadlines/'.length));
      db.prepare('DELETE FROM deadlines WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Lab Notes CRUD
    if (method === 'POST' && pathname === '/api/lab-notes') {
      const l = await readJsonBody(req);
      db.prepare(`
        INSERT INTO lab_notes (id, topic, date, summary, action_item)
        VALUES (?, ?, ?, ?, ?)
      `).run(l.id, l.topic, l.date, l.summary || '', l.actionItem || '');
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/lab-notes/')) {
      const id = decodeURIComponent(pathname.slice('/api/lab-notes/'.length));
      db.prepare('DELETE FROM lab_notes WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Notes CRUD
    if (method === 'POST' && pathname === '/api/notes') {
      const n = await readJsonBody(req);
      db.prepare(`
        INSERT INTO notes (id, title, category, tags, content, updated_at, pinned)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        n.id,
        n.title,
        n.category || 'Mimari',
        JSON.stringify(n.tags || []),
        n.content || '',
        n.updatedAt,
        n.pinned ? 1 : 0
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/notes/')) {
      const id = decodeURIComponent(pathname.slice('/api/notes/'.length));
      const n = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
      if (!cur) return sendJson(res, 404, { error: 'Not found' });
      db.prepare(`
        UPDATE notes SET title = ?, category = ?, tags = ?, content = ?, updated_at = ?, pinned = ?
        WHERE id = ?
      `).run(
        n.title !== undefined ? n.title : cur.title,
        n.category !== undefined ? n.category : cur.category,
        n.tags !== undefined ? JSON.stringify(n.tags) : cur.tags,
        n.content !== undefined ? n.content : cur.content,
        n.updatedAt !== undefined ? n.updatedAt : cur.updated_at,
        n.pinned !== undefined ? (n.pinned ? 1 : 0) : cur.pinned,
        id
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/notes/')) {
      const id = decodeURIComponent(pathname.slice('/api/notes/'.length));
      db.prepare('DELETE FROM notes WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Reading Queue CRUD
    if (method === 'POST' && pathname === '/api/reading') {
      const r = await readJsonBody(req);
      db.prepare(`
        INSERT INTO reading_queue (id, title, author_or_venue, status, takeaway)
        VALUES (?, ?, ?, ?, ?)
      `).run(r.id, r.title, r.authorOrVenue || '', r.status || 'Sırada', r.takeaway || '');
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/reading/')) {
      const id = decodeURIComponent(pathname.slice('/api/reading/'.length));
      const r = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM reading_queue WHERE id = ?').get(id);
      if (!cur) return sendJson(res, 404, { error: 'Not found' });
      db.prepare('UPDATE reading_queue SET status = ?, takeaway = ? WHERE id = ?').run(
        r.status !== undefined ? r.status : cur.status,
        r.takeaway !== undefined ? r.takeaway : cur.takeaway,
        id
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/reading/')) {
      const id = decodeURIComponent(pathname.slice('/api/reading/'.length));
      db.prepare('DELETE FROM reading_queue WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // Weekly Goals CRUD
    if (method === 'POST' && pathname === '/api/weekly-goals') {
      const g = await readJsonBody(req);
      db.prepare('INSERT INTO weekly_goals (id, week_key, text, done) VALUES (?, ?, ?, ?)').run(
        g.id,
        g.weekKey,
        g.text,
        g.done ? 1 : 0
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/weekly-goals/')) {
      const id = decodeURIComponent(pathname.slice('/api/weekly-goals/'.length));
      const g = await readJsonBody(req);
      const cur = db.prepare('SELECT * FROM weekly_goals WHERE id = ?').get(id);
      if (!cur) return sendJson(res, 404, { error: 'Not found' });
      db.prepare('UPDATE weekly_goals SET text = ?, done = ? WHERE id = ?').run(
        g.text !== undefined ? g.text : cur.text,
        g.done !== undefined ? (g.done ? 1 : 0) : cur.done,
        id
      );
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/weekly-goals/')) {
      const id = decodeURIComponent(pathname.slice('/api/weekly-goals/'.length));
      db.prepare('DELETE FROM weekly_goals WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    // KV Store (scratchpad, monthly focus, etc.)
    if (method === 'PUT' && pathname.startsWith('/api/kv/')) {
      const key = decodeURIComponent(pathname.slice('/api/kv/'.length));
      const { value } = await readJsonBody(req);
      db.prepare(`
        INSERT INTO kv_store (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `).run(key, String(value ?? ''));
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'API route not found' });
  } catch (err) {
    console.error('[SQLite API Error]', err);
    return sendJson(res, 500, { error: String(err?.message || err) });
  }
}
