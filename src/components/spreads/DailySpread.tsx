import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Coffee,
  GraduationCap,
  MapPin,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { DayEntry, PlannerState, TaskItem, TimeBlock } from '../../types/planner';
import { getDayPartsTr, getTodayIso } from '../../utils/dates';
import { playCheckSound, playTimerBell } from '../../utils/sound';

interface DailySpreadProps {
  side: 'left' | 'right';
  state: PlannerState;
  onShiftDay: (delta: -1 | 1) => void;
  onSelectDate: (iso: string) => void;
  onOpenCalendar: () => void;
  onSaveDayMeta: (date: string, patch: Partial<Pick<DayEntry, 'reflection' | 'energyMood' | 'weather'>>) => void;
  onAddBlock: (block: TimeBlock) => void;
  onToggleBlock: (id: string, completed: boolean) => void;
  onDeleteBlock: (id: string) => void;
  onAddTask: (task: TaskItem) => void;
  onToggleTask: (id: string, completed: boolean) => void;
  onDeleteTask: (id: string) => void;
  onAddHabit: (label: string) => void;
  onToggleHabit: (id: string, date: string) => void;
  onDeleteHabit: (id: string) => void;
}

const CATEGORY_META: Record<TimeBlock['category'], { label: string; icon: React.ReactNode; cls: string }> = {
  code: { label: 'Kod', icon: <Code2 size={11} />, cls: 'cat-code' },
  academic: { label: 'Akademik', icon: <GraduationCap size={11} />, cls: 'cat-academic' },
  meeting: { label: 'Toplantı', icon: <Users size={11} />, cls: 'cat-meeting' },
  city: { label: 'Şehir', icon: <Coffee size={11} />, cls: 'cat-city' },
};

const MOODS: DayEntry['energyMood'][] = ['Derin Odak', 'Akışta', 'Yoğun', 'Sakin'];

