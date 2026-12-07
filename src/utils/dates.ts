export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const dt = parseIsoDate(iso);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return formatIsoDate(dt);
}

export function shiftIsoMonth(iso: string, deltaMonths: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  const daysInTarget = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, daysInTarget));
  return formatIsoDate(target);
}

export function getMonthKey(iso: string): string {
  return iso.slice(0, 7); // YYYY-MM
}

export function getWeekStartIso(iso: string, weekStartsMonday = true): string {
  const dt = parseIsoDate(iso);
  const day = dt.getUTCDay(); // 0=Sun..6=Sat
  const offset = weekStartsMonday ? (day === 0 ? -6 : 1 - day) : -day;
  dt.setUTCDate(dt.getUTCDate() + offset);
  return formatIsoDate(dt);
}

export function getWeekDays(anchorIso: string, weekStartsMonday = true): {
  iso: string;
  dayShort: string;
  dayLong: string;
  dayNum: string;
}[] {
  const startIso = getWeekStartIso(anchorIso, weekStartsMonday);
  const start = parseIsoDate(startIso);
  const shortsMon = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const longsMon = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const shortsSun = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const longsSun = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start.getTime() + i * 86400000);
    return {
      iso: formatIsoDate(dt),
      dayShort: weekStartsMonday ? shortsMon[i] : shortsSun[i],
      dayLong: weekStartsMonday ? longsMon[i] : longsSun[i],
      dayNum: String(dt.getUTCDate()).padStart(2, '0'),
    };
  });
}

export function getIsoWeekNumber(iso: string): number {
  const dt = parseIsoDate(iso);
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  return Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getDayPartsTr(iso: string): {
  dayNum: string;
  monthYear: string;
  weekday: string;
  weekNum: number;
} {
  const [y, m, d] = iso.split('-').map(Number);
  const local = new Date(y, m - 1, d);
  return {
    dayNum: String(d).padStart(2, '0'),
    monthYear: local.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
    weekday: local.toLocaleDateString('tr-TR', { weekday: 'long' }),
    weekNum: getIsoWeekNumber(iso),
  };
}

export function getMonthGrid(anchorIso: string, weekStartsMonday = true): {
  iso: string;
  dayNum: number;
  inCurrentMonth: boolean;
}[] {
  const [y, m] = anchorIso.split('-').map(Number);
  const firstOfMonth = new Date(Date.UTC(y, m - 1, 1));
  const firstDay = firstOfMonth.getUTCDay();
  const leadDays = weekStartsMonday ? (firstDay === 0 ? 6 : firstDay - 1) : firstDay;
  const gridStart = new Date(firstOfMonth.getTime() - leadDays * 86400000);

  return Array.from({ length: 42 }, (_, i) => {
    const dt = new Date(gridStart.getTime() + i * 86400000);
    return {
      iso: formatIsoDate(dt),
      dayNum: dt.getUTCDate(),
      inCurrentMonth: dt.getUTCMonth() === m - 1,
    };
  });
}
