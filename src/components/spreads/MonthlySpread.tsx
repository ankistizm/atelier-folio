import React, { useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { DeadlineItem, PlannerState } from '../../types/planner';
import { getMonthGrid, getMonthKey, getTodayIso } from '../../utils/dates';

interface MonthlySpreadProps {
  side: 'left' | 'right';
  state: PlannerState;
  onShiftMonth: (delta: -1 | 1) => void;
  onSelectDay: (isoDate: string) => void;
  onSaveKv: (key: string, value: string) => void;
  onAddDeadline: (item: DeadlineItem) => void;
  onDeleteDeadline: (id: string) => void;
}

export const MonthlySpread: React.FC<MonthlySpreadProps> = ({
  side,
  state,
  onShiftMonth,
  onSelectDay,
  onSaveKv,
  onAddDeadline,
  onDeleteDeadline,
}) => {
  const todayIso = getTodayIso();
  const monthKey = getMonthKey(state.selectedDate);
  const [y, m] = monthKey.split('-').map(Number);
  const monthTitle = new Date(y, m - 1, 1).toLocaleDateString('tr-TR', {
    month: 'long',
    year: 'numeric',
  });

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(state.selectedDate);
  const [kind, setKind] = useState<DeadlineItem['kind']>('CFP');

  if (side === 'left') {
    const monthDeadlines = state.deadlines
      .filter((d) => d.date.startsWith(monthKey))
      .sort((a, b) => a.date.localeCompare(b.date));

    const monthBlocksCount = Object.entries(state.days)
      .filter(([iso]) => iso.startsWith(monthKey))
      .reduce((acc, [, d]) => acc + d.schedule.length, 0);

    const monthTasksCount = state.tasks.filter((t) => (t.date || '').startsWith(monthKey)).length;
    const focusNote = state.kv[`month_focus:${monthKey}`] ?? '';

    const handleCreate = (e: React.FormEvent) => {
      e.preventDefault();
      if (!title.trim()) return;
      onAddDeadline({
        id: `d-${Date.now()}`,
        title: title.trim(),
        kind,
        date,
      });
      setTitle('');
      setShowAdd(false);
    };

    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>AYLIK TAKVİM · FİHRİST</span>
            <span className="mono-stat">
              {monthBlocksCount} blok · {monthTasksCount} görev
            </span>
          </div>
          <div className="date-row">
            <h2 className="serif-title" style={{ textTransform: 'capitalize' }}>
              {monthTitle}
            </h2>
            <div className="date-nav-pills">
              <button type="button" className="icon-btn" title="Önceki Ay" onClick={() => onShiftMonth(-1)}>
                <ChevronLeft size={14} />
              </button>
              <button type="button" className="mini-pill" onClick={() => onSelectDay(todayIso)}>
                Bugün
              </button>
              <button type="button" className="icon-btn" title="Sonraki Ay" onClick={() => onShiftMonth(1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </header>

        <div className="page-scroll">
          <div className="section-bar">
            <span className="section-heading">BU AYIN ODAĞI & NİYETİ</span>
          </div>
          <textarea
            className="reflection-box"
            rows={3}
            placeholder={`${monthTitle} için ana hedefler, ders planı veya araştırma odağı...`}
            value={focusNote}
            onChange={(e) => onSaveKv(`month_focus:${monthKey}`, e.target.value)}
          />

          <div className="section-bar mt-sm">
            <span className="section-heading">AYIN ÖNEMLİ TARİHLERİ & TESLİMLERİ</span>
            <button type="button" className="text-btn" onClick={() => setShowAdd((v) => !v)}>
              <Plus size={12} /> Tarih Ekle
            </button>
          </div>

          {showAdd && (
            <form className="inline-card-form" onSubmit={handleCreate}>
              <input
                type="text"
                className="paper-input"
                placeholder="Etkinlik, CFP, sınav veya teslim..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <div className="form-row">
                <input type="date" className="paper-input" value={date} onChange={(e) => setDate(e.target.value)} />
                <select
                  className="paper-select"
                  value={kind}
                  onChange={(e) => setKind(e.target.value as DeadlineItem['kind'])}
                >
                  <option value="CFP">CFP</option>
                  <option value="Hibe / Proje">Hibe / Proje</option>
                  <option value="Ders / Seminer">Ders / Seminer</option>
                  <option value="Jüri">Jüri</option>
                  <option value="Özel">Özel</option>
                </select>
                <button type="submit" className="mini-pill primary">
                  Kaydet
                </button>
              </div>
            </form>
          )}

          {monthDeadlines.length === 0 ? (
            <div className="empty-paper-note">
              Bu ay için kayıtlı özel tarih veya teslim bulunmuyor. Sağdaki takvimden gün seçerek doğrudan günlüğe geçebilirsiniz.
            </div>
          ) : (
            <div className="deadline-list">
              {monthDeadlines.map((d) => (
                <div key={d.id} className="deadline-row">
                  <button
                    type="button"
                    className="countdown-badge"
                    onClick={() => onSelectDay(d.date)}
                    title="Güne git"
                  >
                    <CalendarClock size={11} />
                    <span>{d.date.slice(8)}</span>
                  </button>
                  <div className="deadline-body">
                    <div className="deadline-top">
                      <span className="deadline-title">{d.title}</span>
                      <span className="domain-chip">{d.kind}</span>
                    </div>
                  </div>
                  <button type="button" className="row-delete" onClick={() => onDeleteDeadline(d.id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // RIGHT PAGE: Full 7-Column Printed Monthly Calendar Grid
  const cells = getMonthGrid(state.selectedDate, state.settings.weekStartsMonday);
  const weekHeaders = state.settings.weekStartsMonday
    ? ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
    : ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>AYLIK TAKVİM IZGARASI</span>
          <span className="mono-stat">Güne tıklayarak sayfayı çevirin</span>
        </div>
        <div className="month-weekdays">
          {weekHeaders.map((wd) => (
            <div key={wd} className="month-wd-cell">
              {wd}
            </div>
          ))}
        </div>
      </header>

      <div className="month-grid-wrap">
        <div className="month-grid">
          {cells.map((cell) => {
            const blocks = state.days[cell.iso]?.schedule ?? [];
            const dayTasks = state.tasks.filter((t) => t.date === cell.iso && !t.completed);
            const dayDeadlines = state.deadlines.filter((d) => d.date === cell.iso);
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === state.selectedDate;
            const firstLabel = dayDeadlines[0]?.title || blocks[0]?.title || dayTasks[0]?.title;

            return (
              <button
                key={cell.iso}
                type="button"
                className={`month-cell ${cell.inCurrentMonth ? '' : 'is-outside'} ${isToday ? 'is-today' : ''} ${
                  isSelected ? 'is-selected' : ''
                }`}
                onClick={() => onSelectDay(cell.iso)}
              >
                <div className="month-cell-top">
                  <span className="month-day-num">{cell.dayNum}</span>
                  <div className="month-dots">
                    {blocks.length > 0 && <span className="dot dot-block" title={`${blocks.length} zaman bloğu`} />}
                    {dayTasks.length > 0 && <span className="dot dot-task" title={`${dayTasks.length} görev`} />}
                    {dayDeadlines.length > 0 && <span className="dot dot-deadline" title="Önemli tarih" />}
                  </div>
                </div>
                {firstLabel && <div className="month-cell-preview">{firstLabel}</div>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