export const DailySpread: React.FC<DailySpreadProps> = ({
  side,
  state,
  onShiftDay,
  onSelectDate,
  onOpenCalendar,
  onSaveDayMeta,
  onAddBlock,
  onToggleBlock,
  onDeleteBlock,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
}) => {
  const todayIso = getTodayIso();
  const parts = getDayPartsTr(state.selectedDate);
  const defaultFocus = state.settings.focusMinutes || 50;

  const [focusDuration, setFocusDuration] = useState<number>(defaultFocus);
  const [secondsLeft, setSecondsLeft] = useState(defaultFocus * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Hourly slot editor
  const [activeSlotHour, setActiveSlotHour] = useState<number | null>(null);
  const [slotEnd, setSlotEnd] = useState('');
  const [slotTitle, setSlotTitle] = useState('');
  const [slotCat, setSlotCat] = useState<TimeBlock['category']>('academic');

  // Right page controls
  const [taskScope, setTaskScope] = useState<'day' | 'all'>('day');
  const [domainFilter, setDomainFilter] = useState<'all' | TaskItem['domain']>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDomain, setNewTaskDomain] = useState<TaskItem['domain']>('academic');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskItem['priority']>('P1');
  const [newTaskTag, setNewTaskTag] = useState('');
  const [habitInput, setHabitInput] = useState('');
  const [showAddHabit, setShowAddHabit] = useState(false);

  useEffect(() => {
    setFocusDuration(defaultFocus);
    setSecondsLeft(defaultFocus * 60);
    setTimerRunning(false);
  }, [defaultFocus]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playTimerBell(state.settings.soundEnabled);
          return focusDuration * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, focusDuration, state.settings.soundEnabled]);

  const currentDay: DayEntry = state.days[state.selectedDate] ?? {
    date: state.selectedDate,
    schedule: [],
    reflection: '',
    energyMood: 'Derin Odak',
    weather: '',
  };

  if (side === 'left') {
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const startHour = state.settings.workStartHour ?? 8;
    const endHour = state.settings.workEndHour ?? 21;
    const hours = Array.from({ length: Math.max(1, endHour - startHour + 1) }, (_, i) => startHour + i);
    const dayDeadlines = state.deadlines.filter((d) => d.date === state.selectedDate);

    const openSlot = (hr: number) => {
      setActiveSlotHour(hr);
      setSlotEnd(`${String(Math.min(23, hr + 1)).padStart(2, '0')}:00`);
      setSlotTitle('');
    };

    const submitSlot = (e: React.FormEvent) => {
      e.preventDefault();
      if (activeSlotHour === null || !slotTitle.trim()) return;
      onAddBlock({
        id: `tb-${Date.now()}`,
        date: state.selectedDate,
        time: `${String(activeSlotHour).padStart(2, '0')}:00`,
        endTime: slotEnd || undefined,
        title: slotTitle.trim(),
        category: slotCat,
        completed: false,
      });
      setActiveSlotHour(null);
      setSlotTitle('');
    };

    return (
      <div className="page-inner">
        <header className="page-header">
          <div className="running-meta">
            <span>GÜNLÜK AJANDA · {parts.weekNum}. HAFTA</span>
            <div className="date-nav-pills">
              <button type="button" className="mini-pill" onClick={onOpenCalendar} title="Aylık Takvime Dön">
                <Calendar size={11} /> Takvim
              </button>
              <button type="button" className="icon-btn" title="Önceki Gün (Sayfayı Geri Çevir)" onClick={() => onShiftDay(-1)}>
                <ChevronLeft size={14} />
              </button>
              {state.selectedDate !== todayIso && (
                <button type="button" className="mini-pill" onClick={() => onSelectDate(todayIso)}>
                  Bugün
                </button>
              )}
              <button type="button" className="icon-btn" title="Sonraki Gün (Sayfayı Çevir)" onClick={() => onShiftDay(1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="printed-date-masthead">
            <div className="printed-day-big">{parts.dayNum}</div>
            <div className="printed-day-meta">
              <div className="printed-weekday">{parts.weekday}</div>
              <div className="printed-monthyear">{parts.monthYear}</div>
            </div>
            {state.settings.city && (
              <span className="city-chip">
                <MapPin size={11} /> {state.settings.city}
              </span>
            )}
          </div>

          <div className="mood-strip">
            <span className="mood-label">Ritim:</span>
            {MOODS.map((m) => (
              <button
                key={m}
                type="button"
                className={`mood-pill ${currentDay.energyMood === m ? 'is-active' : ''}`}
                onClick={() => onSaveDayMeta(state.selectedDate, { energyMood: m })}
              >
                {m}
              </button>
            ))}
          </div>
        </header>

        {/* Deep Work Timer */}
        <section className="focus-bar">
          <div className="focus-left">
            <Clock size={13} className="accent-icon" />
            <span className="focus-label">Odak</span>
            <span className="focus-clock">
              {mins}:{secs}
            </span>
          </div>
          <div className="focus-actions">
            {[25, 50, 90].map((d) => (
              <button
                key={d}
                type="button"
                className={`mini-pill ${focusDuration === d ? 'is-active' : ''}`}
                onClick={() => {
                  setTimerRunning(false);
                  setFocusDuration(d);
                  setSecondsLeft(d * 60);
                }}
              >
                {d}d
              </button>
            ))}
            <button
              type="button"
              className="mini-pill primary"
              onClick={() => setTimerRunning((r) => !r)}
              title={timerRunning ? 'Duraklat' : 'Başlat'}
            >
              {timerRunning ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              title="Sıfırla"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(focusDuration * 60);
              }}
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </section>

        {dayDeadlines.length > 0 && (
          <div className="day-deadline-banner">
            {dayDeadlines.map((d) => (
              <span key={d.id} className="urgent-banner-chip">
                ★ {d.kind}: {d.title}
              </span>
            ))}
          </div>
        )}

        <div className="section-bar">
          <span className="section-heading">SAATLİK BASILI ÇİZELGE (EKLEMEK İÇİN SAATE TIKLAYIN)</span>
        </div>

        <div className="page-scroll">
          <div className="hourly-sheet">
            {hours.map((hr) => {
              const hrStr = String(hr).padStart(2, '0');
              const blocksInHour = currentDay.schedule.filter((b) => b.time.startsWith(`${hrStr}:`));
              const isAddingHere = activeSlotHour === hr;

              return (
                <div key={hr} className="hour-row">
                  <button
                    type="button"
                    className="hour-label-btn"
                    title={`${hrStr}:00 için kayıt ekle`}
                    onClick={() => (isAddingHere ? setActiveSlotHour(null) : openSlot(hr))}
                  >
                    <span>{hrStr}:00</span>
                    <Plus size={10} className="hour-plus" />
                  </button>

                  <div className="hour-content">
                    {isAddingHere && (
                      <form className="slot-inline-form" onSubmit={submitSlot}>
                        <input
                          type="text"
                          autoFocus
                          className="paper-input flex-1"
                          placeholder={`${hrStr}:00 — Ders, kodlama, toplantı...`}
                          value={slotTitle}
                          onChange={(e) => setSlotTitle(e.target.value)}
                        />
                        <input
                          type="time"
                          className="paper-input time-input"
                          value={slotEnd}
                          onChange={(e) => setSlotEnd(e.target.value)}
                        />
                        <select
                          className="paper-select"
                          value={slotCat}
                          onChange={(e) => setSlotCat(e.target.value as TimeBlock['category'])}
                        >
                          <option value="academic">Akademik</option>
                          <option value="code">Kod</option>
                          <option value="meeting">Toplantı</option>
                          <option value="city">Şehir</option>
                        </select>
                        <button type="submit" className="mini-pill primary">
                          Kaydet
                        </button>
                      </form>
                    )}

                    {blocksInHour.map((b) => {
                      const meta = CATEGORY_META[b.category];
                      return (
                        <div key={b.id} className={`hour-block-card ${b.completed ? 'is-done' : ''}`}>
                          <button
                            type="button"
                            className={`check-circle ${b.completed ? 'checked' : ''}`}
                            onClick={() => {
                              playCheckSound(state.settings.soundEnabled);
                              onToggleBlock(b.id, !b.completed);
                            }}
                          >
                            {b.completed && <Check size={10} />}
                          </button>
                          <div className="block-body">
                            <div className="block-top">
                              <span className="block-title">
                                {b.title}
                                {b.endTime && <span className="time-span"> ({b.time}–{b.endTime})</span>}
                              </span>
                              <span className={`cat-badge ${meta.cls}`}>
                                {meta.icon}
                                {meta.label}
                              </span>
                            </div>
                          </div>
                          <button type="button" className="row-delete" onClick={() => onDeleteBlock(b.id)}>
                            <Trash2 size={11} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // RIGHT PAGE: Tasks for Selected Date + Habits + Daily Journal
  const scopedTasks = state.tasks
    .filter((t) => (taskScope === 'day' ? t.date === state.selectedDate : true))
    .filter((t) => domainFilter === 'all' || t.domain === domainFilter);

  const completedCount = scopedTasks.filter((t) => t.completed).length;
  const pct = scopedTasks.length ? Math.round((completedCount / scopedTasks.length) * 100) : 0;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask({
      id: `t-${Date.now()}`,
      date: state.selectedDate,
      title: newTaskTitle.trim(),
      domain: newTaskDomain,
      priority: newTaskPriority,
      tag: newTaskTag.trim() || undefined,
      completed: false,
      createdAt: todayIso,
    });
    setNewTaskTitle('');
    setNewTaskTag('');
  };

  return (
    <div className="page-inner">
      <header className="page-header">
        <div className="running-meta">
          <span>GÜNÜN GÖREVLERİ & NOTLARI</span>
          <span className="mono-stat">
            {completedCount}/{scopedTasks.length} (%{pct})
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="filter-row">
          <button
            type="button"
            className={`mood-pill ${taskScope === 'day' ? 'is-active' : ''}`}
            onClick={() => setTaskScope('day')}
          >
            Bugünün Görevleri
          </button>
          <button
            type="button"
            className={`mood-pill ${taskScope === 'all' ? 'is-active' : ''}`}
            onClick={() => setTaskScope('all')}
          >
            Tüm Ajanda
          </button>
          <span className="filter-sep">|</span>
          {(
            [
              ['all', 'Tümü'],
              ['academic', 'Akademik'],
              ['dev', 'Yazılım'],
              ['personal', 'Şehir'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`mood-pill ${domainFilter === key ? 'is-active' : ''}`}
              onClick={() => setDomainFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <form className="quick-task-form" onSubmit={handleAddTask}>
        <input
          type="text"
          placeholder={`${parts.dayNum} ${parts.monthYear} için görev ekle...`}
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          className="paper-input"
        />
        <div className="form-row">
          <select
            value={newTaskDomain}
            onChange={(e) => setNewTaskDomain(e.target.value as TaskItem['domain'])}
            className="paper-select"
          >
            <option value="academic">Akademik</option>
            <option value="dev">Yazılım</option>
            <option value="personal">Şehir</option>
          </select>
          <select
            value={newTaskPriority}
            onChange={(e) => setNewTaskPriority(e.target.value as TaskItem['priority'])}
            className="paper-select"
          >
            <option value="P0">P0</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
          </select>
          <input
            type="text"
            placeholder="#etiket"
            value={newTaskTag}
            onChange={(e) => setNewTaskTag(e.target.value)}
            className="paper-input flex-1"
          />
          <button type="submit" className="mini-pill primary">
            <Plus size={12} /> Ekle
          </button>
        </div>
      </form>

      <div className="page-scroll">
        {scopedTasks.length === 0 ? (
          <div className="empty-paper-note">
            Bu gün için henüz görev eklenmedi. Yukarıdan yeni bir görev tanımlayabilirsiniz.
          </div>
        ) : (
          <div className="task-list">
            {scopedTasks.map((task) => (
              <div key={task.id} className={`task-row ${task.completed ? 'is-done' : ''}`}>
                <button
                  type="button"
                  className={`check-square ${task.completed ? 'checked' : ''}`}
                  onClick={() => {
                    playCheckSound(state.settings.soundEnabled);
                    onToggleTask(task.id, !task.completed);
                  }}
                >
                  {task.completed && <Check size={11} />}
                </button>

                <span className={`prio-tag prio-${task.priority.toLowerCase()}`}>{task.priority}</span>

                <div className="task-main">
                  <span className="task-title">{task.title}</span>
                  <div className="task-meta">
                    <span className="domain-chip">
                      {task.domain === 'dev' ? 'Yazılım' : task.domain === 'academic' ? 'Akademik' : 'Şehir'}
                    </span>
                    {task.tag && <span className="hash-chip">#{task.tag}</span>}
                    {taskScope === 'all' && task.date && <span className="mono-stat">{task.date}</span>}
                  </div>
                </div>

                <button type="button" className="row-delete" onClick={() => onDeleteTask(task.id)}>
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="section-bar mt-sm">
          <span className="section-heading">GÜNLÜK RİTÜELLER</span>
          <button type="button" className="text-btn" onClick={() => setShowAddHabit((v) => !v)}>
            <Plus size={12} /> Ritüel Ekle
          </button>
        </div>

        {showAddHabit && (
          <form
            className="form-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!habitInput.trim()) return;
              onAddHabit(habitInput.trim());
              setHabitInput('');
              setShowAddHabit(false);
            }}
          >
            <input
              type="text"
              className="paper-input flex-1"
              placeholder="Örn: 60dk makale yazımı..."
              value={habitInput}
              onChange={(e) => setHabitInput(e.target.value)}
            />
            <button type="submit" className="mini-pill primary">
              Kaydet
            </button>
          </form>
        )}

        {state.habits.length === 0 ? (
          <div className="empty-paper-note">Henüz ritüel tanımlanmadı.</div>
        ) : (
          <div className="habit-grid">
            {state.habits.map((h) => {
              const doneToday = h.doneDates.includes(state.selectedDate);
              return (
                <div key={h.id} className={`habit-chip-wrap ${doneToday ? 'is-done' : ''}`}>
                  <button
                    type="button"
                    className="habit-toggle-btn"
                    onClick={() => {
                      playCheckSound(state.settings.soundEnabled);
                      onToggleHabit(h.id, state.selectedDate);
                    }}
                  >
                    <span className="habit-dot">{doneToday ? '✓' : '○'}</span>
                    <span className="habit-text">{h.label}</span>
                    <span className="habit-streak">{h.doneDates.length}g</span>
                  </button>
                  <button type="button" className="row-delete" onClick={() => onDeleteHabit(h.id)}>
                    <Trash2 size={10} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="section-bar mt-sm">
          <span className="section-heading">GÜNÜN ÇİZGİLİ NOTU & YANSIMASI</span>
        </div>
        <textarea
          className="reflection-box"
          rows={4}
          placeholder={`${parts.dayNum} ${parts.monthYear} için günlük notlar, fikirler ve akşam değerlendirmesi...`}
          value={currentDay.reflection}
          onChange={(e) => onSaveDayMeta(state.selectedDate, { reflection: e.target.value })}
        />
      </div>
    </div>
  );
};
